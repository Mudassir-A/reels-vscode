import * as vscode from 'vscode';
import { createShortsViewProvider } from './providers/ShortsViewProvider';

export async function activate(context: vscode.ExtensionContext): Promise<void> {
    const provider = await createShortsViewProvider(context);
    context.subscriptions.push(
        vscode.window.registerWebviewViewProvider('shortsSidebar.player', provider),
    );
}
