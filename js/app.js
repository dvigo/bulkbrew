// BulkBrew Main Application Logic with i18n (English & Spanish)

import { CATEGORIES, APPS } from './data/apps.js';
import { PRESETS } from './data/presets.js';
import { APP_ICONS } from './data/icons.js';
import { TRANSLATIONS } from './i18n/translations.js';
import { generateOneLiner, generateUninstallOneLiner, generateUninstallScript, generateBrewfile, generateInstallScript } from './utils/generator.js';

class BulkBrewApp {
  constructor() {
    // Detect active page language ('en' or 'es')
    const htmlLang = document.documentElement.lang;
    this.lang = (htmlLang === 'es' || window.location.pathname.startsWith('/es')) ? 'es' : 'en';

    this.selectedAppIds = new Set();
    this.installedCaskIds = new Set();
    this.customApps = new Map();
    this.searchQuery = '';
    this.activePresetIds = new Set();
    this.activeCategoryId = 'all';
    this.typeFilter = 'all'; // 'all' | 'cask' | 'formula' | 'selected'
    this.lastVisibleApps = [];
    this.activeTab = 'oneliner';
    this.currentMode = 'install'; // 'install' | 'uninstall'
    this.optZap = false;
    this.brewApiResults = [];
    this.searchDebounceTimer = null;

    this.scriptOptions = {
      autoBrew: true,
      noQuarantine: true,
      cleanup: true,
      upgrade: false
    };

    // Cache DOM Elements
    this.catalogEl = document.getElementById('catalog');
    this.presetsContainerEl = document.getElementById('presets-container');
    this.searchInputEl = document.getElementById('search-input');
    this.clearSearchEl = document.getElementById('clear-search');
    this.floatingBarEl = document.getElementById('floating-bar');
    this.selectedCountEl = document.getElementById('selected-count');
    this.summaryTitleEl = document.getElementById('summary-title');
    this.summarySubtitleEl = document.getElementById('summary-subtitle');
    this.modalOverlayEl = document.getElementById('modal-overlay');
    this.toastContainerEl = document.getElementById('toast-container');
    this.shareBtnEl = document.getElementById('share-btn');

    this.init();
  }

  init() {
    this.initTheme();
    this.loadStateFromURL();
    this.renderPresets();
    this.renderCatalog();
    this.bindEvents();
    this.updateUIState();
    this.initNativeIntegration();

    // Upgrade clean routes (/dotfiles, /es/dotfiles) on HTTP/HTTPS while keeping *.html on file://
    if (window.location.protocol !== 'file:') {
      document.querySelectorAll('[data-clean-href]').forEach(link => {
        link.setAttribute('href', link.dataset.cleanHref);
      });
    }
  }

  getNativeBridge() {
    return window.bulkbrewNative || null;
  }

  initNativeIntegration() {
    const nativeBridge = this.getNativeBridge();
    if (nativeBridge && nativeBridge.isNative) {
      document.body.classList.add('is-desktop-app');
      
      const installAppBtn = document.getElementById('install-app-btn');
      if (installAppBtn) {
        installAppBtn.style.display = 'none';
      }

      const directInstallBtn = document.getElementById('direct-install-btn');
      if (directInstallBtn) {
        directInstallBtn.classList.remove('hidden');
      }

      // Automatically fetch installed casks in Desktop app mode
      if (typeof nativeBridge.getInstalledCasks === 'function') {
        nativeBridge.getInstalledCasks().then(installedList => {
          if (Array.isArray(installedList) && installedList.length > 0) {
            this.parseInstalledInput(installedList.join('\n'), false);
          }
        }).catch(err => {
          console.warn('Could not auto-fetch installed casks:', err);
        });
      }

      nativeBridge.onBrewOutput((data) => {
        const terminalOutput = document.getElementById('terminal-output-content');
        if (!terminalOutput) return;

        if (data.type === 'stdout' || data.type === 'stderr') {
          terminalOutput.textContent += data.text;
        } else if (data.type === 'exit') {
          terminalOutput.textContent += `\n[Process completed with exit code ${data.code}]\n`;
        } else if (data.type === 'error') {
          terminalOutput.textContent += `\n[Error: ${data.text}]\n`;
        }

        const panel = document.getElementById('terminal-execution-panel');
        if (panel) panel.scrollTop = panel.scrollHeight;
      });
    }
  }

  executeNativeInstall() {
    const nativeBridge = this.getNativeBridge();
    if (!nativeBridge) return;

    const panel = document.getElementById('terminal-execution-panel');
    const content = document.getElementById('terminal-output-content');
    if (panel) panel.classList.remove('hidden');

    const selectedApps = this.getAllApps().filter(app => this.selectedAppIds.has(app.id));

    if (this.currentMode === 'uninstall') {
      if (content) content.textContent = '🗑️ Launching Homebrew uninstallation directly on your Mac...\n\n';
      const cmd = generateUninstallOneLiner(selectedApps, this.optZap, this.lang);
      nativeBridge.executeBrew(cmd);
    } else {
      if (content) content.textContent = '🚀 Launching Homebrew installation directly on your Mac...\n\n';
      const cmd = generateInstallScript(selectedApps, this.scriptOptions, this.lang);
      nativeBridge.executeBrew(cmd);
    }
  }

