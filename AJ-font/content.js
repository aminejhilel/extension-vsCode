/**
 * AJ-font — Content Script
 * Applies customized typography safely to web pages without breaking icons or layout.
 */

(function () {
  'use strict';

  const STYLE_ID = 'aj-font-custom-style';
  const LINK_ID = 'aj-font-google-fonts-link';
  const PRECONNECT_ID_1 = 'aj-font-preconnect-1';
  const PRECONNECT_ID_2 = 'aj-font-preconnect-2';

  let currentSettings = null;
  let observer = null;

  // Google fonts map to format proper family queries
  const GOOGLE_FONT_MAP = {
    'Inter': 'Inter:wght@300;400;500;600;700;800',
    'Roboto': 'Roboto:wght@300;400;500;700',
    'Poppins': 'Poppins:wght@300;400;500;600;700',
    'Merriweather': 'Merriweather:wght@300;400;700',
    'Playfair Display': 'Playfair+Display:wght@400;600;700',
    'JetBrains Mono': 'JetBrains+Mono:wght@300;400;500;700',
    'Fira Code': 'Fira+Code:wght@300;400;500;700',
    'Cairo': 'Cairo:wght@300;400;600;700;800',
    'Amiri': 'Amiri:wght@400;700',
    'Tajawal': 'Tajawal:wght@300;400;500;700',
    'Literata': 'Literata:wght@400;500;600;700',
    'Montserrat': 'Montserrat:wght@300;400;500;600;700',
    'Open Sans': 'Open+Sans:wght@300;400;600;700',
    'Lora': 'Lora:wght@400;500;600;700'
  };

  /**
   * Retrieves domain name from current URL
   */
  function getCurrentDomain() {
    return window.location.hostname || 'localhost';
  }

  /**
   * Builds the CSS rules string based on typography settings
   */
  function buildCSS(settings) {
    if (!settings || !settings.enabled) return '';

    const fontFamily = settings.fontFamily ? `"${settings.fontFamily}", sans-serif` : 'inherit';
    const isMonospace = settings.fontFamily && (
      settings.fontFamily.toLowerCase().includes('mono') ||
      settings.fontFamily.toLowerCase().includes('code') ||
      settings.fontCategory === 'developer'
    );

    const fontSizeFactor = settings.fontSize ? (settings.fontSize / 100) : 1;
    const fontWeight = settings.fontWeight && settings.fontWeight !== 'default' ? settings.fontWeight : '';
    const lineHeight = settings.lineHeight ? settings.lineHeight : '';
    const letterSpacing = settings.letterSpacing !== undefined && settings.letterSpacing !== '' ? `${settings.letterSpacing}px` : '';

    // Element selector targeting text elements while strictly excluding icon sets and graphical glyphs
    const textSelectors = [
      'body',
      'p',
      'h1',
      'h2',
      'h3',
      'h4',
      'h5',
      'h6',
      'li',
      'a',
      'button',
      'input:not([type="checkbox"]):not([type="radio"]):not([type="image"])',
      'textarea',
      'select',
      'label',
      'blockquote',
      'th',
      'td',
      'dt',
      'dd',
      'figcaption',
      'caption',
      'cite',
      'summary',
      'dialog'
    ];

    const exclusions = ':not(i):not(svg):not(svg *):not([class*="icon"]):not([class*="Icon"]):not([class*="material-"]):not([class*="fa-"]):not([class*="fa"]):not([class*="lucide"]):not([class*="feather"]):not([class*="tabler"]):not([class*="glyph"]):not([class*="octicon"])';
    const scopedSelector = textSelectors.map(sel => `${sel}${exclusions}`).join(',\n');

    let css = `
/* AJ-font Dynamic Website Typography */
:root {
  --aj-font-family: ${fontFamily};
  ${fontWeight ? `--aj-font-weight: ${fontWeight};` : ''}
  ${lineHeight ? `--aj-line-height: ${lineHeight};` : ''}
  ${letterSpacing ? `--aj-letter-spacing: ${letterSpacing};` : ''}
}

${scopedSelector} {
  font-family: var(--aj-font-family) !important;
  ${fontWeight ? 'font-weight: var(--aj-font-weight) !important;' : ''}
  ${lineHeight ? 'line-height: var(--aj-line-height) !important;' : ''}
  ${letterSpacing ? 'letter-spacing: var(--aj-letter-spacing) !important;' : ''}
}
`;

    // Handle code blocks: if user selected a developer font, apply it to pre/code too; otherwise preserve them
    if (isMonospace) {
      css += `
pre, code, kbd, samp {
  font-family: var(--aj-font-family) !important;
  ${fontWeight ? 'font-weight: var(--aj-font-weight) !important;' : ''}
}
`;
    }

    // Font size scaling: if different from 100%, apply proportional scaling
    if (fontSizeFactor !== 1) {
      css += `
/* Proportional font-size adjustment */
html {
  font-size: ${fontSizeFactor * 100}% !important;
}
`;
    }

    return css;
  }

  /**
   * Injects or updates Google Fonts link tag in <head>
   */
  function injectGoogleFont(fontName) {
    if (!fontName) return;

    const head = document.head || document.documentElement;
    if (!head) return;

    // Ensure preconnect links exist for optimal loading
    if (!document.getElementById(PRECONNECT_ID_1)) {
      const pc1 = document.createElement('link');
      pc1.id = PRECONNECT_ID_1;
      pc1.rel = 'preconnect';
      pc1.href = 'https://fonts.googleapis.com';
      head.appendChild(pc1);
    }
    if (!document.getElementById(PRECONNECT_ID_2)) {
      const pc2 = document.createElement('link');
      pc2.id = PRECONNECT_ID_2;
      pc2.rel = 'preconnect';
      pc2.href = 'https://fonts.gstatic.com';
      pc2.crossOrigin = 'anonymous';
      head.appendChild(pc2);
    }

    let queryParam = GOOGLE_FONT_MAP[fontName];
    if (!queryParam) {
      // Custom font support: format font name for Google Fonts API
      const formatted = fontName.trim().replace(/\s+/g, '+');
      queryParam = `${formatted}:wght@300;400;500;600;700`;
    }

    const fontHref = `https://fonts.googleapis.com/css2?family=${queryParam}&display=swap`;

    let link = document.getElementById(LINK_ID);
    if (!link) {
      link = document.createElement('link');
      link.id = LINK_ID;
      link.rel = 'stylesheet';
      head.appendChild(link);
    }
    if (link.href !== fontHref) {
      link.href = fontHref;
    }
  }

  /**
   * Applies the typography rules to the current page
   */
  function applyTypography(settings) {
    if (!settings || !settings.enabled) {
      resetTypography();
      return;
    }

    currentSettings = settings;

    // Handle Google Web Font injection if font is specified
    if (settings.fontFamily && settings.fontFamily !== 'system-ui' && settings.fontFamily !== 'Georgia' && settings.fontFamily !== 'monospace') {
      injectGoogleFont(settings.fontFamily);
    }

    const css = buildCSS(settings);
    const target = document.head || document.documentElement;
    if (!target) return;

    let styleEl = document.getElementById(STYLE_ID);
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = STYLE_ID;
      target.appendChild(styleEl);
    }
    styleEl.textContent = css;

    // Set up MutationObserver to defend against SPA route changes removing our style element
    setupObserver();
  }

  /**
   * Resets typography back to page default
   */
  function resetTypography() {
    currentSettings = null;
    const styleEl = document.getElementById(STYLE_ID);
    if (styleEl && styleEl.parentNode) {
      styleEl.parentNode.removeChild(styleEl);
    }
    const linkEl = document.getElementById(LINK_ID);
    if (linkEl && linkEl.parentNode) {
      linkEl.parentNode.removeChild(linkEl);
    }
    if (observer) {
      observer.disconnect();
      observer = null;
    }
  }

  /**
   * Observes head mutations to maintain typography integrity during SPA navigation
   */
  function setupObserver() {
    if (observer) return;
    const target = document.head || document.documentElement;
    if (!target) return;

    observer = new MutationObserver(() => {
      if (currentSettings && currentSettings.enabled) {
        const styleEl = document.getElementById(STYLE_ID);
        if (!styleEl) {
          applyTypography(currentSettings);
        }
      }
    });

    observer.observe(target, { childList: true });
  }

  /**
   * Load saved settings for this site from chrome.storage
   */
  function loadSettingsForSite() {
    const domain = getCurrentDomain();
    if (!chrome.storage || !chrome.storage.sync) return;

    chrome.storage.sync.get(['websites', 'globalSettings'], (res) => {
      const websites = res.websites || {};
      const global = res.globalSettings || null;

      // Prefer per-site settings, fallback to global if enabled
      let siteConfig = websites[domain];
      if (siteConfig) {
        applyTypography(siteConfig);
      } else if (global && global.applyGlobally && global.enabled) {
        applyTypography(global);
      }
    });
  }

  // Listen for messages from popup or background service worker
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    switch (message.type) {
      case 'PING':
        sendResponse({ status: 'pong', domain: getCurrentDomain() });
        break;

      case 'GET_CURRENT_SETTINGS':
        sendResponse({
          domain: getCurrentDomain(),
          settings: currentSettings,
          applied: Boolean(document.getElementById(STYLE_ID))
        });
        break;

      case 'APPLY_TYPOGRAPHY':
        applyTypography(message.settings);
        sendResponse({ success: true, domain: getCurrentDomain() });
        break;

      case 'RESET_TYPOGRAPHY':
        resetTypography();
        sendResponse({ success: true, domain: getCurrentDomain() });
        break;

      default:
        sendResponse({ success: false, reason: 'unknown message type' });
    }
    return true; // Keeps sendResponse channel open for async
  });

  // Execute on initial script injection
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadSettingsForSite);
  } else {
    loadSettingsForSite();
  }
})();
