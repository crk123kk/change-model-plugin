import * as vscode from 'vscode';
import { ModelManager } from './modelManager';
import { ModelStatusBar } from './statusBar';
import { registerCommands } from './commands';

export function activate(context: vscode.ExtensionContext): void {
  const manager = new ModelManager(context);
  const statusBar = new ModelStatusBar(manager);

  registerCommands(context, manager);

  // Sync current model from ~/.claude/settings.json on activation
  manager.refreshCache().catch(() => {
    // settings.json may not exist yet — status bar shows placeholder
  });

  context.subscriptions.push(manager, statusBar);
}

export function deactivate(): void {
  // cleanup via Disposable subscriptions
}
