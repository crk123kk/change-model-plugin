import * as vscode from 'vscode';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';
import {
  CcProfile,
  ClaudeSettings,
  MODEL_ENV_KEYS,
  AUTH_TOKEN_KEY,
  BASE_URL_KEY,
} from './types';

const CC_SETTINGS_PATH = path.join(os.homedir(), '.claude', 'settings.json');
const VSCODE_SECTION   = 'changeModel';

export class ModelManager {
  private readonly onDidChangeEmitter = new vscode.EventEmitter<string>();
  readonly onDidChange = this.onDidChangeEmitter.event;

  constructor(private readonly context: vscode.ExtensionContext) {
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration(`${VSCODE_SECTION}.profiles`)) {
        this.onDidChangeEmitter.fire(this.getCachedActiveId());
      }
    });
  }

  get ccSettingsPath(): string { return CC_SETTINGS_PATH; }

  // ── CC settings file ──────────────────────────────────────────

  private async readCcSettings(): Promise<ClaudeSettings> {
    try {
      return JSON.parse(await fs.readFile(CC_SETTINGS_PATH, 'utf-8')) as ClaudeSettings;
    } catch {
      return {};
    }
  }

  private async writeCcSettings(s: ClaudeSettings): Promise<void> {
    await fs.mkdir(path.dirname(CC_SETTINGS_PATH), { recursive: true });
    await fs.writeFile(CC_SETTINGS_PATH, JSON.stringify(s, null, 2), 'utf-8');
  }

  // ── Active profile ────────────────────────────────────────────

  /** Read active model ID from CC settings (source of truth) */
  async getActiveModelId(): Promise<string> {
    const s = await this.readCcSettings();
    return s.env?.[MODEL_ENV_KEYS[0]] ?? '';
  }

  getCachedActiveId(): string {
    return this.context.globalState.get<string>('activeProfileId') ?? '';
  }

  async refreshCache(): Promise<void> {
    const id = await this.getActiveModelId();
    await this.context.globalState.update('activeProfileId', id);
    this.onDidChangeEmitter.fire(id);
  }

  /** Activate a profile: write model, apiKey (if set), baseUrl (if set) to CC settings */
  async activateProfile(profileId: string): Promise<void> {
    const profile = this.getProfileById(profileId);
    if (!profile) throw new Error(`Profile "${profileId}" not found`);

    const s = await this.readCcSettings();
    if (!s.env) s.env = {};

    // Always update all model env keys that already exist, plus the primary
    for (const key of MODEL_ENV_KEYS) {
      if (key in s.env || key === MODEL_ENV_KEYS[0]) {
        s.env[key] = profile.model;
      }
    }

    if (profile.apiKey) {
      s.env[AUTH_TOKEN_KEY] = profile.apiKey;
    }
    if (profile.baseUrl) {
      s.env[BASE_URL_KEY] = profile.baseUrl;
    }

    await this.writeCcSettings(s);
    await this.context.globalState.update('activeProfileId', profileId);
    this.onDidChangeEmitter.fire(profileId);
  }

  // ── Profile CRUD ──────────────────────────────────────────────

  getProfiles(): CcProfile[] {
    const config = vscode.workspace.getConfiguration(VSCODE_SECTION);
    return config.get<CcProfile[]>('profiles') ?? [];
  }

  getProfileById(id: string): CcProfile | undefined {
    return this.getProfiles().find((p) => p.id === id);
  }

  async addProfile(profile: CcProfile): Promise<void> {
    const existing = this.getProfiles();
    if (existing.find((p) => p.id === profile.id)) {
      throw new Error(`配置 "${profile.id}" 已存在`);
    }
    const config = vscode.workspace.getConfiguration(VSCODE_SECTION);
    await config.update('profiles', [...existing, profile], vscode.ConfigurationTarget.Global);
  }

  async updateProfile(id: string, patch: Partial<Omit<CcProfile, 'id'>>): Promise<void> {
    const config = vscode.workspace.getConfiguration(VSCODE_SECTION);
    const profiles = this.getProfiles().map((p) => p.id === id ? { ...p, ...patch } : p);
    await config.update('profiles', profiles, vscode.ConfigurationTarget.Global);
  }

  async removeProfile(id: string): Promise<void> {
    const config = vscode.workspace.getConfiguration(VSCODE_SECTION);
    await config.update(
      'profiles',
      this.getProfiles().filter((p) => p.id !== id),
      vscode.ConfigurationTarget.Global
    );
  }

  async clearAllProfiles(): Promise<void> {
    const config = vscode.workspace.getConfiguration(VSCODE_SECTION);
    await config.update('profiles', [], vscode.ConfigurationTarget.Global);
  }

  async exportConfig(): Promise<string> {
    const ccSettings = await this.readCcSettings();
    // Mask token before exporting
    const masked = JSON.parse(JSON.stringify(ccSettings)) as ClaudeSettings;
    if (masked.env?.[AUTH_TOKEN_KEY]) {
      masked.env[AUTH_TOKEN_KEY] = '***';
    }
    return JSON.stringify({ profiles: this.getProfiles(), ccSettings: masked }, null, 2);
  }

  async importProfiles(json: string): Promise<void> {
    const data = JSON.parse(json) as { profiles?: CcProfile[] };
    if (Array.isArray(data.profiles)) {
      const config = vscode.workspace.getConfiguration(VSCODE_SECTION);
      await config.update('profiles', data.profiles, vscode.ConfigurationTarget.Global);
      this.onDidChangeEmitter.fire(this.getCachedActiveId());
    }
  }

  dispose(): void {
    this.onDidChangeEmitter.dispose();
  }
}
