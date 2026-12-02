/**
 * AJ-font — Visual Studio Code Native Extension
 * Professional Typography Studio for VS Code Editor, Terminal, and Markdown
 */

const vscode = require('vscode');

// Presets Definition
const PRESETS = {
  modern: {
    name: 'Modern',
    fontFamily: "'Cascadia Code', 'Segoe UI Variable', -apple-system, sans-serif",
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 24,
    letterSpacing: 0,
    fontLigatures: true,
    description: 'Clean modern typography with balanced spacing.'
  },
  minimal: {
    name: 'Minimal',
    fontFamily: "Consolas, 'Courier New', monospace",
    fontSize: 13,
    fontWeight: '400',
    lineHeight: 20,
    letterSpacing: -0.2,
    fontLigatures: false,
    description: 'Native, zero-overhead monospace for distraction-free coding.'
  },
  developer: {
    name: 'Developer',
    fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace",
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 24,
    letterSpacing: 0,
    fontLigatures: true,
    description: 'Premier coding typography with code ligatures and crisp symbols.'
  },
  elegant: {
    name: 'Elegant',
    fontFamily: "'Fira Code', 'Operator Mono', Menlo, monospace",
    fontSize: 14,
    fontWeight: '300',
    lineHeight: 26,
    letterSpacing: 0.3,
    fontLigatures: true,
    description: 'Lightweight, refined typographic aesthetics for editorial flair.'
  },
  reading: {
    name: 'Reading',
    fontFamily: "'Cascadia Mono', 'Roboto Mono', monospace",
    fontSize: 15,
    fontWeight: '400',
    lineHeight: 28,
    letterSpacing: 0.2,
    fontLigatures: true,
    description: 'Larger scale and open line height for reading long documents.'
  },
  arabic: {
    name: 'Arabic Typography',
    fontFamily: "'Cairo', 'Amiri', 'Tajawal', 'Cascadia Code', monospace",
    fontSize: 15,
    fontWeight: '500',
    lineHeight: 28,
    letterSpacing: 0,
    fontLigatures: true,
    description: 'Optimized proportions for Arabic scripts and dual-language coding.'
  }
};

/**
 * Apply settings to VS Code Editor and Terminal configuration
 */
async function applyTypographySettings(settings, showNotification = true) {
  const editorConfig = vscode.workspace.getConfiguration('editor');
  const terminalConfig = vscode.workspace.getConfiguration('terminal.integrated');
  const markdownConfig = vscode.workspace.getConfiguration('markdown.preview');

  const target = vscode.ConfigurationTarget.Global;

  if (settings.fontFamily) {
    await editorConfig.update('fontFamily', settings.fontFamily, target);
  }
  if (settings.fontSize) {
    await editorConfig.update('fontSize', Number(settings.fontSize), target);
  }
  if (settings.fontWeight) {
    await editorConfig.update('fontWeight', String(settings.fontWeight), target);
  }
  if (settings.lineHeight !== undefined) {
    await editorConfig.update('lineHeight', Number(settings.lineHeight), target);
  }
  if (settings.letterSpacing !== undefined) {
    await editorConfig.update('letterSpacing', Number(settings.letterSpacing), target);
  }
  if (settings.fontLigatures !== undefined) {
    await editorConfig.update('fontLigatures', Boolean(settings.fontLigatures), target);
  }

  // Terminal & Markdown syncing
  if (settings.applyToTerminal && settings.fontFamily) {
    await terminalConfig.update('fontFamily', settings.fontFamily, target);
    if (settings.fontSize) {
      await terminalConfig.update('fontSize', Number(settings.fontSize), target);
    }
  }

  if (settings.applyToMarkdown && settings.fontFamily) {
    await markdownConfig.update('fontFamily', settings.fontFamily, target);
    if (settings.fontSize) {
      await markdownConfig.update('fontSize', Number(settings.fontSize), target);
    }
    if (settings.lineHeight) {
      await markdownConfig.update('lineHeight', Number(settings.lineHeight) / 14, target);
    }
  }

  if (showNotification) {
    vscode.window.showInformationMessage(
      `AJ-font: Applied typography settings (${settings.preset || settings.fontFamily})`
    );
  }
}

/**
 * Reset VS Code Editor typography settings back to defaults
 */
