/**
 * AJ-font — Options Page Controller
 * Manages dashboard views, website database, global fallback, export/import, and theme settings.
 */

// DOM Elements
const navItems = document.querySelectorAll('.nav-item');
const tabPanes = document.querySelectorAll('.tab-pane');
const websitesCountBadge = document.getElementById('websitesCountBadge');
const websitesTableBody = document.getElementById('websitesTableBody');
const emptyWebsitesState = document.getElementById('emptyWebsitesState');
const websiteSearchInput = document.getElementById('websiteSearchInput');
const clearAllBtn = document.getElementById('clearAllBtn');

const themeLightBtn = document.getElementById('themeLightBtn');
const themeDarkBtn = document.getElementById('themeDarkBtn');

// Global Settings Elements
const globalEnableToggle = document.getElementById('globalEnableToggle');
const globalFontSelect = document.getElementById('globalFontSelect');
const globalFontWeight = document.getElementById('globalFontWeight');
const globalFontSize = document.getElementById('globalFontSize');
const globalFontSizeDisplay = document.getElementById('globalFontSizeDisplay');
const globalLineHeight = document.getElementById('globalLineHeight');
const globalLineHeightDisplay = document.getElementById('globalLineHeightDisplay');
const saveGlobalBtn = document.getElementById('saveGlobalBtn');

// Backup Elements
const exportJsonBtn = document.getElementById('exportJsonBtn');
const importJsonInput = document.getElementById('importJsonInput');

// Toast Element
const toastEl = document.getElementById('toast');

let allWebsites = {};

/**
 * Display toast notification
 */
function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  setTimeout(() => {
    toastEl.classList.remove('show');
  }, 2400);
}

/**
 * Tab Navigation
 */
function setupTabs() {
  navItems.forEach(item => {
    item.addEventListener('click', () => {
      const targetTab = item.getAttribute('data-tab');

      navItems.forEach(n => n.classList.remove('active'));
      tabPanes.forEach(p => p.classList.remove('active'));

      item.classList.add('active');
      const pane = document.getElementById(`tab-${targetTab}`);
      if (pane) pane.classList.add('active');
    });
  });
}

/**
 * Theme Manager
 */
async function setupTheme() {
  const data = await chrome.storage.sync.get(['theme']);
  const currentTheme = data.theme || 'dark';

  function setTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    themeLightBtn.classList.toggle('active', t === 'light');
    themeDarkBtn.classList.toggle('active', t === 'dark');
  }

  setTheme(currentTheme);

  themeLightBtn.addEventListener('click', async () => {
    setTheme('light');
    await chrome.storage.sync.set({ theme: 'light' });
  });

  themeDarkBtn.addEventListener('click', async () => {
    setTheme('dark');
    await chrome.storage.sync.set({ theme: 'dark' });
  });
}

/**
 * Render Saved Websites Table
 */
function renderWebsites(filterText = '') {
  websitesTableBody.innerHTML = '';
  const domains = Object.keys(allWebsites);
  const normalizedFilter = filterText.toLowerCase().trim();

  const filtered = domains.filter(d => d.toLowerCase().includes(normalizedFilter));
  websitesCountBadge.textContent = domains.length.toString();

  if (filtered.length === 0) {
    emptyWebsitesState.classList.remove('hidden');
    return;
  }

  emptyWebsitesState.classList.add('hidden');

  filtered.forEach(domain => {
    const config = allWebsites[domain];
    const tr = document.createElement('tr');

    const isEnabled = config.enabled !== false;
    const badgeHtml = isEnabled
      ? `<span class="badge-tag badge-active">Active</span>`
      : `<span class="badge-tag badge-disabled">Disabled</span>`;

    tr.innerHTML = `
      <td>${badgeHtml}</td>
      <td><span class="domain-pill">${escapeHtml(domain)}</span></td>
      <td><strong>${escapeHtml(config.fontFamily || 'Inter')}</strong></td>
      <td>${escapeHtml(config.fontWeight || '400')}</td>
      <td>${config.fontSize || 100}%</td>
      <td>${config.lineHeight || 1.6}x</td>
      <td>${config.letterSpacing !== undefined ? config.letterSpacing : 0}px</td>
      <td class="text-right">
        <button class="btn-icon-danger delete-btn" data-domain="${escapeHtml(domain)}" title="Delete site configuration">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          </svg>
        </button>
      </td>
    `;

    // Bind delete action
    tr.querySelector('.delete-btn').addEventListener('click', async (e) => {
      const targetDomain = e.currentTarget.getAttribute('data-domain');
      await deleteWebsite(targetDomain);
    });

    websitesTableBody.appendChild(tr);
  });
}

