/**
 * AJ-font — Popup Controller
 * Manages user interactions, presets, live preview, theme switcher, and tab synchronization.
 */

// Presets mapping
const PRESETS = {
  modern: {
    fontFamily: 'Inter',
    fontSize: 100,
    fontWeight: '400',
    lineHeight: '1.6',
    letterSpacing: '0'
  },
  minimal: {
    fontFamily: 'system-ui',
    fontSize: 100,
    fontWeight: '400',
    lineHeight: '1.5',
    letterSpacing: '-0.2'
  },
  developer: {
    fontFamily: 'JetBrains Mono',
    fontSize: 100,
    fontWeight: '400',
    lineHeight: '1.7',
    letterSpacing: '0'
  },
  elegant: {
    fontFamily: 'Playfair Display',
    fontSize: 105,
    fontWeight: '400',
    lineHeight: '1.7',
    letterSpacing: '0.3'
  },
  reading: {
    fontFamily: 'Literata',
    fontSize: 110,
    fontWeight: '400',
    lineHeight: '1.8',
    letterSpacing: '0.2'
  },
  arabic: {
    fontFamily: 'Cairo',
    fontSize: 105,
    fontWeight: '500',
    lineHeight: '1.8',
    letterSpacing: '0'
  }
};

// DOM References
const siteDomainEl = document.getElementById('siteDomain');
const siteStatusDot = document.getElementById('siteStatusDot');
const masterToggle = document.getElementById('masterToggle');
const themeToggleBtn = document.getElementById('themeToggleBtn');
const themeIcon = document.getElementById('themeIcon');
const optionsBtn = document.getElementById('optionsBtn');

const presetChips = document.querySelectorAll('.preset-chip');
const fontSelect = document.getElementById('fontSelect');
const fontCategoryBadge = document.getElementById('fontCategoryBadge');
const customFontWrapper = document.getElementById('customFontWrapper');
const customFontInput = document.getElementById('customFontInput');
const applyCustomFontBtn = document.getElementById('applyCustomFontBtn');

const fontWeightSelect = document.getElementById('fontWeightSelect');
const fontSizeRange = document.getElementById('fontSizeRange');
const fontSizeValue = document.getElementById('fontSizeValue');
const lineHeightRange = document.getElementById('lineHeightRange');
const lineHeightValue = document.getElementById('lineHeightValue');
const letterSpacingRange = document.getElementById('letterSpacingRange');
const letterSpacingValue = document.getElementById('letterSpacingValue');

const previewFontName = document.getElementById('previewFontName');
const previewSample = document.getElementById('previewSample');

const resetBtn = document.getElementById('resetBtn');
const applyBtn = document.getElementById('applyBtn');
const toastEl = document.getElementById('toast');

let currentDomain = '';
let currentTabId = null;
let activePreset = 'modern';
let customFontLoaded = '';

/**
 * Show temporary toast message
 */
function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  setTimeout(() => {
    toastEl.classList.remove('show');
  }, 2200);
}

/**
 * Load Google Font link for popup preview
 */
function loadFontForPreview(fontFamily) {
  if (!fontFamily || fontFamily === 'system-ui' || fontFamily === 'monospace' || fontFamily === 'Georgia') return;

  const linkId = 'aj-font-preview-font-link';
  let link = document.getElementById(linkId);
  if (!link) {
    link = document.createElement('link');
    link.id = linkId;
    link.rel = 'stylesheet';
    document.head.appendChild(link);
  }

  const formatted = fontFamily.trim().replace(/\s+/g, '+');
  link.href = `https://fonts.googleapis.com/css2?family=${formatted}:wght@300;400;500;600;700;800&display=swap`;
}

/**
 * Update the Live Preview Box
 */
function updatePreview() {
  const isCustom = fontSelect.value === '__custom__';
  const family = isCustom ? (customFontLoaded || customFontInput.value.trim() || 'Inter') : fontSelect.value;
  const weight = fontWeightSelect.value;
  const size = fontSizeRange.value;
  const lineHeight = lineHeightRange.value;
  const letterSpacing = letterSpacingRange.value;

  loadFontForPreview(family);

  previewSample.style.fontFamily = `"${family}", sans-serif`;
  previewSample.style.fontWeight = weight;
  previewSample.style.lineHeight = lineHeight;
  previewSample.style.letterSpacing = `${letterSpacing}px`;

  previewFontName.textContent = `${family} • ${weight}`;

  // If Arabic, display Arabic sample text
  if (['Cairo', 'Amiri', 'Tajawal'].includes(family)) {
    previewSample.textContent = 'نص تجريبي لاختبار جمال الخط والتنسيق وسهولة القراءة.';
    previewSample.dir = 'rtl';
  } else {
    previewSample.textContent = 'The quick brown fox jumps over the lazy dog. 1234567890.';
    previewSample.dir = 'ltr';
  }
}

