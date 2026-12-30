// BulkBrew Dedicated /dotfiles Page Controller (EN & ES, Web + Native Desktop)

import {
  DOTFILE_MODULES,
  generateDotfilesSnapshotScript,
  generateBootstrapScript,
  generateDotfilesQuickGuide
} from './utils/dotfiles.js';

class DotfilesPage {
  constructor() {
    const htmlLang = document.documentElement.lang;
    this.lang = (htmlLang === 'es' || window.location.pathname.startsWith('/es')) ? 'es' : 'en';
    this.activeTab = 'snapshot'; // 'snapshot' | 'bootstrap' | 'guide'
    this.selectedApps = this.loadPersistedApps();

    this.config = {
      modules: DOTFILE_MODULES.filter(m => m.defaultEnabled).map(m => m.id),
      targetDir: '~/dotfiles',
      brewfileMode: 'live',
      customPaths: '',
      redactSecrets: true,
      includeBootstrap: true,
      initGit: true
    };

    this.toastContainerEl = document.getElementById('toast-container');

    this.init();
  }

  init() {
    this.upgradeCleanUrls();
    this.renderModules();
    this.updatePreview();
    this.bindEvents();
    this.initNativeIntegration();
  }

  /**
   * Use clean extensionless routes (/dotfiles, /es/dotfiles, /, /es) on HTTP/HTTPS
   * while keeping relative *.html paths intact on file:// (Electron Desktop App)
   */
  upgradeCleanUrls() {
    if (window.location.protocol === 'file:') return;
    document.querySelectorAll('[data-clean-href]').forEach(link => {
      link.setAttribute('href', link.dataset.cleanHref);
    });
  }