async function resetTypographySettings() {
  const editorConfig = vscode.workspace.getConfiguration('editor');
  const terminalConfig = vscode.workspace.getConfiguration('terminal.integrated');
  const target = vscode.ConfigurationTarget.Global;

  await editorConfig.update('fontFamily', undefined, target);
  await editorConfig.update('fontSize', undefined, target);
  await editorConfig.update('fontWeight', undefined, target);
  await editorConfig.update('lineHeight', undefined, target);
  await editorConfig.update('letterSpacing', undefined, target);
  await editorConfig.update('fontLigatures', undefined, target);

  await terminalConfig.update('fontFamily', undefined, target);
  await terminalConfig.update('fontSize', undefined, target);

  vscode.window.showInformationMessage('AJ-font: Editor typography reset to default settings.');
}

/**
 * Toggle VS Code workbench color theme between Light and Dark,
 * preserving the user's previously used light/dark theme names.
 */
async function toggleVscodeLightDarkMode(context) {
  const workbenchConfig = vscode.workspace.getConfiguration('workbench');
  const currentTheme = workbenchConfig.get('colorTheme');
  const kind = vscode.window.activeColorTheme.kind;
  const isCurrentlyLight =
    kind === vscode.ColorThemeKind.Light ||
    kind === vscode.ColorThemeKind.HighContrastLight;

  if (isCurrentlyLight) {
    if (currentTheme) {
      await context.globalState.update('ajFontLastLightTheme', currentTheme);
    }
    const targetDark =
      context.globalState.get('ajFontLastDarkTheme') || 'Default Dark Modern';
    await workbenchConfig.update(
      'colorTheme',
      targetDark,
      vscode.ConfigurationTarget.Global
    );
    vscode.window.showInformationMessage(
      `AJ-font: Switched VS Code to Dark Mode (${targetDark}).`
    );
    return 'dark';
  } else {
    if (currentTheme) {
      await context.globalState.update('ajFontLastDarkTheme', currentTheme);
    }
    const targetLight =
      context.globalState.get('ajFontLastLightTheme') || 'Default Light Modern';
    await workbenchConfig.update(
      'colorTheme',
      targetLight,
      vscode.ConfigurationTarget.Global
    );
    vscode.window.showInformationMessage(
      `AJ-font: Switched VS Code to Light Mode (${targetLight}).`
    );
    return 'light';
  }
}

/**
 * Webview View Provider for the Activity Bar Sidebar
 */
class TypographyStudioViewProvider {
  constructor(extensionUri, context) {
    this._extensionUri = extensionUri;
    this._context = context;
    this._view = null;
  }

  _getCurrentVscodeThemeKind() {
    const kind = vscode.window.activeColorTheme.kind;
    return kind === vscode.ColorThemeKind.Light ||
      kind === vscode.ColorThemeKind.HighContrastLight
      ? 'light'
      : 'dark';
  }

  resolveWebviewView(webviewView) {
    this._view = webviewView;

    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [this._extensionUri]
    };

    webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);

    webviewView.webview.onDidReceiveMessage(async (data) => {
      switch (data.type) {
        case 'apply':
          await applyTypographySettings(data.settings, true);
          await this._context.globalState.update('ajFontCurrentSettings', data.settings);
          break;

        case 'reset':
          await resetTypographySettings();
          await this._context.globalState.update('ajFontCurrentSettings', undefined);
          if (this._view) {
            this._view.webview.postMessage({ type: 'settingsReset' });
          }
          break;

        case 'setUiTheme': {
          const mode = ['auto', 'light', 'dark'].includes(data.theme) ? data.theme : 'auto';
          await this._context.globalState.update('ajFontUiTheme', mode);
          const ajConfig = vscode.workspace.getConfiguration('ajFont');
          await ajConfig.update('uiTheme', mode, vscode.ConfigurationTarget.Global);
          break;
        }

        case 'toggleVscodeTheme': {
          const nextMode = await toggleVscodeLightDarkMode(this._context);
          if (this._view) {
            this._view.webview.postMessage({
              type: 'vscodeThemeChanged',
              vscodeThemeKind: nextMode
            });
          }
          break;
        }

        case 'getInitialState': {
          const saved = this._context.globalState.get('ajFontCurrentSettings');
          const editorConfig = vscode.workspace.getConfiguration('editor');
          const ajConfig = vscode.workspace.getConfiguration('ajFont');
          const uiTheme =
            this._context.globalState.get('ajFontUiTheme') ||
            ajConfig.get('uiTheme') ||
            'auto';
          const current = saved || {
            fontFamily: editorConfig.get('fontFamily') || "'Cascadia Code', monospace",
            fontSize: editorConfig.get('fontSize') || 14,
            fontWeight: editorConfig.get('fontWeight') || '400',
            lineHeight: editorConfig.get('lineHeight') || 24,
            letterSpacing: editorConfig.get('letterSpacing') || 0,
            fontLigatures: editorConfig.get('fontLigatures') || true,
            preset: 'developer',
            applyToTerminal: true,
            applyToMarkdown: true
          };
          webviewView.webview.postMessage({
            type: 'initialState',
            settings: current,
            uiTheme,
            vscodeThemeKind: this._getCurrentVscodeThemeKind()
          });
          break;
        }
      }
    });
  }

  notifyThemeChange() {
    if (this._view) {
      this._view.webview.postMessage({
        type: 'vscodeThemeChanged',
        vscodeThemeKind: this._getCurrentVscodeThemeKind()
      });
    }
  }

  _getHtmlForWebview(webview) {
    const logoUri = webview.asWebviewUri(vscode.Uri.joinPath(this._extensionUri, 'media', 'logo.png'));

    return `<!DOCTYPE html>
<html lang="en" data-theme="auto">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>AJ-font Typography Studio</title>
  <style>
    :root,
    html[data-theme="auto"] {
      --bg: var(--vscode-sideBar-background);
      --fg: var(--vscode-foreground);
      --muted: var(--vscode-descriptionForeground);
      --accent: var(--vscode-button-background, #2563eb);
      --accent-hover: var(--vscode-button-hoverBackground, #1d4ed8);
      --accent-fg: var(--vscode-button-foreground, #ffffff);
      --border: var(--vscode-widget-border, rgba(128,128,128,0.22));
      --card-bg: var(--vscode-editorWidget-background, rgba(128,128,128,0.08));
      --input-bg: var(--vscode-input-background, #1e1e1e);
      --input-fg: var(--vscode-input-foreground, #cccccc);
      --pill-active-bg: var(--accent);
      --pill-active-fg: var(--accent-fg);
      --shadow: 0 2px 6px rgba(0, 0, 0, 0.16);
    }

    html[data-theme="light"] {
      --bg: #f8fafc;
      --fg: #0f172a;
      --muted: #64748b;
      --accent: #2563eb;
      --accent-hover: #1d4ed8;
      --accent-fg: #ffffff;
      --border: #cbd5e1;
      --card-bg: #ffffff;
      --input-bg: #ffffff;
      --input-fg: #0f172a;
      --pill-active-bg: #2563eb;
      --pill-active-fg: #ffffff;
      --shadow: 0 2px 8px rgba(15, 23, 42, 0.08);
    }

    html[data-theme="dark"] {
      --bg: #0b1221;
      --fg: #f8fafc;
      --muted: #94a3b8;
      --accent: #3b82f6;
      --accent-hover: #2563eb;
      --accent-fg: #ffffff;
      --border: rgba(255, 255, 255, 0.12);
      --card-bg: #131d33;
      --input-bg: #1b2845;
      --input-fg: #f8fafc;
      --pill-active-bg: #3b82f6;
      --pill-active-fg: #ffffff;
      --shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: var(--vscode-font-family, sans-serif);
      font-size: 12px;
      color: var(--fg);
      background: var(--bg);
      padding: 12px;
      line-height: 1.4;
      user-select: none;
      transition: background 0.2s ease, color 0.2s ease;
    }
    .header {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 12px;
      padding-bottom: 10px;
      border-bottom: 1px solid var(--border);
    }
    .logo-img {
      width: 32px;
      height: 32px;
      border-radius: 7px;
      object-fit: cover;
      box-shadow: var(--shadow);
      flex-shrink: 0;
    }
    .brand-text {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-width: 0;
    }
    .brand-title-row {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .brand-title {
      font-weight: 700;
      font-size: 14px;
      letter-spacing: -0.3px;
    }
    .brand-sub {
      font-size: 10px;
      color: var(--muted);
    }
    .badge {
      font-size: 9px;
      background: var(--accent);
      color: var(--accent-fg);
      padding: 1px 6px;
      border-radius: 10px;
      font-weight: 700;
    }
    .theme-quick-btn {
      background: var(--card-bg);
      border: 1px solid var(--border);
      color: var(--fg);
      width: 28px;
      height: 28px;
      border-radius: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.15s ease;
      flex-shrink: 0;
    }
    .theme-quick-btn:hover {
      border-color: var(--accent);
      color: var(--accent);
    }
    .appearance-card {
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 8px;
      margin-bottom: 14px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      box-shadow: var(--shadow);
    }
    .segmented-control {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 4px;
      background: var(--bg);
      padding: 3px;
      border-radius: 5px;
      border: 1px solid var(--border);
    }
    .seg-btn {
      background: transparent;
      border: none;
      color: var(--muted);
      padding: 4px 6px;
      border-radius: 4px;
      font-size: 10px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .seg-btn:hover {
      color: var(--fg);
    }
    .seg-btn.active {
      background: var(--pill-active-bg);
      color: var(--pill-active-fg);
    }
    .vscode-theme-btn {
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
      background: transparent;
      border: 1px solid var(--border);
      color: var(--fg);
      padding: 5px 8px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .vscode-theme-btn:hover {
      border-color: var(--accent);
    }
    .theme-status-pill {
      font-size: 9px;
      font-weight: 700;
      padding: 1px 6px;
      border-radius: 999px;
      background: var(--bg);
      border: 1px solid var(--border);
      color: var(--muted);
      text-transform: uppercase;
    }
    .section-label {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.6px;
      color: var(--muted);
      margin-bottom: 6px;
      display: block;
    }
    .presets-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 5px;
      margin-bottom: 14px;
    }
    .preset-btn {
      background: var(--card-bg);
      border: 1px solid var(--border);
      color: var(--fg);
      padding: 6px 4px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 500;
      cursor: pointer;
      text-align: center;
      transition: all 0.15s ease;
    }
    .preset-btn:hover {
      border-color: var(--accent);
    }
    .preset-btn.active {
      background: var(--accent);
      color: var(--accent-fg);
      border-color: var(--accent);
      font-weight: 600;
    }
    .control-group {
      display: flex;
      flex-direction: column;
      gap: 4px;
      margin-bottom: 10px;
    }
    .label-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    label {
      font-size: 11px;
      font-weight: 600;
    }
    .val-readout {
      font-family: monospace;
      font-size: 10px;
      color: var(--muted);
    }
    select, input[type="text"] {
      background: var(--input-bg);
      color: var(--input-fg);
      border: 1px solid var(--border);
      border-radius: 4px;
      padding: 5px 8px;
      font-size: 11px;
      width: 100%;
      outline: none;
    }
    select:focus, input[type="text"]:focus {
      border-color: var(--accent);
    }
    input[type="range"] {
      width: 100%;
      height: 4px;
      background: var(--card-bg);
      accent-color: var(--accent);
      outline: none;
      border-radius: 2px;
      cursor: pointer;
    }
    .checkbox-row {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-bottom: 8px;
      font-size: 11px;
      cursor: pointer;
    }
    .checkbox-row input {
      accent-color: var(--accent);
    }
    .preview-card {
      background: var(--card-bg);
      border: 1px dashed var(--border);
      border-radius: 6px;
      padding: 8px 10px;
      margin: 12px 0;
      min-height: 54px;
    }
    .preview-code {
      font-size: 12px;
      line-height: 1.5;
      white-space: pre-wrap;
      word-break: break-all;
    }
    .actions-row {
      display: flex;
      gap: 6px;
      margin-top: 14px;
    }
    .btn {
      flex: 1;
      padding: 7px 10px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      border: 1px solid transparent;
      text-align: center;
    }
    .btn-primary {
      background: var(--accent);
      color: var(--accent-fg);
    }
    .btn-primary:hover {
      background: var(--accent-hover);
    }
    .btn-secondary {
      background: var(--card-bg);
      border-color: var(--border);
      color: var(--fg);
    }
    .btn-secondary:hover {
      border-color: var(--accent);
    }
  </style>
</head>
<body>
  <div class="header">
    <img class="logo-img" src="${logoUri}" alt="AJ-font">
    <div class="brand-text">
      <div class="brand-title-row">
        <span class="brand-title">AJ-font</span>
        <span class="badge">STUDIO</span>
      </div>
      <span class="brand-sub">by Jhilel Amine</span>
    </div>
    <button class="theme-quick-btn" id="quickThemeToggleBtn" title="Toggle Studio Light / Dark Mode" aria-label="Toggle Studio Light or Dark Mode">
      <svg id="themeQuickIcon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="5"></circle>
        <line x1="12" y1="1" x2="12" y2="3"></line>
        <line x1="12" y1="21" x2="12" y2="23"></line>
        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
        <line x1="1" y1="12" x2="3" y2="12"></line>
        <line x1="21" y1="12" x2="23" y2="12"></line>
        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
        <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
      </svg>
    </button>
  </div>

  <span class="section-label">Appearance & Mode</span>
  <div class="appearance-card">
    <div class="segmented-control" id="uiThemeSelector">
      <button class="seg-btn active" data-theme-mode="auto">Auto</button>
      <button class="seg-btn" data-theme-mode="light">Light</button>
      <button class="seg-btn" data-theme-mode="dark">Dark</button>
    </div>
    <button class="vscode-theme-btn" id="vscodeThemeBtn" title="Switch VS Code editor between Light and Dark theme">
      <span>VS Code Theme</span>
      <span class="theme-status-pill" id="vscodeThemeLabel">Dark</span>
    </button>
  </div>

  <span class="section-label">Typography Presets</span>
  <div class="presets-grid" id="presetsGrid">
    <button class="preset-btn active" data-preset="modern">Modern</button>
    <button class="preset-btn" data-preset="minimal">Minimal</button>
    <button class="preset-btn" data-preset="developer">Developer</button>
    <button class="preset-btn" data-preset="elegant">Elegant</button>
    <button class="preset-btn" data-preset="reading">Reading</button>
    <button class="preset-btn" data-preset="arabic">Arabic</button>
  </div>

  <div class="control-group">
    <div class="label-row">
      <label for="fontSelect">Font Family</label>
    </div>
    <select id="fontSelect">
      <option value="'JetBrains Mono', 'Fira Code', monospace">JetBrains Mono</option>
      <option value="'Fira Code', 'Cascadia Code', monospace">Fira Code</option>
      <option value="'Cascadia Code', monospace">Cascadia Code</option>
      <option value="'Cascadia Mono', monospace">Cascadia Mono</option>
      <option value="Consolas, 'Courier New', monospace">Consolas</option>
      <option value="'Cairo', 'Amiri', monospace">Cairo (Arabic)</option>
      <option value="'Amiri', 'Tajawal', monospace">Amiri (Arabic)</option>
      <option value="__custom__">Custom Font...</option>
    </select>
    <input type="text" id="customFontInput" placeholder="Enter custom font family name..." style="display:none; margin-top:4px;">
  </div>

  <div class="control-group">
    <div class="label-row">
      <label for="fontSizeRange">Font Size</label>
      <span class="val-readout" id="fontSizeVal">14px</span>
    </div>
    <input type="range" id="fontSizeRange" min="10" max="24" step="1" value="14">
  </div>

  <div class="control-group">
    <div class="label-row">
      <label for="fontWeightSelect">Font Weight</label>
    </div>
    <select id="fontWeightSelect">
      <option value="300">300 (Light)</option>
      <option value="400" selected>400 (Regular)</option>
      <option value="500">500 (Medium)</option>
      <option value="600">600 (SemiBold)</option>
      <option value="700">700 (Bold)</option>
    </select>
  </div>

  <div class="control-group">
    <div class="label-row">
      <label for="lineHeightRange">Line Height</label>
      <span class="val-readout" id="lineHeightVal">24px</span>
    </div>
    <input type="range" id="lineHeightRange" min="16" max="36" step="1" value="24">
  </div>

  <div class="control-group">
    <div class="label-row">
      <label for="letterSpacingRange">Letter Spacing</label>
      <span class="val-readout" id="letterSpacingVal">0px</span>
    </div>
    <input type="range" id="letterSpacingRange" min="-1" max="3" step="0.5" value="0">
  </div>

  <label class="checkbox-row">
    <input type="checkbox" id="ligaturesCheck" checked>
    <span>Enable Font Ligatures (=&gt;, !=, ===)</span>
  </label>

  <label class="checkbox-row">
    <input type="checkbox" id="syncTerminalCheck" checked>
    <span>Sync to Integrated Terminal</span>
  </label>

  <label class="checkbox-row">
    <input type="checkbox" id="syncMarkdownCheck" checked>
    <span>Sync to Markdown Preview</span>
  </label>

  <span class="section-label">Live Preview</span>
  <div class="preview-card">
    <div class="preview-code" id="previewCode">const arrow = () =&gt; { return true; };</div>
  </div>

  <div class="actions-row">
    <button class="btn btn-secondary" id="resetBtn">Reset</button>
    <button class="btn btn-primary" id="applyBtn">Apply to VS Code</button>
  </div>

  <script>
    const vscode = acquireVsCodeApi();

    const PRESETS = {
      modern: { fontFamily: "'Cascadia Code', 'Segoe UI Variable', sans-serif", fontSize: 14, fontWeight: '400', lineHeight: 24, letterSpacing: 0, fontLigatures: true },
      minimal: { fontFamily: "Consolas, 'Courier New', monospace", fontSize: 13, fontWeight: '400', lineHeight: 20, letterSpacing: -0.2, fontLigatures: false },
      developer: { fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace", fontSize: 14, fontWeight: '400', lineHeight: 24, letterSpacing: 0, fontLigatures: true },
      elegant: { fontFamily: "'Fira Code', 'Operator Mono', Menlo, monospace", fontSize: 14, fontWeight: '300', lineHeight: 26, letterSpacing: 0.3, fontLigatures: true },
      reading: { fontFamily: "'Cascadia Mono', 'Roboto Mono', monospace", fontSize: 15, fontWeight: '400', lineHeight: 28, letterSpacing: 0.2, fontLigatures: true },
      arabic: { fontFamily: "'Cairo', 'Amiri', 'Tajawal', 'Cascadia Code', monospace", fontSize: 15, fontWeight: '500', lineHeight: 28, letterSpacing: 0, fontLigatures: true }
    };

    let activePreset = 'modern';
    let currentUiTheme = 'auto';
    let currentVscodeKind = 'dark';

    const quickThemeToggleBtn = document.getElementById('quickThemeToggleBtn');
    const themeQuickIcon = document.getElementById('themeQuickIcon');
    const uiThemeBtns = document.querySelectorAll('#uiThemeSelector .seg-btn');
    const vscodeThemeBtn = document.getElementById('vscodeThemeBtn');
    const vscodeThemeLabel = document.getElementById('vscodeThemeLabel');

    const presetBtns = document.querySelectorAll('.preset-btn');
    const fontSelect = document.getElementById('fontSelect');
    const customFontInput = document.getElementById('customFontInput');
    const fontSizeRange = document.getElementById('fontSizeRange');
    const fontSizeVal = document.getElementById('fontSizeVal');
    const fontWeightSelect = document.getElementById('fontWeightSelect');
    const lineHeightRange = document.getElementById('lineHeightRange');
    const lineHeightVal = document.getElementById('lineHeightVal');
    const letterSpacingRange = document.getElementById('letterSpacingRange');
    const letterSpacingVal = document.getElementById('letterSpacingVal');
    const ligaturesCheck = document.getElementById('ligaturesCheck');
    const syncTerminalCheck = document.getElementById('syncTerminalCheck');
    const syncMarkdownCheck = document.getElementById('syncMarkdownCheck');
    const previewCode = document.getElementById('previewCode');
    const applyBtn = document.getElementById('applyBtn');
    const resetBtn = document.getElementById('resetBtn');

    function updateQuickThemeIcon(effectiveTheme) {
      if (effectiveTheme === 'light') {
        themeQuickIcon.innerHTML = '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>';
      } else {
        themeQuickIcon.innerHTML = '<circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>';
      }
    }

    function applyUiTheme(mode, persist = false) {
      currentUiTheme = ['auto', 'light', 'dark'].includes(mode) ? mode : 'auto';
      document.documentElement.setAttribute('data-theme', currentUiTheme);
      uiThemeBtns.forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-theme-mode') === currentUiTheme);
      });
      const effective = currentUiTheme === 'auto' ? currentVscodeKind : currentUiTheme;
      updateQuickThemeIcon(effective);
      if (persist) {
        vscode.postMessage({ type: 'setUiTheme', theme: currentUiTheme });
      }
    }

    function updateVscodeThemeLabel(kind) {
      currentVscodeKind = kind === 'light' ? 'light' : 'dark';
      vscodeThemeLabel.textContent = currentVscodeKind === 'light' ? 'Light' : 'Dark';
      if (currentUiTheme === 'auto') {
        updateQuickThemeIcon(currentVscodeKind);
      }
    }

    uiThemeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        applyUiTheme(btn.getAttribute('data-theme-mode'), true);
      });
    });

    quickThemeToggleBtn.addEventListener('click', () => {
      const effective = currentUiTheme === 'auto' ? currentVscodeKind : currentUiTheme;
      const next = effective === 'light' ? 'dark' : 'light';
      applyUiTheme(next, true);
    });

    vscodeThemeBtn.addEventListener('click', () => {
      vscode.postMessage({ type: 'toggleVscodeTheme' });
    });

    function updatePreview() {
      const isCustom = fontSelect.value === '__custom__';
      const family = isCustom ? (customFontInput.value.trim() || 'monospace') : fontSelect.value;
      const size = fontSizeRange.value + 'px';
      const weight = fontWeightSelect.value;
      const lh = lineHeightRange.value + 'px';
      const ls = letterSpacingRange.value + 'px';

      previewCode.style.fontFamily = family;
      previewCode.style.fontSize = size;
      previewCode.style.fontWeight = weight;
      previewCode.style.lineHeight = lh;
      previewCode.style.letterSpacing = ls;

      if (family.includes('Cairo') || family.includes('Amiri')) {
        previewCode.textContent = 'دالة تجريبية = () =&gt; { return "خط عربي"; };';
        previewCode.dir = 'rtl';
      } else {
        previewCode.textContent = 'const format = (x) =&gt; x !== null ? x : 0;';
        previewCode.dir = 'ltr';
      }
    }

    function setPreset(name) {
      activePreset = name;
      presetBtns.forEach(b => b.classList.toggle('active', b.getAttribute('data-preset') === name));
      const p = PRESETS[name];
      if (!p) return;

      let found = false;
      for (let i = 0; i < fontSelect.options.length; i++) {
        if (fontSelect.options[i].value === p.fontFamily) {
          fontSelect.selectedIndex = i;
          found = true;
          break;
        }
      }
      if (!found) {
        fontSelect.value = '__custom__';
        customFontInput.style.display = 'block';
        customFontInput.value = p.fontFamily;
      } else {
        customFontInput.style.display = 'none';
      }

      fontSizeRange.value = p.fontSize;
      fontSizeVal.textContent = p.fontSize + 'px';
      fontWeightSelect.value = p.fontWeight;
      lineHeightRange.value = p.lineHeight;
      lineHeightVal.textContent = p.lineHeight + 'px';
      letterSpacingRange.value = p.letterSpacing;
      letterSpacingVal.textContent = p.letterSpacing + 'px';
      ligaturesCheck.checked = p.fontLigatures;

      updatePreview();
    }

    presetBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        setPreset(btn.getAttribute('data-preset'));
      });
    });

    fontSelect.addEventListener('change', () => {
      customFontInput.style.display = fontSelect.value === '__custom__' ? 'block' : 'none';
      presetBtns.forEach(b => b.classList.remove('active'));
      updatePreview();
    });

    customFontInput.addEventListener('input', updatePreview);

    fontSizeRange.addEventListener('input', () => {
      fontSizeVal.textContent = fontSizeRange.value + 'px';
      presetBtns.forEach(b => b.classList.remove('active'));
      updatePreview();
    });

    fontWeightSelect.addEventListener('change', () => {
      presetBtns.forEach(b => b.classList.remove('active'));
      updatePreview();
    });

    lineHeightRange.addEventListener('input', () => {
      lineHeightVal.textContent = lineHeightRange.value + 'px';
      presetBtns.forEach(b => b.classList.remove('active'));
      updatePreview();
    });

    letterSpacingRange.addEventListener('input', () => {
      letterSpacingVal.textContent = letterSpacingRange.value + 'px';
      presetBtns.forEach(b => b.classList.remove('active'));
      updatePreview();
    });

    applyBtn.addEventListener('click', () => {
      const isCustom = fontSelect.value === '__custom__';
      const family = isCustom ? (customFontInput.value.trim() || 'monospace') : fontSelect.value;
      const settings = {
        preset: activePreset,
        fontFamily: family,
        fontSize: parseInt(fontSizeRange.value, 10),
        fontWeight: fontWeightSelect.value,
        lineHeight: parseInt(lineHeightRange.value, 10),
        letterSpacing: parseFloat(letterSpacingRange.value),
        fontLigatures: ligaturesCheck.checked,
        applyToTerminal: syncTerminalCheck.checked,
        applyToMarkdown: syncMarkdownCheck.checked
      };
      vscode.postMessage({ type: 'apply', settings });
    });

    resetBtn.addEventListener('click', () => {
      vscode.postMessage({ type: 'reset' });
    });

    window.addEventListener('message', event => {
      const message = event.data;
      if (message.type === 'initialState') {
        if (message.vscodeThemeKind) {
          updateVscodeThemeLabel(message.vscodeThemeKind);
        }
        applyUiTheme(message.uiTheme || 'auto', false);

        const s = message.settings;
        if (s.applyToTerminal !== undefined) {
          syncTerminalCheck.checked = Boolean(s.applyToTerminal);
        }
        if (s.applyToMarkdown !== undefined) {
          syncMarkdownCheck.checked = Boolean(s.applyToMarkdown);
        }
        if (s.preset && PRESETS[s.preset]) {
          setPreset(s.preset);
        } else {
          fontSizeRange.value = s.fontSize || 14;
          fontSizeVal.textContent = (s.fontSize || 14) + 'px';
          fontWeightSelect.value = s.fontWeight || '400';
          lineHeightRange.value = s.lineHeight || 24;
          lineHeightVal.textContent = (s.lineHeight || 24) + 'px';
          letterSpacingRange.value = s.letterSpacing || 0;
          letterSpacingVal.textContent = (s.letterSpacing || 0) + 'px';
          ligaturesCheck.checked = Boolean(s.fontLigatures);
          updatePreview();
        }
      } else if (message.type === 'vscodeThemeChanged') {
        updateVscodeThemeLabel(message.vscodeThemeKind);
      } else if (message.type === 'settingsReset') {
        setPreset('minimal');
      }
    });

    // Request initial state on load
    vscode.postMessage({ type: 'getInitialState' });
  </script>
</body>
</html>`;
  }
}