/**
 * Set Form Values from a Settings Object
 */
function populateForm(settings) {
  if (!settings) return;

  masterToggle.checked = settings.enabled !== false;
  siteStatusDot.classList.toggle('disabled', !masterToggle.checked);

  // Check if fontFamily matches one in the dropdown
  let found = false;
  for (let i = 0; i < fontSelect.options.length; i++) {
    if (fontSelect.options[i].value === settings.fontFamily) {
      fontSelect.selectedIndex = i;
      found = true;
      break;
    }
  }

  if (!found && settings.fontFamily) {
    fontSelect.value = '__custom__';
    customFontWrapper.classList.remove('hidden');
    customFontInput.value = settings.fontFamily;
    customFontLoaded = settings.fontFamily;
    fontCategoryBadge.textContent = 'Custom Font';
  } else {
    customFontWrapper.classList.add('hidden');
    fontCategoryBadge.textContent = settings.fontFamily === 'system-ui' ? 'System' : 'Google Font';
  }

  fontWeightSelect.value = settings.fontWeight || '400';

  fontSizeRange.value = settings.fontSize || 100;
  fontSizeValue.textContent = `${fontSizeRange.value}%`;

  lineHeightRange.value = settings.lineHeight || '1.6';
  lineHeightValue.textContent = `${lineHeightRange.value}x`;

  letterSpacingRange.value = settings.letterSpacing !== undefined ? settings.letterSpacing : '0';
  letterSpacingValue.textContent = `${letterSpacingRange.value}px`;

  // Highlight matching preset if any
  updateActivePresetChip(settings.preset || null);
  updatePreview();
}

/**
 * Highlights the active preset button
 */
function updateActivePresetChip(presetName) {
  activePreset = presetName;
  presetChips.forEach(chip => {
    if (chip.getAttribute('data-preset') === presetName) {
      chip.classList.add('active');
    } else {
      chip.classList.remove('active');
    }
  });
}

/**
 * Apply a preset to the controls
 */
function applyPreset(name) {
  const config = PRESETS[name];
  if (!config) return;

  updateActivePresetChip(name);

  // Set font
  fontSelect.value = config.fontFamily;
  customFontWrapper.classList.add('hidden');
  fontCategoryBadge.textContent = config.fontFamily === 'system-ui' ? 'System' : 'Google Font';

  fontWeightSelect.value = config.fontWeight;

  fontSizeRange.value = config.fontSize;
  fontSizeValue.textContent = `${config.fontSize}%`;

  lineHeightRange.value = config.lineHeight;
  lineHeightValue.textContent = `${config.lineHeight}x`;

  letterSpacingRange.value = config.letterSpacing;
  letterSpacingValue.textContent = `${config.letterSpacing}px`;

  updatePreview();
}

/**
 * Read current form settings into an object
 */
function getFormSettings() {
  const isCustom = fontSelect.value === '__custom__';
  const fontFamily = isCustom ? (customFontInput.value.trim() || 'Inter') : fontSelect.value;

  return {
    domain: currentDomain,
    enabled: masterToggle.checked,
    preset: activePreset,
    fontFamily: fontFamily,
    isCustomFont: isCustom,
    fontWeight: fontWeightSelect.value,
    fontSize: parseInt(fontSizeRange.value, 10),
    lineHeight: lineHeightRange.value,
    letterSpacing: parseFloat(letterSpacingRange.value)
  };
}

/**
 * Send settings to content script on active tab and save to storage
 */
async function saveAndApplySettings() {
  const settings = getFormSettings();

  // Save to Chrome Storage
  const data = await chrome.storage.sync.get(['websites']);
  const websites = data.websites || {};
  websites[currentDomain] = settings;
  await chrome.storage.sync.set({ websites });

  // Send message to active tab
  if (currentTabId) {
    try {
      if (settings.enabled) {
        await chrome.tabs.sendMessage(currentTabId, {
          type: 'APPLY_TYPOGRAPHY',
          settings: settings
        });
      } else {
        await chrome.tabs.sendMessage(currentTabId, {
          type: 'RESET_TYPOGRAPHY'
        });
      }
    } catch (err) {
      console.warn('Tab message failed (tab may not allow content scripts):', err);
    }
  }

  siteStatusDot.classList.toggle('disabled', !settings.enabled);
  showToast(settings.enabled ? 'Applied to ' + currentDomain : 'Disabled on ' + currentDomain);
}