  initTheme() {
    const savedTheme = localStorage.getItem('bulkbrew-theme') || (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
    this.setTheme(savedTheme);

    const themeToggleBtn = document.getElementById('theme-toggle-btn');
    if (themeToggleBtn) {
      themeToggleBtn.addEventListener('click', () => {
        const isLight = document.body.classList.contains('light');
        this.setTheme(isLight ? 'dark' : 'light');
      });
    }
  }

  setTheme(theme) {
    if (theme === 'light') {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
      document.body.classList.add('light');
      localStorage.setItem('bulkbrew-theme', 'light');
    } else {
      document.documentElement.classList.remove('light');
      document.documentElement.classList.add('dark');
      document.body.classList.remove('light');
      localStorage.setItem('bulkbrew-theme', 'dark');
    }
    this.updateThemeButtonIcon();
  }

  updateThemeButtonIcon() {
    const themeBtn = document.getElementById('theme-toggle-btn');
    if (!themeBtn) return;
    const isLight = document.body.classList.contains('light');
    themeBtn.innerHTML = isLight
      ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg> <span>Dark</span>`
      : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg> <span>Light</span>`;
  }

  /**
   * Helper translation function
   */
  t(key, params = {}) {
    const dict = TRANSLATIONS[this.lang] || TRANSLATIONS.en;
    let str = dict[key] || TRANSLATIONS.en[key] || key;
    
    Object.keys(params).forEach(pKey => {
      str = str.replace(new RegExp(`\\{${pKey}\\}`, 'g'), params[pKey]);
    });
    return str;
  }

  /**
   * Returns merged array of curated APPS and user custom added apps
   */
  getAllApps() {
    return [...APPS, ...Array.from(this.customApps.values())];
  }

  /**
   * Add custom Homebrew formula or cask package
   */
  addCustomPackage(brewName, type = 'formula', description = null) {
    const cleanName = brewName.trim().toLowerCase();
    if (!cleanName) return;

    const id = `custom-${cleanName.replace(/[^a-z0-9-]/g, '')}`;
    const descText = description || (this.lang === 'es' ? 'Paquete de Homebrew personalizado' : 'Custom Homebrew package');

    const customApp = {
      id,
      name: cleanName,
      type,
      brew: cleanName,
      category: 'custom',
      description: { en: descText, es: descText },
      color: type === 'cask' ? '#38bdf8' : '#10b981',
      symbol: type === 'cask' ? '🖥️' : '⚙️'
    };

    this.customApps.set(id, customApp);
    this.selectedAppIds.add(id);
    this.showToast(this.lang === 'es' ? `Paquete "${cleanName}" añadido` : `Package "${cleanName}" added`);
    this.updateUIState();
    this.renderCatalog();
  }

  /**
   * Load initial app selections from URL query string
   */
  loadStateFromURL() {
    const params = new URLSearchParams(window.location.search);
    const appsParam = params.get('apps');
    if (appsParam) {
      const ids = appsParam.split(',').map(id => id.trim());
      ids.forEach(id => {
        if (APPS.some(app => app.id === id)) {
          this.selectedAppIds.add(id);
        } else if (id.startsWith('cask:') || id.startsWith('brew:')) {
          const parts = id.split(':');
          const type = parts[0] === 'cask' ? 'cask' : 'formula';
          const name = parts[1];
          this.addCustomPackage(name, type, 'Added via share link');
        }
      });
    }
  }

  /**
   * Sync current selection state to URL query string
   */
  syncStateToURL() {
    const url = new URL(window.location.href);
    if (this.selectedAppIds.size > 0) {
      const serialized = Array.from(this.selectedAppIds).map(id => {
        if (id.startsWith('custom-')) {
          const app = this.customApps.get(id);
          return app ? `${app.type}:${app.brew}` : id;
        }
        return id;
      });
      url.searchParams.set('apps', serialized.join(','));
    } else {
      url.searchParams.delete('apps');
    }
    window.history.replaceState({}, '', url.toString());

    // Persist selected apps so /dotfiles can use the current BulkBrew selection
    try {
      const selectedApps = this.getAllApps()
        .filter(app => this.selectedAppIds.has(app.id))
        .map(({ id, name, brew, type }) => ({ id, name, brew, type }));
      localStorage.setItem('bulkbrew-selected-apps', JSON.stringify(selectedApps));
    } catch { /* ignore storage quota errors */ }
  }

  /**
   * Render Preset Pill Buttons (Multiple Active Presets Supported)
   */
  renderPresets() {
    this.presetsContainerEl.innerHTML = PRESETS.map(preset => {
      const pName = typeof preset.name === 'object' ? (preset.name[this.lang] || preset.name.en) : preset.name;
      const pDesc = typeof preset.description === 'object' ? (preset.description[this.lang] || preset.description.en) : preset.description;
      const isActive = preset.appIds.length > 0 && preset.appIds.every(id => this.selectedAppIds.has(id));
      if (!isActive) {
        this.activePresetIds.delete(preset.id);
      }

      return `
        <button class="preset-pill ${isActive ? 'active' : ''}" data-preset-id="${preset.id}" title="${pDesc}">
          <span>${pName}</span>
          <span class="preset-count">${preset.appIds.length}</span>
        </button>
      `;
    }).join('');
  }

  /**
   * Search Homebrew official API
   */
  async searchHomebrewAPI(query) {
    const cleanQuery = query.toLowerCase().trim();
    if (!cleanQuery || cleanQuery.length < 2) {
      this.brewApiResults = [];
      this.renderCatalog();
      return;
    }

    try {
      const caskRes = await fetch(`https://formulae.brew.sh/api/cask/${cleanQuery}.json`).catch(() => null);
      const formulaRes = await fetch(`https://formulae.brew.sh/api/formula/${cleanQuery}.json`).catch(() => null);

      const results = [];
      if (caskRes && caskRes.ok) {
        const data = await caskRes.json();
        results.push({
          brew: data.token,
          name: (data.name && data.name[0]) || data.token,
          type: 'cask',
          desc: data.desc || (this.lang === 'es' ? 'Cask oficial de Homebrew' : 'Official Homebrew Cask')
        });
      }
      if (formulaRes && formulaRes.ok) {
        const data = await formulaRes.json();
        results.push({
          brew: data.name,
          name: data.name,
          type: 'formula',
          desc: data.desc || (this.lang === 'es' ? 'Formula oficial de Homebrew' : 'Official Homebrew Formula')
        });
      }

      this.brewApiResults = results;
    } catch (e) {
      this.brewApiResults = [];
    }

    this.renderCatalog();
  }

  /**
   * Render Left Category Sidebar Navigation with Live Selection Counts
   */
  renderCategorySidebar(modeApps, categoriesToRender) {
    const navEl = document.getElementById('category-sidebar-nav');
    if (!navEl) return;

    const totalCount = modeApps.length;
    const totalSelected = modeApps.filter(app => this.selectedAppIds.has(app.id)).length;
    const allLabel = this.lang === 'es' ? 'Todas las Apps' : 'All Apps';

    let html = `
      <button class="sidebar-cat-btn ${this.activeCategoryId === 'all' ? 'active' : ''}" data-sidebar-cat="all">
        <span class="sidebar-cat-left">
          <span class="sidebar-cat-icon">✨</span>
          <span class="sidebar-cat-name">${allLabel}</span>
        </span>
        <span class="sidebar-cat-badges">
          ${totalSelected > 0 ? `<span class="sidebar-cat-selected">${totalSelected}</span>` : ''}
          <span class="sidebar-cat-total">${totalCount}</span>
        </span>
      </button>
    `;

    categoriesToRender.forEach(cat => {
      const catApps = modeApps.filter(app => app.category === cat.id);
      if (catApps.length === 0) return;
      const selCount = catApps.filter(app => this.selectedAppIds.has(app.id)).length;
      html += `
        <button class="sidebar-cat-btn ${this.activeCategoryId === cat.id ? 'active' : ''}" data-sidebar-cat="${cat.id}">
          <span class="sidebar-cat-left">
            <span class="sidebar-cat-icon">${cat.icon}</span>
            <span class="sidebar-cat-name">${cat.localizedName}</span>
          </span>
          <span class="sidebar-cat-badges">
            ${selCount > 0 ? `<span class="sidebar-cat-selected">${selCount}</span>` : ''}
            <span class="sidebar-cat-total">${catApps.length}</span>
          </span>
        </button>
      `;
    });

    navEl.innerHTML = html;
  }

  /**
   * Render Main Catalog grouped by categories + Left Sidebar & Toolbar Filtering
   */
  renderCatalog() {
    const query = this.searchQuery.toLowerCase().trim();
    let allApps = this.getAllApps();

    const categoriesToRender = CATEGORIES.map(cat => ({
      ...cat,
      localizedName: typeof cat.name === 'object' ? (cat.name[this.lang] || cat.name.en) : cat.name
    }));

    categoriesToRender.push({
      id: 'installed',
      localizedName: this.lang === 'es' ? 'Otras Instaladas' : 'Other Installed',
      icon: '📦'
    });

    if (this.customApps.size > 0) {
      const customCatName = this.t('categories.custom');
      categoriesToRender.unshift({ id: 'custom', localizedName: customCatName, icon: '⭐' });
    }

    if (this.currentMode === 'uninstall') {
      allApps = allApps.filter(app => this.installedCaskIds.has(app.id));
      this.renderCategorySidebar(allApps, categoriesToRender);
      if (allApps.length === 0) {
        this.lastVisibleApps = [];
        this.updateToolbarMeta(this.lang === 'es' ? 'Modo Desinstalación' : 'Uninstall Mode', 0, false);
        this.catalogEl.innerHTML = `
          <div class="empty-installed-state">
            <div class="empty-state-icon">📥</div>
            <h3>${this.lang === 'es' ? 'No se han detectado aplicaciones instaladas' : 'No installed apps detected'}</h3>
            <p>${this.lang === 'es' ? 'Haz clic en el botón "Importar Apps" arriba para pegar tus aplicaciones de tu Mac o abre la app de escritorio.' : 'Click "Import Apps" above to paste your installed Mac apps or launch the desktop application.'}</p>
            <button id="empty-import-trigger-btn" class="btn btn-primary">
              <span>${this.t('importAppsBtn')}</span>
            </button>
          </div>
        `;

        const triggerBtn = document.getElementById('empty-import-trigger-btn');
        if (triggerBtn) {
          triggerBtn.addEventListener('click', () => {
            const modal = document.getElementById('import-modal-overlay');
            if (modal) {
              modal.classList.remove('hidden');
              document.body.style.overflow = 'hidden';
            }
          });
        }
        return;
      }
    } else {
      this.renderCategorySidebar(allApps, categoriesToRender);
    }

    // Filter apps by search, active category (unless actively searching), and type filter
    const filteredApps = allApps.filter(app => {
      if (query) {
        const desc = typeof app.description === 'object' ? (app.description[this.lang] || app.description.en) : app.description;
        const matchesSearch =
          app.name.toLowerCase().includes(query) ||
          app.brew.toLowerCase().includes(query) ||
          desc.toLowerCase().includes(query);
        if (!matchesSearch) return false;
      } else if (this.activeCategoryId !== 'all' && app.category !== this.activeCategoryId) {
        return false;
      }

      if (this.typeFilter === 'cask' && app.type !== 'cask') return false;
      if (this.typeFilter === 'formula' && app.type !== 'formula') return false;
      if (this.typeFilter === 'selected' && !this.selectedAppIds.has(app.id)) return false;

      return true;
    });

    this.lastVisibleApps = filteredApps;

    // Update Toolbar Header
    const activeCatObj = categoriesToRender.find(c => c.id === this.activeCategoryId);
    const toolbarTitle = query
      ? (this.lang === 'es' ? `Resultados para "${this.searchQuery.trim()}"` : `Results for "${this.searchQuery.trim()}"`)
      : (activeCatObj ? activeCatObj.localizedName : (this.lang === 'es' ? 'Todas las Apps' : 'All Apps'));
    const allVisibleSelected = filteredApps.length > 0 && filteredApps.every(app => this.selectedAppIds.has(app.id));
    this.updateToolbarMeta(toolbarTitle, filteredApps.length, allVisibleSelected);

    // Build Universal Homebrew Search / Custom Add card HTML
    const universalCardHtml = `
      <section class="category-group universal-search-section">
        <div class="universal-search-card">
          <div class="universal-card-header">
            <span class="universal-icon">🌐</span>
            <div>
              <h3>${this.t('universalTitle')}</h3>
              <p>${this.t('universalSubtitle')}</p>
            </div>
          </div>

          ${this.brewApiResults.length > 0 ? `
            <div class="brew-api-results">
              <span class="api-results-label">${this.t('apiResultLabel')}</span>
              <div class="apps-grid">
                ${this.brewApiResults.map(res => `
                  <div class="app-card api-result-card" data-api-brew="${res.brew}" data-api-type="${res.type}" data-api-desc="${res.desc}">
                    <div class="app-icon-wrapper">
                      <div class="app-icon-fallback" style="background: rgba(59, 130, 246, 0.15); color: #60a5fa;">
                        ${res.type === 'cask' ? '🖥️' : '⚙️'}
                      </div>
                    </div>
                    <div class="app-info">
                      <div class="app-name-row">
                        <h3 class="app-name">${res.brew}</h3>
                        <span class="app-type-badge ${res.type === 'cask' ? 'type-cask' : 'type-formula'}">${res.type === 'cask' ? 'App' : 'CLI'}</span>
                      </div>
                      <p class="app-desc">${res.desc}</p>
                    </div>
                    <button class="btn btn-primary btn-sm add-api-pkg-btn">
                      ${this.t('addBtn')}
                    </button>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}

          <div class="custom-add-box">
            <div class="custom-input-group">
              <input type="text" id="custom-pkg-input" value="${query}" placeholder="${this.t('calloutPlaceholder')}">
              <button id="add-as-formula-btn" class="btn btn-secondary">
                <span>${this.t('addFormulaBtn')}</span>
              </button>
              <button id="add-as-cask-btn" class="btn btn-outline">
                <span>${this.t('addCaskBtn')}</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    `;

    // CASE 1: Searching and NO matches found in curated list -> Show Universal Search FIRST at top!
    if (query && filteredApps.length === 0) {
      this.catalogEl.innerHTML = universalCardHtml;
      return;
    }

    // Empty filter state (e.g., "Selected" filter when nothing is selected)
    if (!query && filteredApps.length === 0) {
      this.catalogEl.innerHTML = `
        <div class="empty-installed-state">
          <div class="empty-state-icon">🔍</div>
          <h3>${this.lang === 'es' ? 'No hay apps en esta vista' : 'No apps in this filter'}</h3>
          <p>${this.lang === 'es' ? 'Cambia el filtro superior o selecciona otra categoría a la izquierda.' : 'Switch the filter above or choose another category on the left.'}</p>
        </div>
      `;
      return;
    }

    // CASE 2: Single category view -> crisp flat grid (no redundant category header!)
    let catalogHtml = '';
    if (!query && this.activeCategoryId !== 'all') {
      catalogHtml = `
        <section class="category-group" id="cat-${this.activeCategoryId}">
          <div class="apps-grid">
            ${filteredApps.map(app => this.renderAppCard(app)).join('')}
          </div>
        </section>
      `;
    } else {
      // Grouped "All Apps" or search matches view
      catalogHtml = categoriesToRender.map(category => {
        const categoryApps = filteredApps.filter(app => app.category === category.id);
        if (categoryApps.length === 0) return '';

        const allCategorySelected = categoryApps.every(app => this.selectedAppIds.has(app.id));

        return `
          <section class="category-group" id="cat-${category.id}">
            <div class="category-header">
              <h2 class="category-title">
                <span class="category-icon">${category.icon}</span>
                <span>${category.localizedName}</span>
              </h2>
              <button class="select-all-btn" data-category-id="${category.id}">
                ${allCategorySelected ? this.t('deselectAll') : this.t('selectAll')}
              </button>
            </div>

            <div class="apps-grid">
              ${categoryApps.map(app => this.renderAppCard(app)).join('')}
            </div>
          </section>
        `;
      }).join('');
    }

    // Bottom Search Callout Card when browsing full catalog (hidden in Uninstall Mode)
    const bottomCalloutHtml = this.currentMode === 'uninstall' ? '' : `
      <section class="bottom-search-callout">
        <div class="callout-glass-card">
          <div class="callout-content">
            <div class="callout-icon-badge">💡</div>
            <div class="callout-text-group">
              <h3>${this.t('calloutTitle')}</h3>
              <p>${this.t('calloutDesc')}</p>
            </div>
          </div>
          <div class="callout-action-group">
            <div class="callout-search-inline">
              <input type="text" id="callout-inline-search" placeholder="${this.t('calloutPlaceholder')}" autocomplete="off">
              <button id="callout-search-btn" class="btn btn-primary">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
                <span>${this.t('calloutSearchBtn')}</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    `;

    if (query) {
      catalogHtml = catalogHtml + universalCardHtml;
    } else {
      catalogHtml = catalogHtml + bottomCalloutHtml;
    }

    this.catalogEl.innerHTML = catalogHtml;
  }

  /**
   * Update Center Catalog Toolbar title, count & select-all label
   */
  updateToolbarMeta(title, count, allSelected) {
    const titleEl = document.getElementById('active-category-title');
    const countEl = document.getElementById('active-category-count');
    const selectAllEl = document.getElementById('toolbar-select-all');
    if (titleEl) titleEl.textContent = title;
    const inspectorCard = document.querySelector('.inspector-card');
    const termLabelEl = document.getElementById('inspector-term-label');
    if (inspectorCard) inspectorCard.classList.toggle('has-selection', count > 0);
    if (countEl) countEl.textContent = count;
    if (selectAllEl) {
      selectAllEl.style.display = count > 0 ? 'inline-flex' : 'none';
      selectAllEl.textContent = allSelected
        ? (this.lang === 'es' ? 'Desmarcar todo' : 'Deselect all')
        : (this.lang === 'es' ? 'Marcar todo' : 'Select all');
    }
  }

  /**
   * Render individual App Card HTML with official logos & intuitive + / ✓ pill
   */
  renderAppCard(app) {
    const isSelected = this.selectedAppIds.has(app.id);
    const color = app.color || '#3b82f6';
    const symbol = app.symbol || app.name.charAt(0);
    const descText = typeof app.description === 'object' ? (app.description[this.lang] || app.description.en) : app.description;
    const typeLabel = app.type === 'cask' ? 'App' : 'CLI';

    let iconContent = '';
    const isImageIcon = typeof app.icon === 'string' && /^(https?:|file:|\/|\.\.?\/|assets\/)/.test(app.icon);
    if (isImageIcon) {
      iconContent = `
        <img src="${app.icon}" alt="${app.name}" class="app-icon" loading="lazy" 
          onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
        <div class="app-icon-fallback" style="display:none; background: linear-gradient(135deg, ${color}25, ${color}45); border: 1px solid ${color}55; color: ${color}; font-size: 1.15rem;">
          ${APP_ICONS[app.id] || symbol}
        </div>
      `;
    } else if (APP_ICONS[app.id]) {
      iconContent = APP_ICONS[app.id];
    } else {
      iconContent = `
        <div class="app-icon-fallback" style="background: linear-gradient(135deg, ${color}25, ${color}45); border: 1px solid ${color}55; color: ${color}; font-size: 1.15rem;">
          ${app.icon || symbol}
        </div>
      `;
    }

    return `
      <div class="app-card ${isSelected ? 'selected' : ''}" data-app-id="${app.id}" style="--app-brand-color: ${color};" title="brew ${app.type === 'cask' ? 'install --cask' : 'install'} ${app.brew}">
        <div class="app-icon-wrapper">
          ${iconContent}
        </div>
        <div class="app-info">
          <div class="app-name-row">
            <h3 class="app-name">${app.name}</h3>
            <span class="app-type-badge ${app.type === 'cask' ? 'type-cask' : 'type-formula'}">${typeLabel}</span>
            ${this.installedCaskIds.has(app.id) ? `<span class="badge-installed">${this.t('badgeInstalled')}</span>` : ''}
          </div>
          <p class="app-desc">${descText}</p>
        </div>
        <div class="card-action-pill" aria-hidden="true">
          <svg class="icon-plus" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          <svg class="icon-check" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
        </div>
      </div>
    `;
  }

  /**
   * Bind event handlers
   */
  bindEvents() {
    // Search input
    this.searchInputEl.addEventListener('input', (e) => {
      this.searchQuery = e.target.value;
      this.clearSearchEl.classList.toggle('hidden', !this.searchQuery);
      if (this.searchInputEl.parentElement) {
        this.searchInputEl.parentElement.classList.toggle('has-query', Boolean(this.searchQuery));
      }
      this.renderCatalog();

      clearTimeout(this.searchDebounceTimer);
      if (this.searchQuery.length >= 2) {
        this.searchDebounceTimer = setTimeout(() => {
          this.searchHomebrewAPI(this.searchQuery);
        }, 400);
      } else {
        this.brewApiResults = [];
      }
    });

    this.clearSearchEl.addEventListener('click', () => {
      this.searchInputEl.value = '';
      this.searchQuery = '';
      this.brewApiResults = [];
      this.clearSearchEl.classList.add('hidden');
      if (this.searchInputEl.parentElement) {
        this.searchInputEl.parentElement.classList.remove('has-query');
      }
      this.renderCatalog();
    });

    // Global ⌘K / Ctrl+K shortcut to focus search
    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        this.searchInputEl.focus();
        this.searchInputEl.select();
      }
    });

    // Interactive cursor spotlight effect on app cards
    this.catalogEl.addEventListener('mousemove', (e) => {
      const card = e.target.closest('.app-card');
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
      card.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
    });

    // Left Sidebar Category Switching
    const sidebarNav = document.getElementById('category-sidebar-nav');
    if (sidebarNav) {
      sidebarNav.addEventListener('click', (e) => {
        const btn = e.target.closest('.sidebar-cat-btn');
        if (!btn) return;
        this.activeCategoryId = btn.dataset.sidebarCat;
        if (this.searchQuery) {
          this.searchInputEl.value = '';
          this.searchQuery = '';
          this.clearSearchEl.classList.add('hidden');
          if (this.searchInputEl.parentElement) {
            this.searchInputEl.parentElement.classList.remove('has-query');
          }
        }
        this.renderCatalog();
      });
    }

    // Center Toolbar Type Filters
    const typeFilterGroup = document.getElementById('type-filter-group');
    if (typeFilterGroup) {
      typeFilterGroup.addEventListener('click', (e) => {
        const btn = e.target.closest('.type-filter-btn');
        if (!btn) return;
        this.typeFilter = btn.dataset.filter;
        typeFilterGroup.querySelectorAll('.type-filter-btn').forEach(b => b.classList.toggle('active', b === btn));
        this.renderCatalog();
      });
    }

    // Center Toolbar Select All in View
    const toolbarSelectAll = document.getElementById('toolbar-select-all');
    if (toolbarSelectAll) {
      toolbarSelectAll.addEventListener('click', () => {
        if (this.lastVisibleApps.length === 0) return;
        const allSelected = this.lastVisibleApps.every(app => this.selectedAppIds.has(app.id));
        if (allSelected) {
          this.lastVisibleApps.forEach(app => this.selectedAppIds.delete(app.id));
        } else {
          this.lastVisibleApps.forEach(app => this.selectedAppIds.add(app.id));
        }
        this.renderPresets();
        this.renderCatalog();
        this.updateUIState();
      });
    }

    // Right Inspector: Quick-Start Starter Pack Buttons
    document.querySelectorAll('.quick-start-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const presetId = btn.dataset.quickPreset;
        const preset = PRESETS.find(p => p.id === presetId);
        if (!preset) return;
        this.activePresetIds.add(preset.id);
        preset.appIds.forEach(id => this.selectedAppIds.add(id));
        this.renderPresets();
        this.renderCatalog();
        this.updateUIState();
      });
    });

    // Right Inspector: Remove individual chip
    const inspectorList = document.getElementById('inspector-selected-list');
    if (inspectorList) {
      inspectorList.addEventListener('click', (e) => {
        const rmBtn = e.target.closest('.inspector-chip-remove');
        if (!rmBtn) return;
        const appId = rmBtn.dataset.removeAppId;
        this.selectedAppIds.delete(appId);
        this.renderPresets();
        this.renderCatalog();
        this.updateUIState();
      });
    }

    // Right Inspector: Clear & Share Buttons
    const inspectorClearBtn = document.getElementById('inspector-clear-btn');
    if (inspectorClearBtn) {
      inspectorClearBtn.addEventListener('click', () => {
        this.selectedAppIds.clear();
        this.activePresetIds.clear();
        this.renderPresets();
        this.renderCatalog();
        this.updateUIState();
        this.showToast(this.lang === 'es' ? 'Selección limpiada' : 'Selection cleared');
      });
    }

    const inspectorShareBtn = document.getElementById('inspector-share-btn');
    if (inspectorShareBtn) {
      inspectorShareBtn.addEventListener('click', () => this.openShareModal());
    }

    // Right Inspector: Inline Format Tabs
    const inspectorTabs = document.getElementById('inspector-format-tabs');
    if (inspectorTabs) {
      inspectorTabs.addEventListener('click', (e) => {
        const btn = e.target.closest('.inspector-tab-btn');
        if (!btn) return;
        this.activeTab = btn.dataset.format;
        this.updateInspector();
      });
    }

    // Right Inspector: Uninstall --zap sync
    const inspectorZapChk = document.getElementById('inspector-zap-checkbox');
    if (inspectorZapChk) {
      inspectorZapChk.addEventListener('change', (e) => {
        this.optZap = e.target.checked;
        const modalZap = document.getElementById('opt-zap');
        if (modalZap) modalZap.checked = this.optZap;
        this.updateInspector();
        this.updateModalContent();
      });
    }

    // Right Inspector: Primary Copy, Download & Full Options buttons
    const inspectorCopyBtn = document.getElementById('inspector-copy-btn');
    if (inspectorCopyBtn) {
      inspectorCopyBtn.addEventListener('click', () => {
        const codeEl = document.getElementById('inspector-code-preview');
        if (codeEl) this.copyToClipboard(codeEl.textContent, this.t('toastCopied'));
      });
    }

    const inspectorDownloadBtn = document.getElementById('inspector-download-btn');
    if (inspectorDownloadBtn) {
      inspectorDownloadBtn.addEventListener('click', () => {
        const selectedApps = this.getAllApps().filter(app => this.selectedAppIds.has(app.id));
        if (selectedApps.length === 0) return;
        if (this.currentMode === 'uninstall') {
          this.downloadFile('uninstall.sh', generateUninstallScript(selectedApps, this.optZap, this.lang));
        } else if (this.activeTab === 'brewfile') {
          this.downloadFile('Brewfile', generateBrewfile(selectedApps, this.lang));
        } else {
          this.downloadFile('install.sh', generateInstallScript(selectedApps, this.scriptOptions, this.lang));
        }
      });
    }

    const inspectorOptionsBtn = document.getElementById('inspector-options-btn');
    if (inspectorOptionsBtn) {
      inspectorOptionsBtn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === this.activeTab));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.toggle('active', c.id === `tab-${this.activeTab}`));
        this.openModal();
      });
    }

    // Catalog delegation
    this.catalogEl.addEventListener('click', (e) => {
      // Bottom Callout search trigger
      if (e.target.closest('#callout-search-btn')) {
        const inlineInput = document.getElementById('callout-inline-search');
        const queryText = inlineInput ? inlineInput.value.trim() : '';
        
        if (queryText) {
          this.searchInputEl.value = queryText;
          this.searchQuery = queryText;
          this.clearSearchEl.classList.remove('hidden');
          this.renderCatalog();
          this.searchHomebrewAPI(queryText);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          this.searchInputEl.focus();
          this.searchInputEl.parentElement.classList.add('search-highlight');
          window.scrollTo({ top: 0, behavior: 'smooth' });
          setTimeout(() => {
            this.searchInputEl.parentElement.classList.remove('search-highlight');
          }, 1500);
        }
        return;
      }

      // Add custom formula
      if (e.target.closest('#add-as-formula-btn')) {
        const input = document.getElementById('custom-pkg-input');
        if (input && input.value) {
          this.addCustomPackage(input.value, 'formula');
        }
        return;
      }

      // Add custom cask
      if (e.target.closest('#add-as-cask-btn')) {
        const input = document.getElementById('custom-pkg-input');
        if (input && input.value) {
          this.addCustomPackage(input.value, 'cask');
        }
        return;
      }

      // Add from Homebrew API Result Card
      const apiCardBtn = e.target.closest('.add-api-pkg-btn');
      if (apiCardBtn) {
        const card = e.target.closest('.api-result-card');
        if (card) {
          const brew = card.dataset.apiBrew;
          const type = card.dataset.apiType;
          const desc = card.dataset.apiDesc;
          this.addCustomPackage(brew, type, desc);
        }
        return;
      }

      // Select All Category
      const selectAllBtn = e.target.closest('.select-all-btn');
      if (selectAllBtn) {
        const catId = selectAllBtn.dataset.categoryId;
        const catApps = this.getAllApps().filter(app => app.category === catId);
        const allSelected = catApps.every(app => this.selectedAppIds.has(app.id));

        if (allSelected) {
          catApps.forEach(app => this.selectedAppIds.delete(app.id));
        } else {
          catApps.forEach(app => this.selectedAppIds.add(app.id));
        }

        this.renderCatalog();
        this.updateUIState();
        return;
      }

      // Regular App Card Toggle
      const card = e.target.closest('.app-card');
      if (card && !card.classList.contains('api-result-card')) {
        const appId = card.dataset.appId;
        if (this.selectedAppIds.has(appId)) {
          this.selectedAppIds.delete(appId);
        } else {
          this.selectedAppIds.add(appId);
        }
        this.renderPresets();
        this.renderCatalog();
        this.updateUIState();
      }
    });

    // Preset pills click (Multiple presets selection)
    this.presetsContainerEl.addEventListener('click', (e) => {
      const pill = e.target.closest('.preset-pill');
      if (!pill) return;

      const presetId = pill.dataset.presetId;
      const preset = PRESETS.find(p => p.id === presetId);
      if (!preset) return;

      if (this.activePresetIds.has(preset.id)) {
        this.activePresetIds.delete(preset.id);
        preset.appIds.forEach(id => {
          const neededByOther = Array.from(this.activePresetIds).some(otherId => {
            const p = PRESETS.find(pr => pr.id === otherId);
            return p && p.appIds.includes(id);
          });
          if (!neededByOther) {
            this.selectedAppIds.delete(id);
          }
        });
      } else {
        this.activePresetIds.add(preset.id);
        preset.appIds.forEach(id => this.selectedAppIds.add(id));
      }

      this.renderPresets();
      this.renderCatalog();
      this.updateUIState();
    });

    // Floating Bar Quick Copy Command
    document.getElementById('quick-copy-cmd').addEventListener('click', () => {
      const selectedApps = this.getAllApps().filter(app => this.selectedAppIds.has(app.id));
      const cmd = this.currentMode === 'uninstall'
        ? generateUninstallOneLiner(selectedApps, this.optZap, this.lang)
        : generateOneLiner(selectedApps, this.lang);
      this.copyToClipboard(cmd, this.t('toastCopied'));
    });

    // Open Modal
    document.getElementById('open-modal-btn').addEventListener('click', () => {
      this.openModal();
    });

    // Close Modal
    document.getElementById('close-modal-btn').addEventListener('click', () => {
      this.closeModal();
    });

    this.modalOverlayEl.addEventListener('click', (e) => {
      if (e.target === this.modalOverlayEl) {
        this.closeModal();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!this.modalOverlayEl.classList.contains('hidden')) {
          this.closeModal();
        }
      }
    });

    // Modal Tabs Switching
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const targetTab = e.target.dataset.tab;
        this.activeTab = targetTab;
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        e.target.classList.add('active');
        document.getElementById(`tab-${targetTab}`).classList.add('active');
      });
    });

    // Modal Copy Buttons
    document.querySelectorAll('.copy-code-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const targetId = e.currentTarget.dataset.target;
        const codeText = document.getElementById(targetId).textContent;
        this.copyToClipboard(codeText, this.t('toastCopied'));
      });
    });

    // Script Options Checkboxes
    ['autobrew', 'noquarantine', 'cleanup', 'upgrade', 'zap'].forEach(key => {
      const chk = document.getElementById(`opt-${key}`);
      if (chk) {
        chk.addEventListener('change', (e) => {
          if (key === 'zap') {
            this.optZap = e.target.checked;
          } else {
            this.scriptOptions[key === 'autobrew' ? 'autoBrew' : key === 'noquarantine' ? 'noQuarantine' : key] = e.target.checked;
          }
          this.updateInspector();
          this.updateModalContent();
        });
      }
    });

    // Download Brewfile
    document.getElementById('download-brewfile-btn').addEventListener('click', () => {
      const selectedApps = this.getAllApps().filter(app => this.selectedAppIds.has(app.id));
      const content = generateBrewfile(selectedApps, this.lang);
      this.downloadFile('Brewfile', content);
    });

    // Download Script (install.sh vs uninstall.sh)
    document.getElementById('download-script-btn').addEventListener('click', () => {
      const selectedApps = this.getAllApps().filter(app => this.selectedAppIds.has(app.id));
      if (this.currentMode === 'uninstall') {
        const content = generateUninstallScript(selectedApps, this.optZap, this.lang);
        this.downloadFile('uninstall.sh', content);
      } else {
        const content = generateInstallScript(selectedApps, this.scriptOptions, this.lang);
        this.downloadFile('install.sh', content);
      }
    });

    // Direct Native Install Button
    const directInstallBtn = document.getElementById('direct-install-btn');
    if (directInstallBtn) {
      directInstallBtn.addEventListener('click', () => {
        this.executeNativeInstall();
      });
    }

    // Share Button Header
    if (this.shareBtnEl) {
      this.shareBtnEl.addEventListener('click', () => {
        this.openShareModal();
      });
    }

    // Share Button Floating Bar
    const shareSelectionBtn = document.getElementById('share-selection-btn');
    if (shareSelectionBtn) {
      shareSelectionBtn.addEventListener('click', () => {
        this.openShareModal();
      });
    }

    // Share Modal Close & Copy Events
    const closeShareBtn = document.getElementById('close-share-modal');
    const shareModalOverlay = document.getElementById('share-modal-overlay');
    if (closeShareBtn) {
      closeShareBtn.addEventListener('click', () => {
        this.closeShareModal();
      });
    }
    if (shareModalOverlay) {
      shareModalOverlay.addEventListener('click', (e) => {
        if (e.target === shareModalOverlay) {
          this.closeShareModal();
        }
      });
    }

    const copyShareUrlModalBtn = document.getElementById('copy-share-url-modal-btn');
    if (copyShareUrlModalBtn) {
      copyShareUrlModalBtn.addEventListener('click', () => {
        const input = document.getElementById('share-url-input');
        if (input) {
          input.select();
          this.copyToClipboard(input.value, this.t('toastShareCopied'));
        }
      });
    }

    const copyShareBadgeModalBtn = document.getElementById('copy-share-badge-modal-btn');
    if (copyShareBadgeModalBtn) {
      copyShareBadgeModalBtn.addEventListener('click', () => {
        const input = document.getElementById('share-badge-input');
        if (input) {
          input.select();
          this.copyToClipboard(
            input.value,
            this.lang === 'es' ? '¡Badge Markdown copiado para tu README!' : 'README Markdown badge copied!'
          );
        }
      });
    }

    const shareCopyCmdBtn = document.getElementById('share-copy-cmd-modal-btn');
    if (shareCopyCmdBtn) {
      shareCopyCmdBtn.addEventListener('click', () => {
        const selectedApps = this.getAllApps().filter(app => this.selectedAppIds.has(app.id));
        const cmd = generateOneLiner(selectedApps, this.lang);
        this.copyToClipboard(cmd, this.t('toastCopied'));
      });
    }

    // Install Desktop App Modal Events (Web Only)
    const installAppBtn = document.getElementById('install-app-btn');
    const closeInstallAppModalBtn = document.getElementById('close-install-app-modal');
    const installAppModalOverlay = document.getElementById('install-app-modal-overlay');
    const copyBrewCaskCmdBtn = document.getElementById('copy-brew-cask-cmd-btn');

    if (installAppBtn) {
      installAppBtn.addEventListener('click', () => {
        if (installAppModalOverlay) {
          installAppModalOverlay.classList.remove('hidden');
          document.body.style.overflow = 'hidden';
        }
      });
    }

    if (closeInstallAppModalBtn) {
      closeInstallAppModalBtn.addEventListener('click', () => {
        if (installAppModalOverlay) {
          installAppModalOverlay.classList.add('hidden');
          document.body.style.overflow = '';
        }
      });
    }

    if (installAppModalOverlay) {
      installAppModalOverlay.addEventListener('click', (e) => {
        if (e.target === installAppModalOverlay) {
          installAppModalOverlay.classList.add('hidden');
          document.body.style.overflow = '';
        }
      });
    }

    if (copyBrewCaskCmdBtn) {
      copyBrewCaskCmdBtn.addEventListener('click', () => {
        const input = document.getElementById('brew-install-cmd-input');
        if (input) {
          input.select();
          this.copyToClipboard(input.value, this.t('toastCopied'));
        }
      });
    }

    // Mode Switcher Toggle (Install vs Uninstall)
    const modeSwitcher = document.getElementById('mode-switcher');
    if (modeSwitcher) {
      modeSwitcher.addEventListener('click', (e) => {
        const btn = e.target.closest('.mode-btn');
        if (btn && btn.dataset.mode) {
          this.setMode(btn.dataset.mode);
        }
      });
    }

    // Import Installed Apps Modal Events
    const importAppsBtn = document.getElementById('import-apps-btn');
    const closeImportModalBtn = document.getElementById('close-import-modal');
    const importModalOverlay = document.getElementById('import-modal-overlay');
    const copyImportCmdBtn = document.getElementById('copy-import-cmd-btn');
    const pasteClipboardBtn = document.getElementById('paste-clipboard-btn');
    const applyImportBtn = document.getElementById('apply-import-btn');

    if (importAppsBtn) {
      importAppsBtn.addEventListener('click', () => {
        if (importModalOverlay) {
          importModalOverlay.classList.remove('hidden');
          document.body.style.overflow = 'hidden';
        }
      });
    }

    if (closeImportModalBtn) {
      closeImportModalBtn.addEventListener('click', () => {
        if (importModalOverlay) {
          importModalOverlay.classList.add('hidden');
          document.body.style.overflow = '';
        }
      });
    }

    if (importModalOverlay) {
      importModalOverlay.addEventListener('click', (e) => {
        if (e.target === importModalOverlay) {
          importModalOverlay.classList.add('hidden');
          document.body.style.overflow = '';
        }
      });
    }

    if (copyImportCmdBtn) {
      copyImportCmdBtn.addEventListener('click', () => {
        const input = document.getElementById('import-cmd-input');
        if (input) {
          input.select();
          this.copyToClipboard(input.value, this.t('toastCopied'));
        }
      });
    }

    if (pasteClipboardBtn) {
      pasteClipboardBtn.addEventListener('click', async () => {
        try {
          const text = await navigator.clipboard.readText();
          const textarea = document.getElementById('import-text-input');
          if (textarea) {
            textarea.value = text;
          }
          this.parseInstalledInput(text);
          if (importModalOverlay) {
            importModalOverlay.classList.add('hidden');
            document.body.style.overflow = '';
          }
        } catch (err) {
          this.showToast(this.lang === 'es' ? 'Permite el acceso al portapapeles o pega el texto manualmente' : 'Please allow clipboard permission or paste manually');
        }
      });
    }

    if (applyImportBtn) {
      applyImportBtn.addEventListener('click', () => {
        const textarea = document.getElementById('import-text-input');
        const text = textarea ? textarea.value : '';
        this.parseInstalledInput(text);
        if (importModalOverlay) {
          importModalOverlay.classList.add('hidden');
          document.body.style.overflow = '';
        }
      });
    }
  }

  /**
   * Update Right Sticky Stack & Live Output Inspector
   */
  updateInspector() {
    const selectedApps = this.getAllApps().filter(app => this.selectedAppIds.has(app.id));
    const count = selectedApps.length;
    const isUninstall = this.currentMode === 'uninstall';

    const countEl = document.getElementById('inspector-count');
    const titleEl = document.getElementById('inspector-title');
    const clearBtn = document.getElementById('inspector-clear-btn');
    const emptyEl = document.getElementById('inspector-empty');
    const activeEl = document.getElementById('inspector-active');
    const listEl = document.getElementById('inspector-selected-list');
    const zapRow = document.getElementById('inspector-zap-row');
    const zapChk = document.getElementById('inspector-zap-checkbox');
    const codeEl = document.getElementById('inspector-code-preview');
    const copyBtnSpan = document.querySelector('#inspector-copy-btn span');
    const downloadBtnSpan = document.querySelector('#inspector-download-btn span');

    const inspectorCard = document.querySelector('.inspector-card');
    const termLabelEl = document.getElementById('inspector-term-label');
    if (inspectorCard) inspectorCard.classList.toggle('has-selection', count > 0);
    if (countEl) countEl.textContent = count;
    if (titleEl) {
      titleEl.textContent = isUninstall
        ? (this.lang === 'es' ? 'Apps a Desinstalar' : 'Apps to Uninstall')
        : (this.lang === 'es' ? 'Tu Stack de Mac' : 'Your Mac Stack');
    }
    if (clearBtn) clearBtn.classList.toggle('hidden', count === 0);
    if (emptyEl) emptyEl.classList.toggle('hidden', count > 0);
    if (activeEl) activeEl.classList.toggle('hidden', count === 0);

    if (count === 0) return;

    if (listEl) {
      listEl.innerHTML = selectedApps.map(app => `
        <span class="inspector-chip">
          ${this.getAppIconHtml(app)}
          <span>${app.name}</span>
          <button class="inspector-chip-remove" data-remove-app-id="${app.id}" title="Remove ${app.name}" aria-label="Remove ${app.name}">&times;</button>
        </span>
      `).join('');
    }

    if (zapRow) zapRow.classList.toggle('hidden', !isUninstall);
    if (zapChk) zapChk.checked = this.optZap;

    // Update inspector format tabs
    document.querySelectorAll('#inspector-format-tabs .inspector-tab-btn').forEach(btn => {
      const fmt = btn.dataset.format;
      btn.classList.toggle('active', fmt === this.activeTab);
      if (fmt === 'script') {
        btn.textContent = isUninstall ? 'uninstall.sh' : 'install.sh';
      }
      if (fmt === 'brewfile') {
        btn.style.display = isUninstall ? 'none' : '';
      }
    });

    if (isUninstall && this.activeTab === 'brewfile') {
      this.activeTab = 'oneliner';
    }

    // Generate live code preview
    let codeText = '';
    if (isUninstall) {
      codeText = this.activeTab === 'script'
        ? generateUninstallScript(selectedApps, this.optZap, this.lang)
        : generateUninstallOneLiner(selectedApps, this.optZap, this.lang);
    } else if (this.activeTab === 'brewfile') {
      codeText = generateBrewfile(selectedApps, this.lang);
    } else if (this.activeTab === 'script') {
      codeText = generateInstallScript(selectedApps, this.scriptOptions, this.lang);
    } else {
      codeText = generateOneLiner(selectedApps, this.lang);
    }

    const codeBox = codeEl ? codeEl.closest('.inspector-code-box') : null;
    if (codeBox) {
      codeBox.classList.toggle('is-multiline', this.activeTab === 'brewfile' || this.activeTab === 'script');
    }
    if (termLabelEl) {
      if (this.activeTab === 'brewfile') {
        termLabelEl.textContent = 'Brewfile';
      } else if (this.activeTab === 'script') {
        termLabelEl.textContent = isUninstall ? 'uninstall.sh' : 'install.sh';
      } else {
        termLabelEl.textContent = 'bulkbrew ~ zsh';
      }
    }
    if (codeEl) codeEl.textContent = codeText;

    if (copyBtnSpan) {
      if (this.activeTab === 'brewfile') {
        copyBtnSpan.textContent = this.lang === 'es' ? 'Copiar Brewfile' : 'Copy Brewfile';
      } else if (this.activeTab === 'script') {
        copyBtnSpan.textContent = this.lang === 'es' ? 'Copiar Script' : 'Copy Script';
      } else {
        copyBtnSpan.textContent = this.lang === 'es' ? 'Copiar Comando' : 'Copy Command';
      }
    }

    if (downloadBtnSpan) {
      if (isUninstall) {
        downloadBtnSpan.textContent = 'uninstall.sh';
      } else if (this.activeTab === 'brewfile') {
        downloadBtnSpan.textContent = 'Brewfile';
      } else {
        downloadBtnSpan.textContent = 'install.sh';
      }
    }
  }

  /**
   * Update Floating Bar, Right Inspector and sync state
   */
  updateUIState() {
    const count = this.selectedAppIds.size;
    this.selectedCountEl.textContent = count;

    const openModalBtnSpan = document.querySelector('#open-modal-btn span');
    if (openModalBtnSpan) {
      openModalBtnSpan.textContent = this.currentMode === 'uninstall'
        ? this.t('getUninstaller')
        : this.t('getInstaller');
    }

    if (count > 0) {
      this.floatingBarEl.classList.remove('hidden');
      const pluralS = count > 1 ? 's' : '';
      const titleText = this.lang === 'es'
        ? `${count} ${count === 1 ? 'aplicación seleccionada' : 'aplicaciones seleccionadas'}`
        : this.t('selectedAppsTitle', { count, s: pluralS });
      this.summaryTitleEl.textContent = titleText;
      this.summarySubtitleEl.textContent = this.currentMode === 'uninstall'
        ? this.t('uninstallSelectedSub', { s: pluralS })
        : this.t('selectedAppsSub', { s: pluralS });
    } else {
      this.floatingBarEl.classList.add('hidden');
    }

    this.updateInspector();
    this.syncStateToURL();
    this.updateModalContent();
  }

  /**
   * Render updated modal contents
   */
  updateModalContent() {
    const selectedApps = this.getAllApps().filter(app => this.selectedAppIds.has(app.id));
    const isUninstall = this.currentMode === 'uninstall';
    
    // Update Modal Title and Subtitle
    const titleEl = document.getElementById('modal-title-text');
    const subTitleEl = document.getElementById('modal-subtitle-text');
    if (titleEl) titleEl.textContent = isUninstall ? this.t('uninstallModalTitle') : this.t('modalTitle');
    if (subTitleEl) subTitleEl.textContent = isUninstall ? this.t('uninstallModalSubtitle') : this.t('modalSubtitle');

    const nativeBridge = this.getNativeBridge();
    const isDesktopApp = nativeBridge && nativeBridge.isNative;

    // Update Direct Execution Button text and style (ONLY for Desktop App mode)
    const directBtn = document.getElementById('direct-install-btn');
    if (directBtn) {
      if (isDesktopApp) {
        directBtn.classList.remove('hidden');
        const btnSpan = directBtn.querySelector('span');
        if (btnSpan) {
          btnSpan.textContent = isUninstall ? this.t('uninstallRunBtn') : this.t('directInstall');
        }
        directBtn.style.background = isUninstall
          ? 'linear-gradient(135deg, #ef4444, #dc2626)'
          : '';
      } else {
        directBtn.classList.add('hidden');
      }
    }

    // Hide Terminal Execution Panel on Web
    const terminalPanel = document.getElementById('terminal-execution-panel');
    if (terminalPanel && !isDesktopApp) {
      terminalPanel.classList.add('hidden');
    }

    // Update Download Button text
    const downloadScriptBtnSpan = document.querySelector('#download-script-btn span');
    if (downloadScriptBtnSpan) {
      downloadScriptBtnSpan.textContent = isUninstall
        ? this.t('uninstallDownloadScript')
        : this.t('downloadScript');
    }

    // Update Terminal Output status
    const outputContent = document.getElementById('terminal-output-content');
    if (outputContent && !outputContent.textContent.includes('[Process')) {
      outputContent.textContent = isUninstall
        ? this.t('uninstallReadyStatus')
        : (this.lang === 'es' ? 'Listo para ejecutar la instalación de Homebrew...' : 'Ready to execute Homebrew installation...');
    }

    // Toggle Script Options visibility for Uninstall mode
    const optZapContainer = document.getElementById('opt-zap-container');
    const optAutoBrewContainer = document.getElementById('opt-autobrew-container');
    const optNoQuarantineContainer = document.getElementById('opt-noquarantine-container');
    const optUpgradeContainer = document.getElementById('opt-upgrade-container');

    if (optZapContainer) optZapContainer.style.display = isUninstall ? 'flex' : 'none';
    if (optAutoBrewContainer) optAutoBrewContainer.style.display = isUninstall ? 'none' : 'flex';
    if (optNoQuarantineContainer) optNoQuarantineContainer.style.display = isUninstall ? 'none' : 'flex';
    if (optUpgradeContainer) optUpgradeContainer.style.display = isUninstall ? 'none' : 'flex';

    // Update Curl Tip at bottom of modal
    const curlTip = document.querySelector('.curl-tip');
    if (curlTip) {
      if (isUninstall) {
        const casksStr = selectedApps.map(a => a.brew).join(' ');
        curlTip.innerHTML = `${this.lang === 'es' ? 'O desinstala directamente:' : 'Or uninstall directly:'} <code>brew uninstall --cask ${this.optZap ? '--zap ' : ''}${casksStr}</code>`;
      } else {
        curlTip.innerHTML = `${this.lang === 'es' ? 'Ejecuta en Terminal:' : 'Run in Terminal:'} <code>chmod +x install.sh &amp;&amp; ./install.sh</code>`;
      }
    }

    if (isUninstall) {
      const uninstallCmd = generateUninstallOneLiner(selectedApps, this.optZap, this.lang);
      const uninstallScriptContent = generateUninstallScript(selectedApps, this.optZap, this.lang);
      document.getElementById('code-oneliner').textContent = uninstallCmd;
      document.getElementById('code-brewfile').textContent = uninstallCmd;
      document.getElementById('code-script').textContent = uninstallScriptContent;
    } else {
      document.getElementById('code-oneliner').textContent = generateOneLiner(selectedApps, this.lang);
      document.getElementById('code-brewfile').textContent = generateBrewfile(selectedApps, this.lang);
      document.getElementById('code-script').textContent = generateInstallScript(selectedApps, this.scriptOptions, this.lang);
    }
  }

  openModal() {
    this.updateModalContent();
    this.modalOverlayEl.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  closeModal() {
    this.modalOverlayEl.classList.add('hidden');
    document.body.style.overflow = '';
  }

  /**
   * Helper to render exact original app icon (CDN image, SVG vector, or symbol)
   */
  getAppIconHtml(app) {
    const symbol = app.symbol || '🍺';
    const svgIcon = APP_ICONS[app.id];

    const isImageIcon = typeof app.icon === 'string' && /^(https?:|file:|\/|\.\.?\/|assets\/)/.test(app.icon);
    if (isImageIcon) {
      const fallbackHtml = svgIcon || symbol;
      return `
        <img src="${app.icon}" class="share-tag-img" alt="${app.name}" loading="lazy"
          onerror="this.style.display='none'; if(this.nextElementSibling) this.nextElementSibling.style.display='inline-flex';">
        <span class="share-tag-svg-fallback" style="display:none;">${fallbackHtml}</span>
      `;
    } else if (svgIcon) {
      return `<span class="share-tag-svg">${svgIcon}</span>`;
    } else {
      return `<span class="share-tag-fallback">${symbol}</span>`;
    }
  }

  openShareModal() {
    this.syncStateToURL();
    const shareUrl = window.location.href;
    const selectedApps = this.getAllApps().filter(app => this.selectedAppIds.has(app.id));

    const input = document.getElementById('share-url-input');
    if (input) input.value = shareUrl;

    const badgeInput = document.getElementById('share-badge-input');
    if (badgeInput) {
      const badgeAlt = this.lang === 'es' ? 'Instalar mi setup de Mac con BulkBrew' : 'Install my Mac setup with BulkBrew';
      const badgeUrl = 'https://img.shields.io/badge/Setup_my_Mac-BulkBrew-00E599?style=for-the-badge&logo=homebrew&logoColor=black';
      badgeInput.value = `[![${badgeAlt}](${badgeUrl})](${shareUrl})`;
    }

    const countEl = document.getElementById('share-preview-count');
    if (countEl) {
      countEl.textContent = this.lang === 'es'
        ? `Aplicaciones Seleccionadas (${selectedApps.length}):`
        : `Selected Apps (${selectedApps.length}):`;
    }

    const tagsContainer = document.getElementById('share-apps-tags');
    if (tagsContainer) {
      if (selectedApps.length > 0) {
        tagsContainer.innerHTML = selectedApps.map(app => `
          <span class="share-app-tag">
            ${this.getAppIconHtml(app)}
            <span>${app.name}</span>
          </span>
        `).join('');
      } else {
        tagsContainer.innerHTML = `<span class="share-tag-empty">${this.lang === 'es' ? 'Todas las aplicaciones (Selección por defecto)' : 'All apps (Default setup)'}</span>`;
      }
    }

    const twitterBtn = document.getElementById('share-twitter-btn');
    if (twitterBtn) {
      const text = this.lang === 'es'
        ? '¡Mira mi selección de aplicaciones para Mac en BulkBrew!'
        : 'Check out my custom Mac app setup generated with BulkBrew!';
      twitterBtn.href = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl)}`;
    }

    const whatsappBtn = document.getElementById('share-whatsapp-btn');
    if (whatsappBtn) {
      const text = this.lang === 'es'
        ? `Mira mi selección de apps para Mac en BulkBrew: ${shareUrl}`
        : `Check out my custom Mac app setup generated with BulkBrew: ${shareUrl}`;
      whatsappBtn.href = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    }

    const shareModalOverlay = document.getElementById('share-modal-overlay');
    if (shareModalOverlay) {
      shareModalOverlay.classList.remove('hidden');
      document.body.style.overflow = 'hidden';
    }
  }

  closeShareModal() {
    const shareModalOverlay = document.getElementById('share-modal-overlay');
    if (shareModalOverlay) {
      shareModalOverlay.classList.add('hidden');
      if (this.modalOverlayEl.classList.contains('hidden')) {
        document.body.style.overflow = '';
      }
    }
  }

  /**
   * Copy text to clipboard and show toast
   */
  async copyToClipboard(text, message = 'Copied to clipboard') {
    try {
      await navigator.clipboard.writeText(text);
      this.showToast(message);
    } catch (err) {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      this.showToast(message);
    }
  }

  /**
   * Download generated file in browser
   */
  downloadFile(filename, text) {
    const element = document.createElement('a');
    element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(text));
    element.setAttribute('download', filename);
    element.style.display = 'none';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    this.showToast(this.t('toastDownloaded', { file: filename }));
  }

  /**
   * Toast notification display
   */
  showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `
      <span class="toast-icon">✓</span>
      <span>${message}</span>
    `;
    this.toastContainerEl.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      toast.style.transition = 'all 0.2s ease';
      setTimeout(() => toast.remove(), 200);
    }, 2800);
  }

  /**
   * Switch between Install Mode and Uninstall Mode
   */
  setMode(mode) {
    if (this.currentMode === mode) return;
    this.currentMode = mode;
    this.activeCategoryId = 'all';
    this.typeFilter = 'all';
    document.querySelectorAll('#type-filter-group .type-filter-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.filter === 'all');
    });

    document.querySelectorAll('.mode-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === mode);
    });

    document.body.classList.toggle('mode-uninstall', mode === 'uninstall');

    const heroTitle = document.getElementById('hero-main-title');
    const heroSub = document.getElementById('hero-main-sub');

    if (heroTitle && heroSub) {
      if (mode === 'uninstall') {
        heroTitle.innerHTML = this.lang === 'es'
          ? 'Desinstala software de tu Mac en <span>bloque</span>'
          : 'Uninstall Mac software in <span>bulk</span>';
        heroSub.textContent = this.lang === 'es'
          ? 'Selecciona las aplicaciones instaladas que deseas eliminar y genera tu script de desinstalación de Homebrew en 1 clic.'
          : 'Select installed apps to generate your custom uninstallation script or execute via desktop app.';
      } else {
        heroTitle.innerHTML = this.lang === 'es'
          ? 'Instala todo tu software de Mac en <span>bloque</span>'
          : 'Install all your Mac software in <span>bulk</span>';
        heroSub.textContent = this.lang === 'es'
          ? 'Selecciona tus aplicaciones preferidas y obtén tu script ejecutable o Brewfile al instante usando Homebrew.'
          : 'Select your favorite apps and get your executable script or official Brewfile instantly using Homebrew.';
      }
    }

    const presetsWrapper = document.querySelector('.presets-wrapper');
    if (presetsWrapper) {
      presetsWrapper.style.display = mode === 'uninstall' ? 'none' : 'flex';
    }

    this.renderCatalog();
    this.updateUIState();
  }

  /**
   * Parse user terminal output / clipboard text to detect installed casks
   */
  parseInstalledInput(input, showToast = true) {
    if (!input || typeof input !== 'string') return;

    const rawTokens = input.split(/[\s,;\n\r]+/).map(t => t.trim()).filter(Boolean);
    if (rawTokens.length === 0) return;

    const allApps = this.getAllApps();
    const knownCaskMap = new Map();
    allApps.forEach(app => {
      knownCaskMap.set(app.id.toLowerCase(), app);
      if (app.caskName) knownCaskMap.set(app.caskName.toLowerCase(), app);
      if (app.brew) knownCaskMap.set(app.brew.toLowerCase(), app);
      if (app.name) knownCaskMap.set(app.name.toLowerCase(), app);
    });

    let detectedCount = 0;

    rawTokens.forEach(rawToken => {
      const token = rawToken.toLowerCase();
      // Ignore lines that look like terminal warnings, headers, paths, or URLs
      if (token.startsWith('==>') || token.startsWith('warning:') || token.includes('/') || token.startsWith('http')) return;

      // Safety filter: Ignore low-level system C-libraries & versioned formulas (e.g. openssl@3, ca-certificates, readline) to prevent uninstalling system dependencies
      if (token.includes('@') || token.startsWith('lib') || ['ca-certificates', 'openssl', 'readline', 'sqlite', 'glib', 'gettext', 'pcre2', 'gmp', 'xz', 'zstd', 'icu4c', 'ncurses', 'bzip2'].includes(token)) {
        return;
      }

      if (knownCaskMap.has(token)) {
        const app = knownCaskMap.get(token);
        this.installedCaskIds.add(app.id);
        detectedCount++;
      } else {
        // Register dynamically as a custom installed cask package so it appears in catalog!
        const formattedName = rawToken
          .split('-')
          .map(word => word.charAt(0).toUpperCase() + word.slice(1))
          .join(' ');

        const customApp = {
          id: token,
          name: formattedName,
          brew: token,
          caskName: token,
          type: 'cask',
          category: 'installed',
          description: {
            en: `Installed Homebrew package (${token})`,
            es: `Paquete Homebrew instalado (${token})`
          },
          icon: this.getFaviconUrlForCask(token),
          symbol: '📦',
          color: '#38bdf8'
        };

        this.customApps.set(token, customApp);
        this.installedCaskIds.add(token);
        detectedCount++;
      }
    });

    if (detectedCount > 0) {
      this.renderCatalog();
      if (showToast) {
        this.showToast(this.t('importSuccessToast', { count: detectedCount }));
      }
    } else if (showToast) {
      this.showToast(this.lang === 'es' ? 'No se detectaron aplicaciones coincidentes' : 'No matching apps detected');
    }
  }

  /**
   * Resolve real icon URL for imported Homebrew casks
   */
  getFaviconUrlForCask(token) {
    const domainMap = {
      'ghostty': 'ghostty.org',
      'bulkbrew': 'bulkbrew-amber.vercel.app',
      'font-jetbrains-mono': 'jetbrains.com',
      'font-fira-code': 'github.com',
      'font-hack-nerd-font': 'nerdfonts.com',
      'vlc': 'videolan.org',
      'spotify': 'spotify.com',
      'discord': 'discord.com',
      'slack': 'slack.com',
      'raycast': 'raycast.com',
      'iterm2': 'iterm2.com',
      'warp': 'warp.dev',
      'postman': 'postman.com',
      'obsidian': 'obsidian.md',
      'transmission': 'transmissionbt.com',
      'rectangle': 'rectangleapp.com',
      'balena-etcher': 'balena.io',
      'steam': 'steampowered.com',
      'signal': 'signal.org',
      'telegram': 'telegram.org',
      'brave-browser': 'brave.com',
      'arc': 'arc.net',
      'firefox': 'firefox.com'
    };

    let domain = domainMap[token];
    if (!domain) {
      const cleanToken = token.replace(/^font-/, '').replace(/-font$/, '');
      domain = `${cleanToken}.com`;
    }

    return `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
  }
}

// Instantiate App when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new BulkBrewApp();
});
