import * as vscode from 'vscode';
import { fetchShortsPage, starterShorts } from '../shortsFeed';
import { startPlayerPage } from '../playerPage.js';

const apiKeyName = 'shortsSidebar.youtubeApiKey';

export class ShortsViewProvider implements vscode.WebviewViewProvider {
    private view?: vscode.WebviewView;
    private readonly feed = [...starterShorts];
    private apiKey?: string;
    private pageToken?: string;
    private exhausted = false;
    private loading = false;
    private status = '';

    constructor(private readonly context: vscode.ExtensionContext, apiKey?: string) {
        this.apiKey = apiKey;
    }

    async resolveWebviewView(
        view: vscode.WebviewView,
        _context: vscode.WebviewViewResolveContext,
        token: vscode.CancellationToken,
    ): Promise<void> {
        this.view = view;
        const media = vscode.Uri.joinPath(this.context.extensionUri, 'media');
        const { webview } = view;
        webview.options = { enableScripts: true, enableForms: false, localResourceRoots: [media] };
        let disposePlayer: (() => void) | undefined;
        let disposed = false;

        const visibility = view.onDidChangeVisibility(() => this.sendState());
        const messages = webview.onDidReceiveMessage(async (message: unknown) => {
            if (this.view !== view || typeof message !== 'object' || message === null || !('type' in message)) {
                return;
            }
            switch (message.type) {
                case 'ready':
                    this.sendState();
                    break;
                case 'configure':
                    await this.configure();
                    break;
                case 'more':
                    if (view.visible) {
                        await this.loadMore();
                    }
                    break;
                case 'open':
                    if ('id' in message && typeof message.id === 'string' && this.feed.includes(message.id)) {
                        await vscode.env.openExternal(vscode.Uri.parse(`https://www.youtube.com/shorts/${message.id}`));
                    }
                    break;
            }
        });
        const disposal = view.onDidDispose(() => {
            disposed = true;
            disposePlayer?.();
            visibility.dispose();
            messages.dispose();
            disposal.dispose();
            if (this.view === view) {
                this.view = undefined;
            }
        });

        try {
            const template = await vscode.workspace.fs.readFile(vscode.Uri.joinPath(media, 'shorts.html'));
            if (disposed || token.isCancellationRequested || this.view !== view) {
                return;
            }
            const hosted = vscode.workspace.getConfiguration('shortsSidebar').get<string>('playerPageUrl', '').trim();
            let playerUrl: URL;
            if (hosted) {
                try {
                    playerUrl = new URL(hosted);
                    if (playerUrl.protocol !== 'https:' || playerUrl.username || playerUrl.password ||
                        playerUrl.search || playerUrl.hash) {
                        throw new Error('Invalid player page URL');
                    }
                } catch {
                    webview.html = '<p>Set Shorts Sidebar: Player Page URL to the HTTPS address of player.html, then reload VS Code.</p>';
                    return;
                }
            } else {
                const html = await vscode.workspace.fs.readFile(vscode.Uri.joinPath(media, 'player.html'));
                if (disposed || token.isCancellationRequested || this.view !== view) {
                    return;
                }
                const player = await startPlayerPage(html);
                if (disposed || token.isCancellationRequested || this.view !== view) {
                    player.dispose();
                    return;
                }
                disposePlayer = player.dispose;
                playerUrl = player.url;
            }
            webview.html = new TextDecoder().decode(template)
                .replaceAll('{{cspSource}}', () => webview.cspSource)
                .replace('{{playerOrigin}}', () => playerUrl.origin)
                .replace('{{playerBase}}', () => playerUrl.href.replaceAll('&', '&amp;').replaceAll('"', '&quot;'))
                .replace('{{styleUri}}', () => webview.asWebviewUri(vscode.Uri.joinPath(media, 'shorts.css')).toString())
                .replace('{{scriptUri}}', () => webview.asWebviewUri(vscode.Uri.joinPath(media, 'shorts.js')).toString());
        } catch {
            disposePlayer?.();
            disposePlayer = undefined;
            if (!token.isCancellationRequested && this.view === view) {
                webview.html = '<p>Could not start the Shorts player. Reopen the view to retry.</p>';
            }
        }
    }

    private async configure(): Promise<void> {
        if (this.loading) {
            return;
        }
        const input = await vscode.window.showInputBox({
            title: 'YouTube Data API key',
            prompt: 'Enter a key to discover more videos, or submit an empty value to clear it.',
            password: true,
        });
        if (input === undefined || this.loading) {
            return;
        }
        const key = input.trim();
        if ((key || undefined) === this.apiKey) {
            return;
        }
        try {
            if (key) {
                await this.context.secrets.store(apiKeyName, key);
            } else {
                await this.context.secrets.delete(apiKeyName);
            }
            this.apiKey = key || undefined;
            this.pageToken = undefined;
            this.exhausted = false;
            this.status = '';
            this.sendState();
        } catch {
            void vscode.window.showErrorMessage('Could not save the YouTube API key.');
        }
    }

    private async loadMore(): Promise<void> {
        const key = this.apiKey;
        if (!key || this.loading || this.exhausted) {
            return;
        }
        this.loading = true;
        this.status = '';
        this.sendState();

        try {
            const page = await fetchShortsPage(key, this.pageToken);
            const known = new Set(this.feed);
            const added = [...new Set(page.ids)].filter(id => !known.has(id));
            this.feed.push(...added);
            this.exhausted = !page.nextPageToken || page.nextPageToken === this.pageToken;
            this.pageToken = page.nextPageToken;
            if (added.length === 0 && !this.exhausted) {
                this.status = 'No new videos on this page. Scroll again to keep looking.';
            }
        } catch {
            this.status = 'Could not load more videos. Check the API key and quota, then try again.';
        } finally {
            this.loading = false;
            this.sendState();
        }
    }

    private sendState(): void {
        const view = this.view;
        if (view) {
            void view.webview.postMessage({
                type: 'state',
                feed: [...this.feed],
                visible: view.visible,
                canLoadMore: Boolean(this.apiKey) && !this.exhausted,
                loading: this.loading,
                status: this.loading ? 'Loading more videos…' : this.status,
            });
        }
    }
}

export async function createShortsViewProvider(context: vscode.ExtensionContext): Promise<ShortsViewProvider> {
    const key = await context.secrets.get(apiKeyName).then(value => value, () => undefined);
    return new ShortsViewProvider(context, key);
}
