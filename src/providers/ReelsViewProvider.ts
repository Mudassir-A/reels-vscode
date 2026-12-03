import * as vscode from 'vscode';

const storageKey = 'reelsSidebar.queue';
const shortcodePattern = /^[A-Za-z0-9_-]{1,64}$/;

function reelId(input: string): string | undefined {
    let url: vscode.Uri;
    try {
        url = vscode.Uri.parse(input.trim(), true);
    } catch {
        return undefined;
    }
    if (url.scheme !== 'https' || !/^(www\.)?instagram\.com$/i.test(url.authority)) {
        return undefined;
    }
    return /^\/reels?\/([A-Za-z0-9_-]{1,64})\/?$/.exec(url.path)?.[1];
}

export class ReelsViewProvider implements vscode.WebviewViewProvider {
    private view?: vscode.WebviewView;
    private queue: string[];
    private updates = Promise.resolve();

    constructor(private readonly context: vscode.ExtensionContext) {
        const stored = context.globalState.get<unknown>(storageKey);
        this.queue = Array.isArray(stored)
            ? [...new Set(stored.filter((id): id is string => typeof id === 'string' && shortcodePattern.test(id)))]
            : [];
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

        const visibility = view.onDidChangeVisibility(() => this.sendState());
        const messages = webview.onDidReceiveMessage(async (message: unknown) => {
            if (typeof message !== 'object' || message === null || !('type' in message)) {
                return;
            }
            switch (message.type) {
                case 'ready':
                    this.sendState();
                    break;
                case 'add':
                    await this.addReel();
                    break;
                case 'openFeed':
                    await this.openFeed();
                    break;
                case 'remove':
                    if ('id' in message && typeof message.id === 'string') {
                        const id = message.id;
                        await this.updateQueue(queue => queue.filter(item => item !== id));
                    }
                    break;
                case 'open':
                    if ('id' in message && typeof message.id === 'string' && this.queue.includes(message.id)) {
                        await this.openInBrowser(`https://www.instagram.com/reel/${message.id}/`);
                    }
                    break;
            }
        });
        const disposal = view.onDidDispose(() => {
            visibility.dispose();
            messages.dispose();
            disposal.dispose();
            if (this.view === view) {
                this.view = undefined;
            }
        });

        try {
            const template = await vscode.workspace.fs.readFile(vscode.Uri.joinPath(media, 'reels.html'));
            if (token.isCancellationRequested || this.view !== view) {
                return;
            }
            webview.html = new TextDecoder().decode(template)
                .replaceAll('{{cspSource}}', () => webview.cspSource)
                .replace('{{styleUri}}', () => webview.asWebviewUri(vscode.Uri.joinPath(media, 'reels.css')).toString())
                .replace('{{scriptUri}}', () => webview.asWebviewUri(vscode.Uri.joinPath(media, 'reels.js')).toString());
        } catch {
            if (!token.isCancellationRequested && this.view === view) {
                webview.html = '<p>Could not load the Reels sidebar. Reopen the view to retry.</p>';
            }
        }
    }

    async openFeed(): Promise<void> {
        await this.openInBrowser('https://www.instagram.com/reels/');
    }

    private async openInBrowser(url: string): Promise<void> {
        const command = 'workbench.action.browser.open';
        if (!(await vscode.commands.getCommands(true)).includes(command)) {
            void vscode.window.showErrorMessage('Reels: Update desktop VS Code to a version with Browser: Open Integrated Browser.');
            return;
        }

        try {
            await vscode.commands.executeCommand(command, url);
        } catch {
            void vscode.window.showErrorMessage('Reels: Could not open Instagram in the VS Code Integrated Browser.');
        }
    }

    async addReel(): Promise<boolean> {
        const input = await vscode.window.showInputBox({
            title: 'Add a public Instagram Reel',
            placeHolder: 'https://www.instagram.com/reel/…/',
            validateInput: value => reelId(value) ? undefined : 'Enter a full Instagram Reel URL.',
        });
        const id = input && reelId(input);
        return id ? this.updateQueue(queue => queue.includes(id) ? queue : [...queue, id], id) : false;
    }

    private updateQueue(change: (queue: string[]) => string[], selected?: string): Promise<boolean> {
        const update = this.updates.then(async () => {
            const next = change(this.queue);
            if (next !== this.queue) {
                await this.context.globalState.update(storageKey, next);
                this.queue = next;
            }
            this.sendState(selected);
            return true;
        }).catch(() => {
            void vscode.window.showErrorMessage('Reels: Could not save the queue.');
            return false;
        });
        this.updates = update.then(() => undefined);
        return update;
    }

    private sendState(selected?: string): void {
        const view = this.view;
        if (view) {
            void view.webview.postMessage({ type: 'state', queue: this.queue, visible: view.visible, selected });
        }
    }
}
