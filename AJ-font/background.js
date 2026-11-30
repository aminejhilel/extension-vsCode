/**
 * AJ-font — Background Service Worker
 * Manages defaults, context menus, badge status, and tab lifecycle events.
 */

// Default Presets definition
export const DEFAULT_PRESETS = {
  modern: {
    name: 'Modern',
    fontFamily: 'Inter',
    fontSize: 100,
    fontWeight: '400',
    lineHeight: '1.6',
    letterSpacing: '0',
    description: 'Ultra-clean sans-serif typography for sleek modern web apps.'
  },
  minimal: {
    name: 'Minimal',
    fontFamily: 'system-ui',
    fontSize: 100,
    fontWeight: '400',
    lineHeight: '1.5',
    letterSpacing: '-0.2',
    description: 'Native system typography with optimized legibility.'
  },
  developer: {
    name: 'Developer',
    fontFamily: 'JetBrains Mono',
    fontSize: 100,
    fontWeight: '400',
    lineHeight: '1.7',
    letterSpacing: '0',
    description: 'High-contrast monospaced font tailored for reading technical docs and code.'
  },
  elegant: {
    name: 'Elegant',
    fontFamily: 'Playfair Display',
    fontSize: 105,
    fontWeight: '400',
    lineHeight: '1.7',
    letterSpacing: '0.3',
    description: 'Editorial serif style for magazines, essays, and portfolios.'
  },
  reading: {
    name: 'Reading',
    fontFamily: 'Literata',
    fontSize: 110,
    fontWeight: '400',
    lineHeight: '1.8',
    letterSpacing: '0.2',
    description: 'Designed specifically for deep, comfortable, eye-friendly longform reading.'
  },
  arabic: {
    name: 'Arabic Typography',
    fontFamily: 'Cairo',
    fontSize: 105,
    fontWeight: '500',
    lineHeight: '1.8',
    letterSpacing: '0',
    description: 'Harmonious, contemporary Arabic typography with balanced proportions.'
  }
};

/**
 * Initialize extension defaults upon installation
 */
chrome.runtime.onInstalled.addListener(async (details) => {
  const data = await chrome.storage.sync.get(['presets', 'websites', 'theme', 'globalSettings']);

  const updates = {};
  if (!data.presets) {
    updates.presets = DEFAULT_PRESETS;
  }
  if (!data.websites) {
    updates.websites = {};
  }
  if (!data.theme) {
    updates.theme = 'system';
  }
  if (!data.globalSettings) {
    updates.globalSettings = {
      applyGlobally: false,
      enabled: false,
      ...DEFAULT_PRESETS.modern
    };
  }

  if (Object.keys(updates).length > 0) {
    await chrome.storage.sync.set(updates);
  }

  // Create context menus for quick actions
  setupContextMenus();
});

/**
 * Configure Context Menus
 */
function setupContextMenus() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'aj-font-root',
      title: 'AJ-font Typography',
      contexts: ['page', 'selection']
    });

    chrome.contextMenus.create({
      id: 'aj-font-toggle',
      parentId: 'aj-font-root',
      title: 'Toggle Typography for this site',
      contexts: ['page']
    });

    chrome.contextMenus.create({
      id: 'aj-font-reset',
      parentId: 'aj-font-root',
      title: 'Reset to original typography',
      contexts: ['page']
    });

    chrome.contextMenus.create({
      id: 'aj-font-options',
      parentId: 'aj-font-root',
      title: 'Open Settings & Saved Sites',
      contexts: ['page']
    });
  });
}

/**
 * Updates the action badge according to whether AJ-font is active on the current tab
 */
async function updateBadgeForTab(tabId, url) {
  if (!url || !url.startsWith('http')) {
    chrome.action.setBadgeText({ tabId, text: '' });
    return;
  }

  try {
    const domain = new URL(url).hostname;
    const res = await chrome.storage.sync.get(['websites', 'globalSettings']);
    const websites = res.websites || {};
    const globalSettings = res.globalSettings || {};

    const siteConfig = websites[domain];
    const isActive = (siteConfig && siteConfig.enabled) || (globalSettings.applyGlobally && globalSettings.enabled);

    if (isActive) {
      chrome.action.setBadgeText({ tabId, text: 'ON' });
      chrome.action.setBadgeBackgroundColor({ tabId, color: '#6366f1' });
    } else {
      chrome.action.setBadgeText({ tabId, text: '' });
    }
  } catch (err) {
    chrome.action.setBadgeText({ tabId, text: '' });
  }
}

// Update badge when tab is updated
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    updateBadgeForTab(tabId, tab.url);
  }
});

// Update badge when tab is switched
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  try {
    const tab = await chrome.tabs.get(activeInfo.tabId);
    if (tab && tab.url) {
      updateBadgeForTab(activeInfo.tabId, tab.url);
    }
  } catch (err) {
    // Tab may have closed
  }
});

// Handle Context Menu clicks
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (!tab || !tab.url || !tab.url.startsWith('http')) return;

  const domain = new URL(tab.url).hostname;

  if (info.menuItemId === 'aj-font-toggle') {
    const data = await chrome.storage.sync.get(['websites', 'presets']);
    const websites = data.websites || {};
    const presets = data.presets || DEFAULT_PRESETS;

    let current = websites[domain];
    if (!current) {
      current = {
        enabled: true,
        domain: domain,
        preset: 'modern',
        ...presets.modern
      };
    } else {
      current.enabled = !current.enabled;
    }

    websites[domain] = current;
    await chrome.storage.sync.set({ websites });

    // Send message to active tab
    try {
      if (current.enabled) {
        await chrome.tabs.sendMessage(tab.id, {
          type: 'APPLY_TYPOGRAPHY',
          settings: current
        });
      } else {
        await chrome.tabs.sendMessage(tab.id, {
          type: 'RESET_TYPOGRAPHY'
        });
      }
      updateBadgeForTab(tab.id, tab.url);
    } catch (e) {
      // Content script may not be loaded yet
    }
  } else if (info.menuItemId === 'aj-font-reset') {
    const data = await chrome.storage.sync.get(['websites']);
    const websites = data.websites || {};
    delete websites[domain];
    await chrome.storage.sync.set({ websites });

    try {
      await chrome.tabs.sendMessage(tab.id, {
        type: 'RESET_TYPOGRAPHY'
      });
      updateBadgeForTab(tab.id, tab.url);
    } catch (e) {}
  } else if (info.menuItemId === 'aj-font-options') {
    chrome.runtime.openOptionsPage();
  }
});
