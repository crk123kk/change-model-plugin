import * as vscode from 'vscode';
import { ModelManager } from './modelManager';

const ADD_NEW_ID = '__add_new__';

interface ProfileItem extends vscode.QuickPickItem {
  profileId: string;
}

export async function showModelPicker(
  manager: ModelManager,
  context: vscode.ExtensionContext
): Promise<void> {
  const profiles = manager.getProfiles();
  const activeId = manager.getCachedActiveId();

  const items: ProfileItem[] = profiles.map((p) => ({
    profileId:   p.id,
    label:       p.id === activeId ? `$(check) ${p.label}` : p.label,
    description: p.model,
    detail:      p.baseUrl || undefined,
    picked:      p.id === activeId,
  }));

  // Separator + "add new" option at the bottom
  items.push(
    { profileId: '', label: '', kind: vscode.QuickPickItemKind.Separator } as ProfileItem,
    {
      profileId:   ADD_NEW_ID,
      label:       '$(add) 添加新配置…',
      description: '打开管理面板',
    }
  );

  const pick = await vscode.window.showQuickPick(items, {
    title: '切换 Claude Code 配置',
    placeHolder: '搜索配置名…',
    matchOnDescription: true,
    matchOnDetail: true,
  });

  if (!pick) return;

  if (pick.profileId === ADD_NEW_ID) {
    vscode.commands.executeCommand('changeModel.openPanel');
    return;
  }

  if (pick.profileId && pick.profileId !== activeId) {
    await manager.activateProfile(pick.profileId);
    const p = manager.getProfileById(pick.profileId);
    vscode.window.setStatusBarMessage(`$(check) 已切换到 ${p?.label ?? pick.profileId}`, 4000);
  }
}

export async function showRemoveDialog(manager: ModelManager): Promise<void> {
  const profiles = manager.getProfiles();
  if (profiles.length === 0) {
    vscode.window.showInformationMessage('暂无配置，请先在管理面板中添加');
    return;
  }
  const activeId = manager.getCachedActiveId();

  const items: ProfileItem[] = profiles.map((p) => ({
    profileId:   p.id,
    label:       p.label,
    description: `${p.model}${p.id === activeId ? '  (当前)' : ''}`,
    detail:      p.baseUrl,
  }));

  const picks = await vscode.window.showQuickPick(items, {
    title: '删除配置',
    placeHolder: '选择要删除的配置（可多选）',
    canPickMany: true,
  });

  if (!picks || (picks as ProfileItem[]).length === 0) return;

  const toRemove = picks as ProfileItem[];
  const ok = await vscode.window.showWarningMessage(
    `确认删除 ${toRemove.length} 个配置？`,
    { modal: true },
    '删除'
  );
  if (ok !== '删除') return;

  for (const item of toRemove) {
    await manager.removeProfile(item.profileId);
  }
  vscode.window.showInformationMessage(`已删除 ${toRemove.length} 个配置`);
}
