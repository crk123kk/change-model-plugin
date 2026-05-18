import * as vscode from 'vscode';
import { ModelManager } from './modelManager';
import { CcProfile } from './types';

type PanelMessage =
  | { type: 'ready' }
  | { type: 'add';      profile: CcProfile }
  | { type: 'update';   id: string; profile: Omit<CcProfile, 'id'> }
  | { type: 'delete';   id: string }
  | { type: 'activate'; id: string };

export class ModelPanel {
  static readonly viewType = 'changeModel.panel';
  private static instance: ModelPanel | undefined;

  private readonly panel: vscode.WebviewPanel;
  private readonly disposables: vscode.Disposable[] = [];

  static show(context: vscode.ExtensionContext, manager: ModelManager): void {
    if (ModelPanel.instance) {
      ModelPanel.instance.panel.reveal();
      return;
    }
    ModelPanel.instance = new ModelPanel(context, manager);
  }

  private constructor(
    private readonly context: vscode.ExtensionContext,
    private readonly manager: ModelManager
  ) {
    this.panel = vscode.window.createWebviewPanel(
      ModelPanel.viewType,
      'Change Model — 配置管理',
      vscode.ViewColumn.One,
      { enableScripts: true, retainContextWhenHidden: true, localResourceRoots: [] }
    );

    this.panel.webview.html = this.buildHtml();

    this.panel.webview.onDidReceiveMessage(
      async (msg: PanelMessage) => {
        switch (msg.type) {
          case 'ready':
            await this.pushState();
            break;
          case 'add':
            try {
              await this.manager.addProfile(msg.profile);
            } catch (err: unknown) {
              this.panel.webview.postMessage({ type: 'error', text: (err as Error).message });
            }
            await this.pushState();
            break;
          case 'update':
            await this.manager.updateProfile(msg.id, msg.profile);
            await this.pushState();
            break;
          case 'delete':
            await this.manager.removeProfile(msg.id);
            await this.pushState();
            break;
          case 'activate':
            try {
              await this.manager.activateProfile(msg.id);
            } catch (err: unknown) {
              this.panel.webview.postMessage({ type: 'error', text: (err as Error).message });
            }
            await this.pushState();
            break;
        }
      },
      null,
      this.disposables
    );

    this.disposables.push(this.manager.onDidChange(() => this.pushState()));
    this.panel.onDidDispose(() => this.dispose(), null, this.disposables);
  }

  private async pushState(): Promise<void> {
    const profiles = this.manager.getProfiles();
    const activeId = this.manager.getCachedActiveId();
    this.panel.webview.postMessage({ type: 'state', profiles, activeId });
  }

