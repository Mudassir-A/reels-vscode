import * as vscode from 'vscode';
import { ReelsViewProvider } from './providers/ReelsViewProvider';

export function activate(context: vscode.ExtensionContext): void {
    const provider = new ReelsViewProvider(context);
    context.subscriptions.push(
        vscode.window.registerWebviewViewProvider('reelsSidebar.player', provider),
        vscode.commands.registerCommand('reelsSidebar.openFeed', () => provider.openFeed()),
        vscode.commands.registerCommand('reelsSidebar.add', async () => {
            if (await provider.addReel()) {
                await vscode.commands.executeCommand('reelsSidebar.player.focus');
            }
        }),
    );
}
