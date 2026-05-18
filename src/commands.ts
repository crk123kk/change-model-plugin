import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs/promises';
import { ModelManager } from './modelManager';
import { showModelPicker, showRemoveDialog } from './quickPick';
import { ModelPanel } from './modelPanel';

export function registerCommands(
  context: vscode.ExtensionContext,
  manager: ModelManager
): void {
  context.subscriptions.push(
    vscode.commands.registerCommand('changeModel.openPanel', () =>
      ModelPanel.show(context, manager)
    ),

    vscode.commands.registerCommand('changeModel.switchModel', async () => {
      const profiles = manager.getProfiles();
      if (profiles.length === 0) {
        const go = await vscode.window.showInformationMessage(
          '还没有添加任何配置，请先在管理面板中添加。',
          '打开管理面板'
        );
        if (go) ModelPanel.show(context, manager);
        return;
      }
      await showModelPicker(manager, context);
    }),

    vscode.commands.registerCommand('changeModel.removeProfile', () =>
      showRemoveDialog(manager)
    ),

    vscode.commands.registerCommand('changeModel.clearProfiles', async () => {
      const ok = await vscode.window.showWarningMessage(
        '清空所有配置？（不影响 CC 当前模型）',
        { modal: true },
        '清空'
      );
      if (ok === '清空') {
        await manager.clearAllProfiles();
        vscode.window.showInformationMessage('所有配置已清空');
      }
    }),

    vscode.commands.registerCommand('changeModel.openCcSettings', async () => {
      const uri = vscode.Uri.file(manager.ccSettingsPath);
      try {
        await vscode.window.showTextDocument(uri);
      } catch {
        vscode.window.showErrorMessage(
          `找不到 ${manager.ccSettingsPath}，请先安装并运行一次 Claude Code`
        );
      }
    }),

    vscode.commands.registerCommand('changeModel.exportConfig', async () => {
      const json = await manager.exportConfig();
      const uri = await vscode.window.showSaveDialog({
        defaultUri: vscode.Uri.file(
          path.join(
            vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? process.cwd(),
            'change-model-profiles.json'
          )
        ),
        filters: { 'JSON 文件': ['json'] },
        saveLabel: '导出',
        title: '导出配置',
      });
      if (uri) {
        await fs.writeFile(uri.fsPath, json, 'utf-8');
        vscode.window.showInformationMessage(`已导出到 ${path.basename(uri.fsPath)}`);
      }
    }),

    vscode.commands.registerCommand('changeModel.importConfig', async () => {
      const uris = await vscode.window.showOpenDialog({
        canSelectMany: false,
        filters: { 'JSON 文件': ['json'] },
        openLabel: '导入',
        title: '导入配置',
      });
      if (!uris || uris.length === 0) return;
      try {
        const raw = await fs.readFile(uris[0].fsPath, 'utf-8');
        await manager.importProfiles(raw);
        vscode.window.showInformationMessage('配置导入成功');
      } catch (err: unknown) {
        vscode.window.showErrorMessage(`导入失败: ${(err as Error).message}`);
      }
    })
  );
}