/**
 * Extension Activation
 */
function activate(context) {
  // Register Activity Bar Sidebar Webview
  const provider = new TypographyStudioViewProvider(context.extensionUri, context);
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider('ajFont.typographyStudio', provider)
  );

  // Command: Open Typography Studio
  context.subscriptions.push(
    vscode.commands.registerCommand('aj-font.openStudio', () => {
      vscode.commands.executeCommand('ajFont.typographyStudio.focus');
    })
  );

  // Command: Quick Apply Preset (QuickPick)
  context.subscriptions.push(
    vscode.commands.registerCommand('aj-font.applyPreset', async () => {
      const items = Object.keys(PRESETS).map(key => {
        const p = PRESETS[key];
        return {
          label: `$(symbol-text) ${p.name}`,
          description: p.fontFamily,
          detail: p.description,
          presetKey: key
        };
      });

      const selected = await vscode.window.showQuickPick(items, {
        placeHolder: 'Select an AJ-font Typography Preset for VS Code'
      });

      if (selected) {
        const preset = PRESETS[selected.presetKey];
        await applyTypographySettings({
          preset: selected.presetKey,
          ...preset,
          applyToTerminal: true,
          applyToMarkdown: true
        });
        await context.globalState.update('ajFontCurrentSettings', preset);
      }
    })
  );

  // Command: Reset Fonts
  context.subscriptions.push(
    vscode.commands.registerCommand('aj-font.resetFonts', async () => {
      const confirm = await vscode.window.showWarningMessage(
        'Are you sure you want to reset all VS Code typography settings back to defaults?',
        'Yes, Reset',
        'Cancel'
      );
      if (confirm === 'Yes, Reset') {
        await resetTypographySettings();
      }
    })
  );

  // Command: Toggle Font Ligatures
  context.subscriptions.push(
    vscode.commands.registerCommand('aj-font.toggleLigatures', async () => {
      const editorConfig = vscode.workspace.getConfiguration('editor');
      const current = editorConfig.get('fontLigatures');
      const next = !current;
      await editorConfig.update('fontLigatures', next, vscode.ConfigurationTarget.Global);
      vscode.window.showInformationMessage(
        `AJ-font: Font ligatures ${next ? 'enabled' : 'disabled'}.`
      );
    })
  );

  // Command: Toggle Light / Dark Mode
  context.subscriptions.push(
    vscode.commands.registerCommand('aj-font.toggleLightMode', async () => {
      await toggleVscodeLightDarkMode(context);
      provider.notifyThemeChange();
    })
  );

  // Sync VS Code theme changes to the Webview Studio
  context.subscriptions.push(
    vscode.window.onDidChangeActiveColorTheme(() => {
      provider.notifyThemeChange();
    })
  );
}

function deactivate() {}

module.exports = {
  activate,
  deactivate
};