/**
 * Reset settings for current website
 */
async function resetSiteSettings() {
  const data = await chrome.storage.sync.get(['websites']);
  const websites = data.websites || {};
  delete websites[currentDomain];
  await chrome.storage.sync.set({ websites });

  if (currentTabId) {
    try {
      await chrome.tabs.sendMessage(currentTabId, {
        type: 'RESET_TYPOGRAPHY'
      });
    } catch (e) {}
  }

  // Reset to default modern preset
  applyPreset('modern');
  masterToggle.checked = true;
  siteStatusDot.classList.remove('disabled');
  showToast('Reset ' + currentDomain + ' to default');
}

/**
 * Setup Theme Handling (Dark / Light / System)
 */
async function setupTheme() {
  const data = await chrome.storage.sync.get(['theme']);
  let currentTheme = data.theme || 'system';

  function applyTheme(theme) {
    if (theme === 'system') {
      const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    } else {
      document.documentElement.setAttribute('data-theme', theme);
    }
  }

  applyTheme(currentTheme);

  themeToggleBtn.addEventListener('click', async () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const nextTheme = isDark ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', nextTheme);
    await chrome.storage.sync.set({ theme: nextTheme });
  });
}

/**
 * Initialize Popup
 */
async function init() {
  await setupTheme();

  // Get active tab info
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tabs.length > 0 && tabs[0].url) {
    currentTabId = tabs[0].id;
    try {
      const url = new URL(tabs[0].url);
      currentDomain = url.hostname || 'Website';
    } catch (e) {
      currentDomain = 'Web Page';
    }
  } else {
    currentDomain = 'Local Page';
  }

  siteDomainEl.textContent = currentDomain;

  // Load existing settings for this domain
  const res = await chrome.storage.sync.get(['websites']);
  const websites = res.websites || {};
  const siteConfig = websites[currentDomain];

  if (siteConfig) {
    populateForm(siteConfig);
  } else {
    applyPreset('modern');
  }

  // Event Listeners
  masterToggle.addEventListener('change', () => {
    siteStatusDot.classList.toggle('disabled', !masterToggle.checked);
    saveAndApplySettings();
  });

  presetChips.forEach(chip => {
    chip.addEventListener('click', () => {
      const presetName = chip.getAttribute('data-preset');
      applyPreset(presetName);
      saveAndApplySettings();
    });
  });

  fontSelect.addEventListener('change', () => {
    activePreset = null;
    updateActivePresetChip(null);

    if (fontSelect.value === '__custom__') {
      customFontWrapper.classList.remove('hidden');
      customFontInput.focus();
      fontCategoryBadge.textContent = 'Custom Font';
    } else {
      customFontWrapper.classList.add('hidden');
      fontCategoryBadge.textContent = fontSelect.value === 'system-ui' ? 'System' : 'Google Font';
    }
    updatePreview();
  });

  applyCustomFontBtn.addEventListener('click', () => {
    const customVal = customFontInput.value.trim();
    if (customVal) {
      customFontLoaded = customVal;
      loadFontForPreview(customVal);
      updatePreview();
      showToast('Loaded ' + customVal);
    }
  });

  customFontInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      applyCustomFontBtn.click();
    }
  });

  fontWeightSelect.addEventListener('change', () => {
    activePreset = null;
    updateActivePresetChip(null);
    updatePreview();
  });

  fontSizeRange.addEventListener('input', () => {
    fontSizeValue.textContent = `${fontSizeRange.value}%`;
    activePreset = null;
    updateActivePresetChip(null);
    updatePreview();
  });

  lineHeightRange.addEventListener('input', () => {
    lineHeightValue.textContent = `${lineHeightRange.value}x`;
    activePreset = null;
    updateActivePresetChip(null);
    updatePreview();
  });

  letterSpacingRange.addEventListener('input', () => {
    letterSpacingValue.textContent = `${letterSpacingRange.value}px`;
    activePreset = null;
    updateActivePresetChip(null);
    updatePreview();
  });

  resetBtn.addEventListener('click', resetSiteSettings);
  applyBtn.addEventListener('click', saveAndApplySettings);

  optionsBtn.addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });
}

document.addEventListener('DOMContentLoaded', init);
