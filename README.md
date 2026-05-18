# Change Model — VSCode Extension

> Switch your active AI model from the status bar, just like `cc-switch` but inside VSCode.

## Features

- **Status bar indicator** — always shows the current model with a provider icon
- **Quick picker** (`Ctrl+Shift+M` / `Cmd+Shift+M`) — fuzzy-search and switch models instantly
- **Built-in model list** — OpenAI, Anthropic, Google, and Ollama presets out of the box
- **Custom models** — add any provider/model via the Command Palette
- **Export / Import** — share your model list as a JSON file
- **Fully configurable** — all settings live in `settings.json`

## Quick Start

1. Install the extension.
2. The current model appears on the right side of the status bar (e.g. `$(hubot) GPT-4o`).
3. Click it, or press `Ctrl+Shift+M`, to open the model picker.
4. Select a model — the status bar updates immediately.

## Commands

| Command | Description |
|---------|-------------|
| `Change Model: Switch Model` | Open the model picker (`Ctrl+Shift+M`) |
| `Change Model: Add Custom Model` | Add a new model interactively |
| `Change Model: Remove Model` | Remove one or more models |
| `Change Model: Export Configuration` | Save model list to a JSON file |
| `Change Model: Import Configuration` | Load model list from a JSON file |
| `Change Model: Reset to Default Models` | Restore the built-in model list |

## Settings

| Setting | Type | Default | Description |
|---------|------|---------|-------------|
| `changeModel.currentModel` | `string` | `"openai/gpt-4o"` | Active model ID |
| `changeModel.models` | `ModelEntry[]` | `[]` (uses built-ins) | Custom model list |
| `changeModel.statusBarAlignment` | `"left"` \| `"right"` | `"right"` | Status bar position |
| `changeModel.statusBarPriority` | `number` | `100` | Status bar sort priority |

### ModelEntry schema

```jsonc
{
  "id": "openai/gpt-4o",       // unique key: provider/model-name
  "label": "GPT-4o",           // display name
  "provider": "openai",        // openai | anthropic | google | ollama | custom
  "model": "gpt-4o",           // raw model name used by the provider's API
  "description": "..."         // optional, shown in the picker
}
```

## Built-in Models

| Label | Provider | Model ID |
|-------|----------|----------|
| GPT-4o | OpenAI | `gpt-4o` |
| GPT-4o mini | OpenAI | `gpt-4o-mini` |
| o3 | OpenAI | `o3` |
| o4-mini | OpenAI | `o4-mini` |
| Claude Opus 4 | Anthropic | `claude-opus-4-5` |
| Claude Sonnet 4 | Anthropic | `claude-sonnet-4-5` |
| Claude Haiku 3.5 | Anthropic | `claude-haiku-3-5` |
| Gemini 2.5 Pro | Google | `gemini-2.5-pro` |
| Gemini 2.5 Flash | Google | `gemini-2.5-flash` |
| Llama 3 (local) | Ollama | `llama3` |
| Qwen 2.5 Coder (local) | Ollama | `qwen2.5-coder` |

## Development

```bash
npm install
npm run build      # one-off build
npm run watch      # incremental watch build
npm run package    # create .vsix
```

Press `F5` in VSCode to launch the Extension Development Host.

## License

MIT