  loadPersistedApps() {
    try {
      const raw = localStorage.getItem('bulkbrew-selected-apps');
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  getNativeBridge() {
    return window.bulkbrewNative || null;
  }

  initNativeIntegration() {
    const nativeBridge = this.getNativeBridge();
    if (!nativeBridge || !nativeBridge.isNative) return;

    document.body.classList.add('is-desktop-app');

    const installAppBtn = document.getElementById('install-app-btn');
    if (installAppBtn) installAppBtn.style.display = 'none';

    const nativeRunBtn = document.getElementById('dotfiles-native-run-btn');
    if (nativeRunBtn) nativeRunBtn.classList.remove('hidden');

    nativeBridge.onBrewOutput((data) => {
      const terminalOutput = document.getElementById('dotfiles-terminal-output');
      if (!terminalOutput) return;

      if (data.type === 'stdout' || data.type === 'stderr') {
        terminalOutput.textContent += data.text;
      } else if (data.type === 'exit') {
        terminalOutput.textContent += `\n[Process completed with exit code ${data.code}]\n`;
      } else if (data.type === 'error') {
        terminalOutput.textContent += `\n[Error: ${data.text}]\n`;
      }

      const panel = document.getElementById('dotfiles-terminal-panel');
      if (panel) panel.scrollTop = panel.scrollHeight;
      terminalOutput.scrollTop = terminalOutput.scrollHeight;
    });
  }

  bindEvents() {
    const quickPresets = document.getElementById('dotfiles-quick-presets');
    const modulesGrid = document.getElementById('dotfiles-modules-grid');
    const targetDirInput = document.getElementById('dotfiles-target-dir');
    const brewfileModeSelect = document.getElementById('dotfiles-brewfile-mode');
    const customPathsInput = document.getElementById('dotfiles-custom-paths');
    const optRedact = document.getElementById('dotfiles-opt-redact');
    const optBootstrap = document.getElementById('dotfiles-opt-bootstrap');
    const optGit = document.getElementById('dotfiles-opt-git');
    const previewTabs = document.getElementById('dotfiles-preview-tabs');
    const copyCodeBtn = document.getElementById('dotfiles-copy-code-btn');
    const downloadBtn = document.getElementById('dotfiles-download-btn');
    const downloadBootstrapBtn = document.getElementById('dotfiles-download-bootstrap-btn');
    const nativeRunBtn = document.getElementById('dotfiles-native-run-btn');

    if (quickPresets) {
      quickPresets.addEventListener('click', (e) => {
        const chip = e.target.closest('.dotfiles-preset-chip');
        if (!chip) return;
        const preset = chip.dataset.dotfilesPreset;
        if (preset === 'minimal') {
          this.config.modules = ['shell', 'git', 'homebrew'];
        } else if (preset === 'all') {
          this.config.modules = DOTFILE_MODULES.map(m => m.id);
        } else {
          this.config.modules = DOTFILE_MODULES.filter(m => m.defaultEnabled).map(m => m.id);
        }
        this.renderModules();
        this.updatePreview();
      });
    }

    if (modulesGrid) {
      modulesGrid.addEventListener('click', (e) => {
        const card = e.target.closest('.dotfile-module-card');
        if (!card) return;
        const modId = card.dataset.moduleId;
        const idx = this.config.modules.indexOf(modId);
        if (idx >= 0) {
          this.config.modules.splice(idx, 1);
        } else {
          this.config.modules.push(modId);
        }
        this.renderModules();
        this.updatePreview();
      });
    }

    if (targetDirInput) {
      targetDirInput.addEventListener('input', (e) => {
        this.config.targetDir = e.target.value;
        this.updatePreview();
      });
    }

    if (brewfileModeSelect) {
      brewfileModeSelect.addEventListener('change', (e) => {
        this.config.brewfileMode = e.target.value;
        this.updatePreview();
      });
    }

    if (customPathsInput) {
      customPathsInput.addEventListener('input', (e) => {
        this.config.customPaths = e.target.value;
        this.updatePreview();
      });
    }

    if (optRedact) {
      optRedact.addEventListener('change', (e) => {
        this.config.redactSecrets = e.target.checked;
        this.updatePreview();
      });
    }

    if (optBootstrap) {
      optBootstrap.addEventListener('change', (e) => {
        this.config.includeBootstrap = e.target.checked;
        this.updatePreview();
      });
    }

    if (optGit) {
      optGit.addEventListener('change', (e) => {
        this.config.initGit = e.target.checked;
        this.updatePreview();
      });
    }

    if (previewTabs) {
      previewTabs.addEventListener('click', (e) => {
        const tabBtn = e.target.closest('.dotfiles-tab-btn');
        if (!tabBtn) return;
        this.activeTab = tabBtn.dataset.dotfilesTab;
        previewTabs.querySelectorAll('.dotfiles-tab-btn').forEach(b => {
          b.classList.toggle('active', b === tabBtn);
        });
        this.updatePreview();
      });
    }

    if (copyCodeBtn) {
      copyCodeBtn.addEventListener('click', () => {
        const codeEl = document.getElementById('dotfiles-code-preview');
        if (codeEl) {
          this.copyToClipboard(
            codeEl.textContent,
            this.lang === 'es' ? '¡Copiado al portapapeles!' : 'Copied to clipboard!'
          );
        }
      });
    }

    if (downloadBtn) {
      downloadBtn.addEventListener('click', () => {
        const script = generateDotfilesSnapshotScript(this.config, this.selectedApps, this.lang);
        this.downloadFile('snapshot-dotfiles.sh', script);
      });
    }

    if (downloadBootstrapBtn) {
      downloadBootstrapBtn.addEventListener('click', () => {
        const script = generateBootstrapScript(this.config, this.lang);
        this.downloadFile('bootstrap.sh', script);
      });
    }

    if (nativeRunBtn) {
      nativeRunBtn.addEventListener('click', () => {
        this.executeNativeSnapshot();
      });
    }

    // Install Desktop App Modal Events (Web Only)
    const installAppBtn = document.getElementById('install-app-btn');
    const closeInstallModalBtn = document.getElementById('close-install-app-modal');
    const installModalOverlay = document.getElementById('install-app-modal-overlay');
    const copyBrewCaskCmdBtn = document.getElementById('copy-brew-cask-cmd-btn');

    if (installAppBtn && installModalOverlay) {
      installAppBtn.addEventListener('click', () => {
        installModalOverlay.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
      });
    }
    if (closeInstallModalBtn && installModalOverlay) {
      closeInstallModalBtn.addEventListener('click', () => {
        installModalOverlay.classList.add('hidden');
        document.body.style.overflow = '';
      });
    }
    if (installModalOverlay) {
      installModalOverlay.addEventListener('click', (e) => {
        if (e.target === installModalOverlay) {
          installModalOverlay.classList.add('hidden');
          document.body.style.overflow = '';
        }
      });
    }
    if (copyBrewCaskCmdBtn) {
      copyBrewCaskCmdBtn.addEventListener('click', () => {
        const input = document.getElementById('brew-install-cmd-input');
        if (input) {
          input.select();
          this.copyToClipboard(
            input.value,
            this.lang === 'es' ? '¡Copiado al portapapeles!' : 'Copied to clipboard!'
          );
        }
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && installModalOverlay && !installModalOverlay.classList.contains('hidden')) {
        installModalOverlay.classList.add('hidden');
        document.body.style.overflow = '';
      }
    });
  }

  syncPresetChips() {
    const enabled = new Set(this.config.modules);
    const matches = (ids) => enabled.size === ids.length && ids.every(id => enabled.has(id));
    const recommendedIds = DOTFILE_MODULES.filter(m => m.defaultEnabled).map(m => m.id);
    const minimalIds = ['shell', 'git', 'homebrew'];
    const allIds = DOTFILE_MODULES.map(m => m.id);

    document.querySelectorAll('#dotfiles-quick-presets .dotfiles-preset-chip').forEach(chip => {
      const p = chip.dataset.dotfilesPreset;
      const active =
        (p === 'recommended' && matches(recommendedIds)) ||
        (p === 'minimal' && matches(minimalIds)) ||
        (p === 'all' && matches(allIds));
      chip.classList.toggle('active', active);
    });
  }

  renderModules() {
    const grid = document.getElementById('dotfiles-modules-grid');
    if (!grid) return;
    const isEs = this.lang === 'es';
    const enabledSet = new Set(this.config.modules);

    grid.innerHTML = DOTFILE_MODULES.map(mod => {
      const isSelected = enabledSet.has(mod.id);
      const title = isEs ? mod.title.es : mod.title.en;
      const desc = isEs ? mod.desc.es : mod.desc.en;
      const pathsHtml = mod.paths.slice(0, 3).map(p => `<span class="dotfile-path-tag">${p}</span>`).join('');
      const extraCount = mod.paths.length > 3 ? `<span class="dotfile-path-tag">+${mod.paths.length - 3}</span>` : '';

      return `
        <button type="button" class="dotfile-module-card ${isSelected ? 'selected' : ''}" data-module-id="${mod.id}" aria-pressed="${isSelected}">
          <div class="dotfile-module-top">
            <div class="dotfile-module-title-wrap">
              <span class="dotfile-module-icon">${mod.icon}</span>
              <span class="dotfile-module-title">${title}</span>
            </div>
            <span class="dotfile-module-check">${isSelected ? '✓' : ''}</span>
          </div>
          <p class="dotfile-module-desc">${desc}</p>
          <div class="dotfile-module-paths">${pathsHtml}${extraCount}</div>
        </button>
      `;
    }).join('');

    const counterEl = document.getElementById('dotfiles-module-counter');
    if (counterEl) {
      counterEl.textContent = isEs
        ? `${enabledSet.size} / ${DOTFILE_MODULES.length} activos`
        : `${enabledSet.size} / ${DOTFILE_MODULES.length} selected`;
    }

    this.syncPresetChips();

    const brewModeEl = document.getElementById('dotfiles-brewfile-mode');
    if (brewModeEl) {
      const selOpt = brewModeEl.querySelector('option[value="selection"]');
      if (selOpt) {
        const count = this.selectedApps.length;
        selOpt.textContent = isEs
          ? `Selección actual de BulkBrew (${count} apps)`
          : `Current BulkBrew selection (${count} apps)`;
      }
      brewModeEl.disabled = !enabledSet.has('homebrew');
    }
  }

  updatePreview() {
    const codeEl = document.getElementById('dotfiles-code-preview');
    const fileLabelEl = document.getElementById('dotfiles-preview-filename');
    if (!codeEl) return;

    if (this.activeTab === 'bootstrap') {
      codeEl.textContent = generateBootstrapScript(this.config, this.lang);
      if (fileLabelEl) fileLabelEl.textContent = 'bootstrap.sh';
    } else if (this.activeTab === 'guide') {
      codeEl.textContent = generateDotfilesQuickGuide(this.config, this.lang);
      if (fileLabelEl) fileLabelEl.textContent = this.lang === 'es' ? 'guía-github.sh' : 'github-guide.sh';
    } else {
      codeEl.textContent = generateDotfilesSnapshotScript(this.config, this.selectedApps, this.lang);
      if (fileLabelEl) fileLabelEl.textContent = 'snapshot-dotfiles.sh';
    }
  }

  executeNativeSnapshot() {
    const nativeBridge = this.getNativeBridge();
    if (!nativeBridge) return;

    const panel = document.getElementById('dotfiles-terminal-panel');
    const content = document.getElementById('dotfiles-terminal-output');
    if (panel) panel.classList.remove('hidden');

    if (content) {
      content.textContent = this.lang === 'es'
        ? '⚡ Ejecutando snapshot de .dotfiles directamente en tu Mac...\n\n'
        : '⚡ Running .dotfiles snapshot directly on your Mac...\n\n';
    }

    const script = generateDotfilesSnapshotScript(this.config, this.selectedApps, this.lang);
    nativeBridge.executeBrew(script);
  }

  async copyToClipboard(text, message) {
    try {
      await navigator.clipboard.writeText(text);
      this.showToast(message);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      this.showToast(message);
    }
  }

  downloadFile(filename, text) {
    const element = document.createElement('a');
    element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(text));
    element.setAttribute('download', filename);
    element.style.display = 'none';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    this.showToast(this.lang === 'es' ? `Archivo ${filename} descargado` : `${filename} downloaded`);
  }

  showToast(message) {
    if (!this.toastContainerEl) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<span class="toast-icon">✓</span><span>${message}</span>`;
    this.toastContainerEl.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      toast.style.transition = 'all 0.2s ease';
      setTimeout(() => toast.remove(), 200);
    }, 2800);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new DotfilesPage();
});