  private buildHtml(): string {
    return /* html */`<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline';">
<title>Change Model</title>
<style>
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
:root {
  --bg:        var(--vscode-editor-background);
  --fg:        var(--vscode-editor-foreground);
  --border:    var(--vscode-panel-border, #404040);
  --input-bg:  var(--vscode-input-background);
  --input-fg:  var(--vscode-input-foreground);
  --input-bd:  var(--vscode-input-border, #555);
  --btn-bg:    var(--vscode-button-background);
  --btn-fg:    var(--vscode-button-foreground);
  --btn-hover: var(--vscode-button-hoverBackground);
  --danger:    var(--vscode-errorForeground, #f48771);
  --row-hover: var(--vscode-list-hoverBackground);
  --badge-bg:  var(--vscode-badge-background);
  --badge-fg:  var(--vscode-badge-foreground);
  --active-bg: color-mix(in srgb, var(--vscode-list-activeSelectionBackground) 18%, transparent);
  --mono:      var(--vscode-editor-font-family, 'Consolas', monospace);
  --warn-bg:   color-mix(in srgb, var(--vscode-inputValidation-warningBackground, #6d4a1a) 40%, transparent);
}
body { background:var(--bg); color:var(--fg); font-family:var(--vscode-font-family,system-ui); font-size:13px; padding:28px 32px; }

h1 { font-size:18px; font-weight:600; margin-bottom:4px; }
.sub { font-size:12px; opacity:.55; margin-bottom:26px; line-height:1.7; }
.sub code { font-family:var(--mono); background:color-mix(in srgb,var(--fg) 10%,transparent); padding:1px 5px; border-radius:3px; }

/* card */
.card { border:1px solid var(--border); border-radius:8px; padding:18px 22px; margin-bottom:26px; }
.card.editing { border-color: var(--btn-bg); }
.card-title { font-size:13px; font-weight:600; margin-bottom:16px; }
.edit-hint { font-size:12px; opacity:.6; margin-bottom:14px; }

/* form */
.form-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px 16px; }
.field { display:flex; flex-direction:column; gap:5px; }
label { font-size:11px; opacity:.6; text-transform:uppercase; letter-spacing:.5px; }
.required::after { content:" *"; color:var(--danger); }

input[type=text], input[type=password] {
  background:var(--input-bg); color:var(--input-fg);
  border:1px solid var(--input-bd); border-radius:4px;
  padding:7px 10px; font-size:13px; font-family:inherit; outline:none; width:100%;
}
input:focus { border-color:var(--vscode-focusBorder,#007fd4) !important; }
input.err { border-color:var(--danger) !important; }
.hint { font-size:11px; opacity:.5; margin-top:3px; }

.form-actions { margin-top:16px; display:flex; align-items:center; gap:10px; flex-wrap:wrap; }
.err-msg { color:var(--danger); font-size:12px; }

/* buttons */
button {
  background:var(--btn-bg); color:var(--btn-fg);
  border:none; border-radius:4px; padding:7px 16px;
  font-size:13px; cursor:pointer; white-space:nowrap;
}
button:hover { background:var(--btn-hover); }
button.secondary {
  background:transparent; color:var(--fg);
  border:1px solid var(--border); padding:6px 14px;
}
button.secondary:hover { background:var(--row-hover); }
button.outline {
  background:transparent; color:var(--btn-bg);
  border:1px solid var(--btn-bg); padding:5px 12px; font-size:12px;
}
button.outline:hover { background:color-mix(in srgb,var(--btn-bg) 14%,transparent); }
button.edit-btn {
  background:transparent; color:var(--fg);
  border:1px solid var(--border); padding:5px 12px; font-size:12px;
}
button.edit-btn:hover { background:var(--row-hover); }
button.del {
  background:transparent; color:var(--danger);
  border:1px solid var(--danger); padding:5px 12px; font-size:12px;
}
button.del:hover { background:color-mix(in srgb,var(--danger) 14%,transparent); }

/* table */
.empty { text-align:center; padding:52px 0; opacity:.45; }
.empty .ico { font-size:38px; margin-bottom:10px; }
table { width:100%; border-collapse:collapse; }
thead th {
  text-align:left; font-size:11px; opacity:.55;
  text-transform:uppercase; letter-spacing:.5px;
  padding:0 12px 9px; border-bottom:1px solid var(--border);
}
tbody tr { border-bottom:1px solid color-mix(in srgb,var(--border) 40%,transparent); transition:background .1s; }
tbody tr:hover { background:var(--row-hover); }
tbody tr.active-row { background:var(--active-bg); }
td { padding:11px 12px; vertical-align:middle; }
td.mono { font-family:var(--mono); font-size:12px; }
td.url-cell { font-family:var(--mono); font-size:11px; opacity:.7; max-width:200px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
td.key-cell { font-family:var(--mono); font-size:11px; opacity:.65; }
.badge { display:inline-block; background:var(--badge-bg); color:var(--badge-fg); border-radius:10px; padding:1px 8px; font-size:11px; margin-left:6px; }
.actions { display:flex; gap:6px; justify-content:flex-end; }
</style>
</head>
<body>

<h1>🤖 Change Model</h1>
<p class="sub">
  切换配置时，<code>模型 ID</code>、<code>Base URL</code>、<code>API Key</code> 会同时写入
  <code>~/.claude/settings.json</code>，和 cc-switch 原理相同。<br>
  Base URL 与 API Key 留空则保持当前值不变。
</p>

<!-- Form card -->
<div class="card" id="form-card">
  <div class="card-title" id="form-title">添加配置</div>
  <div class="edit-hint" id="edit-hint" style="display:none">正在编辑配置，修改后点击保存。</div>
  <div class="form-grid">
    <div class="field">
      <label class="required">配置名称</label>
      <input id="f-label" type="text" placeholder="如 千帆-GLM5">
    </div>
    <div class="field">
      <label class="required">模型 ID（ANTHROPIC_MODEL）</label>
      <input id="f-model" type="text" placeholder="如 glm-5.1">
    </div>
    <div class="field">
      <label>Base URL（ANTHROPIC_BASE_URL，可选）</label>
      <input id="f-url" type="text" placeholder="留空 = 保持现有地址">
      <span class="hint">例：https://qianfan.baidubce.com/anthropic/coding</span>
    </div>
    <div class="field">
      <label>API Key（ANTHROPIC_AUTH_TOKEN，可选）</label>
      <input id="f-key" type="password" placeholder="留空 = 保持现有 Key">
    </div>
  </div>
  <div class="form-actions">
    <button id="btn-submit">＋ 添加</button>
    <button class="secondary" id="btn-cancel" style="display:none">取消</button>
    <span class="err-msg" id="err-msg"></span>
  </div>
</div>

<!-- Profile list -->
<div id="list-wrap">
  <div class="empty"><div class="ico">📭</div><div>暂无配置，请先添加</div></div>
</div>

<script>
const vscode = acquireVsCodeApi();
let state = { profiles: [], activeId: '' };
let editingId = null;

const $ = id => document.getElementById(id);
const esc = s => String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const mask = s => s ? s.slice(0,4) + '****' + s.slice(-4) : '';

function render() {
  const { profiles, activeId } = state;
  const wrap = $('list-wrap');
  if (!profiles.length) {
    wrap.innerHTML = '<div class="empty"><div class="ico">📭</div><div>暂无配置，请先添加</div></div>';
    return;
  }
  const rows = profiles.map(p => {
    const isActive = p.id === activeId;
    return \`<tr class="\${isActive ? 'active-row' : ''}" data-id="\${esc(p.id)}">
      <td>\${esc(p.label)}\${isActive ? '<span class="badge">当前</span>' : ''}</td>
      <td class="mono">\${esc(p.model)}</td>
      <td class="url-cell" title="\${esc(p.baseUrl||'')}">\${p.baseUrl ? esc(p.baseUrl) : '<span style="opacity:.35">—</span>'}</td>
      <td class="key-cell">\${p.apiKey ? mask(p.apiKey) : '<span style="opacity:.35">—</span>'}</td>
      <td class="actions">
        \${!isActive ? \`<button class="outline" onclick="activate('\${esc(p.id)}')">切换</button>\` : ''}
        <button class="edit-btn" onclick="startEdit('\${esc(p.id)}')">编辑</button>
        <button class="del" onclick="del('\${esc(p.id)}')">删除</button>
      </td>
    </tr>\`;
  }).join('');

  wrap.innerHTML = \`<table>
    <thead><tr>
      <th>配置名称</th><th>模型 ID</th><th>Base URL</th><th>API Key</th><th></th>
    </tr></thead>
    <tbody>\${rows}</tbody>
  </table>\`;
}

function activate(id) { vscode.postMessage({ type: 'activate', id }); }
function del(id)      { vscode.postMessage({ type: 'delete', id }); }

function startEdit(id) {
  const p = state.profiles.find(x => x.id === id);
  if (!p) return;
  editingId = id;
  $('f-label').value = p.label  || '';
  $('f-model').value = p.model  || '';
  $('f-url').value   = p.baseUrl || '';
  $('f-key').value   = p.apiKey  || '';
  $('form-title').textContent = '编辑配置';
  $('edit-hint').style.display = '';
  $('btn-submit').textContent = '保存修改';
  $('btn-cancel').style.display = '';
  $('form-card').classList.add('editing');
  $('f-label').focus();
  $('form-card').scrollIntoView({ behavior: 'smooth' });
}

function cancelEdit() {
  editingId = null;
  ['f-label','f-model','f-url','f-key'].forEach(id => $(id).value = '');
  $('form-title').textContent = '添加配置';
  $('edit-hint').style.display = 'none';
  $('btn-submit').textContent = '＋ 添加';
  $('btn-cancel').style.display = 'none';
  $('form-card').classList.remove('editing');
  $('err-msg').textContent = '';
}

$('btn-cancel').addEventListener('click', cancelEdit);

$('btn-submit').addEventListener('click', () => {
  const label = $('f-label').value.trim();
  const model = $('f-model').value.trim();
  const url   = $('f-url').value.trim();
  const key   = $('f-key').value.trim();
  const errEl = $('err-msg');

  [$('f-label'), $('f-model')].forEach(e => e.classList.remove('err'));
  errEl.textContent = '';

  if (!label) { errEl.textContent = '配置名称不能为空'; $('f-label').classList.add('err'); return; }
  if (!model) { errEl.textContent = '模型 ID 不能为空';  $('f-model').classList.add('err'); return; }

  const profileData = {
    label,
    model,
    baseUrl: url || undefined,
    apiKey:  key || undefined,
  };

  if (editingId) {
    vscode.postMessage({ type: 'update', id: editingId, profile: profileData });
    cancelEdit();
  } else {
    vscode.postMessage({ type: 'add', profile: { id: model + '-' + Date.now(), ...profileData } });
    ['f-label','f-model','f-url','f-key'].forEach(id => $(id).value = '');
  }
});

['f-label','f-model','f-url','f-key'].forEach(id => {
  $(id).addEventListener('keydown', e => { if (e.key === 'Enter') $('btn-submit').click(); });
});

window.addEventListener('message', e => {
  const msg = e.data;
  if (msg.type === 'state') { state = msg; render(); }
  if (msg.type === 'error') { $('err-msg').textContent = msg.text; }
});

vscode.postMessage({ type: 'ready' });
</script>
</body>
</html>`;
  }

  dispose(): void {
    ModelPanel.instance = undefined;
    this.panel.dispose();
    this.disposables.forEach(d => d.dispose());
  }
}
