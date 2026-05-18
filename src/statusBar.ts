import * as vscode from 'vscode';
import { ModelManager } from './modelManager';

export class ModelStatusBar {
  private readonly item: vscode.StatusBarItem;

  constructor(private readonly manager: ModelManager) {
    const config = vscode.workspace.getConfiguration('changeModel');
    const alignment =
      config.get<string>('statusBarAlignment') === 'left'
        ? vscode.StatusBarAlignment.Left
        : vscode.StatusBarAlignment.Right;
    const priority = config.get<number>('statusBarPriority') ?? 100;

    this.item = vscode.window.createStatusBarItem(alignment, priority);
    this.item.show();

    this.render(manager.getCachedActiveId());
    manager.onDidChange((id) => this.render(id));
  }

  private render(activeProfileId: string): void {
    const hasProfiles = this.manager.getProfiles().length > 0;

    if (!hasProfiles) {
      this.item.text    = '$(hubot) 添加配置…';
      this.item.tooltip = '尚未添加任何 CC 配置，点击打开管理面板';
      this.item.command = 'changeModel.openPanel';
      return;
    }

    this.item.command = 'changeModel.switchModel';
    const profile = this.manager.getProfileById(activeProfileId);
    if (profile) {
      this.item.text    = `$(hubot) ${profile.label}`;
      this.item.tooltip = `当前 CC 配置: ${profile.label}\n模型: ${profile.model}\n点击切换`;
    } else {
      // activeId is a raw model name (read from CC settings, not yet matched to a profile)
      this.item.text    = `$(hubot) ${activeProfileId || 'CC Model'}`;
      this.item.tooltip = `当前模型: ${activeProfileId}\n点击切换`;
    }
  }

  dispose(): void {
    this.item.dispose();
  }
}