/**
 * Delete a specific website configuration
 */
async function deleteWebsite(domain) {
  delete allWebsites[domain];
  await chrome.storage.sync.set({ websites: allWebsites });
  renderWebsites(websiteSearchInput.value);
  showToast(`Removed ${domain}`);
}

/**
 * Clear all saved websites
 */
async function clearAllWebsites() {
  if (Object.keys(allWebsites).length === 0) return;

  if (confirm('Are you sure you want to reset all saved website typography settings?')) {
    allWebsites = {};
    await chrome.storage.sync.set({ websites: {} });
    renderWebsites();
    showToast('All saved websites cleared');
  }
}

/**
 * Global Fallback Settings Handlers
 */
async function setupGlobalSettings() {
  const data = await chrome.storage.sync.get(['globalSettings']);
  const global = data.globalSettings || {};

  globalEnableToggle.checked = Boolean(global.applyGlobally);
  globalFontSelect.value = global.fontFamily || 'Inter';
  globalFontWeight.value = global.fontWeight || '400';
  globalFontSize.value = global.fontSize || 100;
  globalFontSizeDisplay.textContent = `${globalFontSize.value}%`;
  globalLineHeight.value = global.lineHeight || '1.6';
  globalLineHeightDisplay.textContent = `${globalLineHeight.value}x`;

  globalFontSize.addEventListener('input', () => {
    globalFontSizeDisplay.textContent = `${globalFontSize.value}%`;
  });

  globalLineHeight.addEventListener('input', () => {
    globalLineHeightDisplay.textContent = `${globalLineHeight.value}x`;
  });

  saveGlobalBtn.addEventListener('click', async () => {
    const updatedGlobal = {
      applyGlobally: globalEnableToggle.checked,
      enabled: globalEnableToggle.checked,
      fontFamily: globalFontSelect.value,
      fontWeight: globalFontWeight.value,
      fontSize: parseInt(globalFontSize.value, 10),
      lineHeight: globalLineHeight.value
    };

    await chrome.storage.sync.set({ globalSettings: updatedGlobal });
    showToast('Global typography profile saved');
  });
}

/**
 * JSON Backup Export
 */
async function exportBackup() {
  const allData = await chrome.storage.sync.get(null);
  const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(allData, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', dataStr);
  downloadAnchor.setAttribute('download', `aj-font-backup-${new Date().toISOString().slice(0, 10)}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
  showToast('Configuration exported successfully');
}

/**
 * JSON Backup Import
 */
function setupImport() {
  importJsonInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const importedData = JSON.parse(event.target.result);
        if (typeof importedData !== 'object' || importedData === null) {
          throw new Error('Invalid JSON format');
        }

        await chrome.storage.sync.set(importedData);
        if (importedData.websites) {
          allWebsites = importedData.websites;
          renderWebsites();
        }
        showToast('Settings successfully restored from backup');
      } catch (err) {
        alert('Failed to import backup: invalid file structure.');
      }
    };
    reader.readAsText(file);
    // Reset file input so re-selecting same file triggers change
    importJsonInput.value = '';
  });
}

/**
 * Helper to prevent XSS in table output
 */
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Initializer
 */
async function init() {
  setupTabs();
  await setupTheme();
  await setupGlobalSettings();
  setupImport();

  // Load saved websites
  const res = await chrome.storage.sync.get(['websites']);
  allWebsites = res.websites || {};
  renderWebsites();

  // Search filter
  websiteSearchInput.addEventListener('input', (e) => {
    renderWebsites(e.target.value);
  });

  clearAllBtn.addEventListener('click', clearAllWebsites);
  exportJsonBtn.addEventListener('click', exportBackup);
}

document.addEventListener('DOMContentLoaded', init);
