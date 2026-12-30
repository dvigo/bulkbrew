// Dotfiles Snapshot & Bootstrap Script Generator for BulkBrew (macOS)

export const DOTFILE_MODULES = [
  {
    id: 'shell',
    icon: '🐚',
    defaultEnabled: true,
    title: { en: 'Shell & Prompt', es: 'Shell y Prompt' },
    desc: {
      en: 'Zsh, Bash, aliases, Powerlevel10k, Starship & Oh My Zsh setup',
      es: 'Zsh, Bash, aliases, Powerlevel10k, Starship y configuración Oh My Zsh'
    },
    paths: ['~/.zshrc', '~/.zprofile', '~/.bashrc', '~/.aliases', '~/.p10k.zsh', '~/.config/starship.toml']
  },
  {
    id: 'git',
    icon: '🔀',
    defaultEnabled: true,
    title: { en: 'Git & SSH Config', es: 'Git y SSH (Seguro)' },
    desc: {
      en: 'Global Git config, global ignore & sanitized ~/.ssh/config (no private keys)',
      es: 'Configuración global de Git, gitignore y ~/.ssh/config (nunca claves privadas)'
    },
    paths: ['~/.gitconfig', '~/.gitignore_global', '~/.ssh/config']
  },
  {
    id: 'editors',
    icon: '📝',
    defaultEnabled: true,
    title: { en: 'Code Editors & Extensions', es: 'Editores y Extensiones' },
    desc: {
      en: 'VS Code, Cursor (settings + extensions list), Zed & Neovim/Vim',
      es: 'VS Code, Cursor (ajustes + lista de extensiones), Zed y Neovim/Vim'
    },
    paths: ['VS Code', 'Cursor', '~/.config/zed', '~/.config/nvim', '~/.vimrc']
  },
  {
    id: 'terminals',
    icon: '⚡',
    defaultEnabled: true,
    title: { en: 'Terminals & Tmux', es: 'Terminales y Tmux' },
    desc: {
      en: 'Ghostty, Warp themes, WezTerm, Kitty, Alacritty & Tmux configs',
      es: 'Ghostty, temas de Warp, WezTerm, Kitty, Alacritty y Tmux'
    },
    paths: ['~/.config/ghostty', '~/.warp/themes', '~/.wezterm.lua', '~/.config/kitty', '~/.tmux.conf']
  },
  {
    id: 'homebrew',
    icon: '🍺',
    defaultEnabled: true,
    title: { en: 'Homebrew Bundle (Brewfile)', es: 'Homebrew Bundle (Brewfile)' },
    desc: {
      en: 'Live dump of all installed taps, formulae, casks & App Store apps',
      es: 'Volcado en vivo de todos tus taps, fórmulas, casks y apps instaladas'
    },
    paths: ['brew bundle dump --force', 'Brewfile']
  },
  {
    id: 'macos',
    icon: '',
    defaultEnabled: false,
    title: { en: 'macOS System Defaults', es: 'Preferencias de macOS' },
    desc: {
      en: 'Captures live Dock, Finder, Keyboard & Screenshot defaults into macos-defaults.sh',
      es: 'Captura ajustes actuales de Dock, Finder, Teclado y Capturas en macos-defaults.sh'
    },
    paths: ['Dock', 'Finder', 'NSGlobalDomain', 'screencapture']
  }
];

/**
 * Sanitize a user-supplied filesystem path so it cannot inject shell commands.
 * Allows safe path characters: alphanumerics, /, ~, ., _, -, and spaces.
 */
export function sanitizeShellPath(rawPath, fallback = '~/dotfiles') {
  if (!rawPath || typeof rawPath !== 'string') return fallback;
  const cleaned = rawPath
    .trim()
    .replace(/[\r\n$`"';|&<>()\\!]/g, '')
    .replace(/\.\.\//g, '');
  if (!cleaned) return fallback;
  return cleaned;
}

/**
 * Parse custom paths string (newline or comma separated) into safe relative-to-HOME paths.
 */
export function parseCustomPaths(rawInput) {
  if (!rawInput || typeof rawInput !== 'string') return [];
  const seen = new Set();
  const result = [];

  rawInput
    .split(/[\n,]+/)
    .map(raw => raw.trim())
    .filter(raw => raw && !raw.includes('..'))
    .map(item => sanitizeShellPath(item, ''))
    .filter(Boolean)
    .forEach(item => {
      // Normalize to HOME-relative path (strip leading ~/ or $HOME/)
      let rel = item.replace(/^~\/?/, '').replace(/^\$HOME\/?/, '').replace(/^\/+/, '');
      if (!rel || rel.includes('..')) return;
      // Block obviously dangerous private key / credential paths
      const lower = rel.toLowerCase();
      if (
        lower.includes('id_rsa') ||
        lower.includes('id_ed25519') ||
        lower.includes('id_ecdsa') ||
        lower.endsWith('.pem') ||
        lower.endsWith('.key') ||
        lower === '.ssh' ||
        lower === '.aws/credentials'
      ) {
        return;
      }
      if (!seen.has(rel)) {
        seen.add(rel);
        result.push(rel);
      }
    });

  return result;
}

/**
 * Safely render a bash expression for the target directory (expanding leading ~ to $HOME)
 */
function toBashHomePath(pathStr) {
  const safe = sanitizeShellPath(pathStr, '~/dotfiles');
  if (safe === '~') return '"$HOME"';
  if (safe.startsWith('~/')) {
    return `"$HOME/${safe.slice(2)}"`;
  }
  return `"${safe}"`;
}

/**
 * Generate the restore bootstrap.sh script that lives inside the user's ~/dotfiles repo
 */
export function generateBootstrapScript(config = {}, lang = 'en') {
  const isEs = lang === 'es';
  const modules = new Set(config.modules || ['shell', 'git', 'editors', 'terminals', 'homebrew']);

  const txt = isEs
    ? {
        header: 'BulkBrew Dotfiles — Script de Restauración (bootstrap.sh)',
        subtitle: 'Crea enlaces simbólicos seguros con backup automático e instala tu Brewfile',
        start: '🚀 Restaurando tus dotfiles desde',
        backupNote: '📦 Backup de archivos previos en:',
        linked: 'Enlazado:',
        brewCheck: '🍺 Comprobando Homebrew y aplicando Brewfile...',
        brewMissing: '⚠️  Homebrew no encontrado. Instalando Homebrew primero...',
        brewBundle: '📦 Instalando aplicaciones y paquetes desde Brewfile...',
        vscodeRestore: '🧩 Restaurando extensiones de VS Code...',
        cursorRestore: '🧩 Restaurando extensiones de Cursor...',
        macosRestore: ' Aplicando preferencias de macOS (macos-defaults.sh)...',
        done: '✅ ¡Restauración de dotfiles completada!',
        reload: '💡 Reinicia tu terminal o ejecuta: source ~/.zshrc'
      }
    : {
        header: 'BulkBrew Dotfiles — Restore Bootstrap Script (bootstrap.sh)',
        subtitle: 'Safely symlinks your dotfiles with automatic backups and runs Brewfile',
        start: '🚀 Restoring your dotfiles from',
        backupNote: '📦 Existing files backed up to:',
        linked: 'Linked:',
        brewCheck: '🍺 Checking Homebrew and applying Brewfile...',
        brewMissing: '⚠️  Homebrew not found. Installing Homebrew first...',
        brewBundle: '📦 Installing apps and packages from Brewfile...',
        vscodeRestore: '🧩 Restoring VS Code extensions...',
        cursorRestore: '🧩 Restoring Cursor extensions...',
        macosRestore: ' Applying macOS system defaults (macos-defaults.sh)...',
        done: '✅ Dotfiles restore completed!',
        reload: '💡 Restart your terminal or run: source ~/.zshrc'
      };

  const lines = [
    '#!/bin/bash',
    '# =============================================================================',
    `# ${txt.header}`,
    `# ${txt.subtitle}`,
    '# https://bulkbrew-amber.vercel.app',
    '# =============================================================================',
    'set -euo pipefail',
    '',
    'DOTFILES_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"',
    'BACKUP_DIR="$HOME/.dotfiles_backup/$(date +%Y%m%d_%H%M%S)"',
    'BACKUP_CREATED=0',
    '',
    `echo "${txt.start} $DOTFILES_DIR"`,
    '',
    'link_file() {',
    '  local src="$DOTFILES_DIR/$1"',
    '  local dest="$HOME/$2"',
    '  [ -e "$src" ] || return 0',
    '  mkdir -p "$(dirname "$dest")"',
    '  if [ -e "$dest" ] && [ ! -L "$dest" ]; then',
    '    mkdir -p "$BACKUP_DIR/$(dirname "$2")"',
    '    mv "$dest" "$BACKUP_DIR/$2"',
    '    BACKUP_CREATED=1',
    '  fi',
    '  ln -sfn "$src" "$dest"',
    `  echo "  ✓ ${txt.linked} ~/$2"`,
    '}',
    '',
    '# Restore all files captured under home/',
    'if [ -d "$DOTFILES_DIR/home" ]; then',
    '  while IFS= read -r -d \'\' file; do',
    '    rel="${file#$DOTFILES_DIR/home/}"',
    '    link_file "home/$rel" "$rel"',
    '  done < <(find "$DOTFILES_DIR/home" -type f -print0)',
    'fi',
    '',
    '# Restore macOS Application Support editor configs if present',
    'restore_app_support() {',
    '  local src_dir="$DOTFILES_DIR/$1"',
    '  local dest_dir="$HOME/$2"',
    '  [ -d "$src_dir" ] || return 0',
    '  mkdir -p "$dest_dir"',
    '  for fname in settings.json keybindings.json; do',
    '    if [ -f "$src_dir/$fname" ]; then',
    '      link_file "$1/$fname" "$2/$fname"',
    '    fi',
    '  done',
    '}',
    ''
  ];

  if (modules.has('editors')) {
    lines.push('restore_app_support "editors/vscode" "Library/Application Support/Code/User"');
    lines.push('restore_app_support "editors/cursor" "Library/Application Support/Cursor/User"');
    lines.push('');
  }

  if (modules.has('homebrew')) {
    lines.push('if [ -f "$DOTFILES_DIR/Brewfile" ]; then');
    lines.push(`  echo "${txt.brewCheck}"`);
    lines.push('  if [ -f "/opt/homebrew/bin/brew" ]; then eval "$(/opt/homebrew/bin/brew shellenv)"; fi');
    lines.push('  if [ -f "/usr/local/bin/brew" ]; then eval "$(/usr/local/bin/brew shellenv)"; fi');
    lines.push('  if ! command -v brew >/dev/null 2>&1; then');
    lines.push(`    echo "${txt.brewMissing}"`);
    lines.push('    /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"');
    lines.push('    if [ -f "/opt/homebrew/bin/brew" ]; then eval "$(/opt/homebrew/bin/brew shellenv)"; fi');
    lines.push('  fi');
    lines.push(`  echo "${txt.brewBundle}"`);
    lines.push('  brew bundle --file="$DOTFILES_DIR/Brewfile" || true');
    lines.push('fi');
    lines.push('');
  }

  if (modules.has('editors')) {
    lines.push('if [ -f "$DOTFILES_DIR/editors/vscode/extensions.txt" ] && command -v code >/dev/null 2>&1; then');
    lines.push(`  echo "${txt.vscodeRestore}"`);
    lines.push('  while IFS= read -r ext; do [ -n "$ext" ] && code --install-extension "$ext" || true; done < "$DOTFILES_DIR/editors/vscode/extensions.txt"');
    lines.push('fi');
    lines.push('');
    lines.push('if [ -f "$DOTFILES_DIR/editors/cursor/extensions.txt" ] && command -v cursor >/dev/null 2>&1; then');
    lines.push(`  echo "${txt.cursorRestore}"`);
    lines.push('  while IFS= read -r ext; do [ -n "$ext" ] && cursor --install-extension "$ext" || true; done < "$DOTFILES_DIR/editors/cursor/extensions.txt"');
    lines.push('fi');
    lines.push('');
  }

  if (modules.has('macos')) {
    lines.push('if [ -f "$DOTFILES_DIR/macos-defaults.sh" ]; then');
    lines.push(`  echo "${txt.macosRestore}"`);
    lines.push('  bash "$DOTFILES_DIR/macos-defaults.sh"');
    lines.push('fi');
    lines.push('');
  }

  lines.push('if [ "$BACKUP_CREATED" -eq 1 ]; then');
  lines.push(`  echo "${txt.backupNote} $BACKUP_DIR"`);
  lines.push('fi');
  lines.push(`echo ""`);
  lines.push(`echo "${txt.done}"`);
  lines.push(`echo "${txt.reload}"`);

  return lines.join('\n') + '\n';
}

/**
 * Generate the full snapshot-dotfiles.sh Bash script that inspects the user's
 * currently installed Mac configuration and builds a clean, ready-to-push dotfiles repo.
 */
export function generateDotfilesSnapshotScript(config = {}, selectedApps = [], lang = 'en') {
  const isEs = lang === 'es';
  const modules = new Set(config.modules || ['shell', 'git', 'editors', 'terminals', 'homebrew']);
  const targetDirDisplay = sanitizeShellPath(config.targetDir, '~/dotfiles');
  const targetDirExpr = toBashHomePath(targetDirDisplay);
  const redactSecrets = config.redactSecrets !== false;
  const includeBootstrap = config.includeBootstrap !== false;
  const initGit = config.initGit !== false;
  const brewfileMode = config.brewfileMode || 'live'; // 'live' | 'selection'
  const customPaths = parseCustomPaths(config.customPaths || '');

  const dateStr = new Date().toISOString().split('T')[0];

  const txt = isEs
    ? {
        title: 'BulkBrew — Generador de Snapshot de .dotfiles para macOS',
        desc: 'Captura tu configuración instalada actualmente en un repositorio limpio y seguro',
        start: '⚡ Generando snapshot de tus .dotfiles en',
        copied: 'Capturado:',
        skipped: 'No encontrado (omitido):',
        scrubbed: '🔒 Secretos/tokens potencialmente sensibles redactados en:',
        secShell: '🐚 Capturando configuración de Shell y Prompt...',
        secGit: '🔀 Capturando configuración de Git y SSH (sin claves privadas)...',
        secEditors: '📝 Capturando configuración y extensiones de Editores...',
        secTerms: '⚡ Capturando configuración de Terminales y Tmux...',
        secCustom: '📂 Capturando rutas personalizadas...',
        secBrewLive: '🍺 Generando Brewfile en vivo desde tu Homebrew instalado...',
        secBrewLiveWarn: '⚠️  Homebrew no encontrado; no se pudo generar Brewfile en vivo.',
        secBrewSel: '🍺 Escribiendo Brewfile con tu selección actual de BulkBrew...',
        secMacos: ' Capturando preferencias actuales de macOS (macos-defaults.sh)...',
        secMeta: '📄 Generando .gitignore, README.md y bootstrap.sh...',
        secGitInit: '🌿 Inicializando repositorio Git local...',
        gitDone: '✓ Repositorio Git inicializado con commit inicial.',
        summaryTitle: '🎉 ¡Snapshot de .dotfiles creado con éxito!',
        summaryDir: '📁 Carpeta:',
        summaryCount: '📦 Archivos capturados:',
        summaryNext: '👉 Próximo paso (subir a GitHub como repo privado):'
      }
    : {
        title: 'BulkBrew — macOS .dotfiles Snapshot Generator',
        desc: 'Captures your currently installed Mac configuration into a clean, safe repository',
        start: '⚡ Generating .dotfiles snapshot in',
        copied: 'Captured:',
        skipped: 'Not found (skipped):',
        scrubbed: '🔒 Scrubbed potential secrets/tokens in:',
        secShell: '🐚 Capturing Shell & Prompt configuration...',
        secGit: '🔀 Capturing Git & SSH config (private keys excluded)...',
        secEditors: '📝 Capturing Code Editor configs & extensions...',
        secTerms: '⚡ Capturing Terminal & Tmux configs...',
        secCustom: '📂 Capturing custom paths...',
        secBrewLive: '🍺 Dumping live Brewfile from your installed Homebrew packages...',
        secBrewLiveWarn: '⚠️  Homebrew not found; skipped live Brewfile dump.',
        secBrewSel: '🍺 Writing Brewfile from your current BulkBrew selection...',
        secMacos: ' Capturing current macOS preferences (macos-defaults.sh)...',
        secMeta: '📄 Generating .gitignore, README.md & bootstrap.sh...',
        secGitInit: '🌿 Initializing local Git repository...',
        gitDone: '✓ Git repository initialized with initial commit.',
        summaryTitle: '🎉 .dotfiles snapshot created successfully!',
        summaryDir: '📁 Directory:',
        summaryCount: '📦 Captured files:',
        summaryNext: '👉 Next step (push to a private GitHub repo):'
      };

  const lines = [
    '#!/bin/bash',
    '# =============================================================================',
    `# ${txt.title}`,
    `# ${txt.desc}`,
    `# ${isEs ? 'Generado con BulkBrew' : 'Generated via BulkBrew'} (https://bulkbrew-amber.vercel.app) — ${dateStr}`,
    '# =============================================================================',
    'set -euo pipefail',
    '',
    'BOLD="\\033[1m"',
    'GREEN="\\033[32m"',
    'CYAN="\\033[36m"',
    'YELLOW="\\033[33m"',
    'DIM="\\033[2m"',
    'RESET="\\033[0m"',
    '',
    `DOTFILES_DIR=${targetDirExpr}`,
    'CAPTURED_COUNT=0',
    '',
    'mkdir -p "$DOTFILES_DIR/home"',
    '',
    'echo -e "${CYAN}${BOLD}╔════════════════════════════════════════════════════════╗${RESET}"',
    'echo -e "${CYAN}${BOLD}║         BulkBrew — .dotfiles Snapshot Studio           ║${RESET}"',
    'echo -e "${CYAN}${BOLD}╚════════════════════════════════════════════════════════╝${RESET}"',
    `echo -e "\${BOLD}${txt.start} \$DOTFILES_DIR\${RESET}"`,
    'echo ""',
    '',
    isEs
      ? '# Ayudante: redactar secretos/tokens potencialmente sensibles en archivos de texto'
      : '# Helper: scrub potential secrets/tokens from copied text configs',
    'redact_secrets_if_enabled() {',
    '  local target="$1"',
    redactSecrets
      ? [
          '  [ -f "$target" ] || return 0',
          '  if grep -Eq \'(ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9_-]{20,}|AKIA[0-9A-Z]{16}|(API_KEY|ACCESS_TOKEN|AUTH_TOKEN|SECRET_KEY|PASSWORD)[[:space:]]*=[[:space:]]*[^[:space:]#]+)\' "$target" 2>/dev/null; then',
          '    perl -i -pe \'',
          '      s/ghp_[A-Za-z0-9]{20,}/REDACTED_BY_BULKBREW/g;',
          '      s/github_pat_[A-Za-z0-9_]{20,}/REDACTED_BY_BULKBREW/g;',
          '      s/sk-[A-Za-z0-9_-]{20,}/REDACTED_BY_BULKBREW/g;',
          '      s/AKIA[0-9A-Z]{16}/REDACTED_BY_BULKBREW/g;',
          '      s/((?:API_KEY|ACCESS_TOKEN|AUTH_TOKEN|SECRET_KEY|PASSWORD)\\s*=\\s*)([^\\s#]+)/$1REDACTED_BY_BULKBREW/ig;',
          '    \' "$target" 2>/dev/null || true',
          `    echo -e "  \${YELLOW}${txt.scrubbed} \${target#\$DOTFILES_DIR/}\${RESET}"`,
          '  fi'
        ].join('\n')
      : '  return 0',
    '}',
    '',
    isEs
      ? '# Ayudante: copiar archivo desde $HOME hacia $DOTFILES_DIR/home/'
      : '# Helper: copy a file from $HOME into $DOTFILES_DIR/home/',
    'capture_home_file() {',
    '  local rel="$1"',
    '  local src="$HOME/$rel"',
    '  local dest="$DOTFILES_DIR/home/$rel"',
    '  if [ -f "$src" ]; then',
    '    mkdir -p "$(dirname "$dest")"',
    '    cp -L "$src" "$dest"',
    '    redact_secrets_if_enabled "$dest"',
    '    CAPTURED_COUNT=$((CAPTURED_COUNT + 1))',
    `    echo -e "  \${GREEN}✓\${RESET} ${txt.copied} ~/\$rel"`,
    '  fi',
    '}',
    '',
    isEs
      ? '# Ayudante: copiar directorio desde $HOME hacia $DOTFILES_DIR/home/ (omitiendo cachés y claves)'
      : '# Helper: copy a directory from $HOME into $DOTFILES_DIR/home/ (skipping caches/secrets)',
    'capture_home_dir() {',
    '  local rel="$1"',
    '  local src="$HOME/$rel"',
    '  local dest="$DOTFILES_DIR/home/$rel"',
    '  if [ -d "$src" ]; then',
    '    mkdir -p "$dest"',
    '    rsync -a --exclude=".git" --exclude="node_modules" --exclude="*.log" --exclude="*.key" --exclude="*.pem" --exclude=".DS_Store" "$src/" "$dest/" 2>/dev/null || cp -R "$src/." "$dest/"',
    '    while IFS= read -r -d \'\' f; do redact_secrets_if_enabled "$f"; done < <(find "$dest" -type f -size -512k -print0)',
    '    CAPTURED_COUNT=$((CAPTURED_COUNT + 1))',
    `    echo -e "  \${GREEN}✓\${RESET} ${txt.copied} ~/\$rel/"`,
    '  fi',
    '}',
    ''
  ];

  if (modules.has('shell')) {
    lines.push(`echo -e "\${CYAN}${txt.secShell}\${RESET}"`);
    lines.push('for f in .zshrc .zprofile .zshenv .bashrc .bash_profile .aliases .exports .functions .p10k.zsh .config/starship.toml; do');
    lines.push('  capture_home_file "$f"');
    lines.push('done');
    lines.push('# Record Oh My Zsh theme & plugins metadata if installed');
    lines.push('if [ -d "$HOME/.oh-my-zsh" ] && [ -f "$HOME/.zshrc" ]; then');
    lines.push('  mkdir -p "$DOTFILES_DIR/meta"');
    lines.push('  grep -E "^(ZSH_THEME|plugins=)" "$HOME/.zshrc" > "$DOTFILES_DIR/meta/oh-my-zsh.txt" 2>/dev/null || true');
    lines.push('fi');
    lines.push('');
  }

  if (modules.has('git')) {
    lines.push(`echo -e "\${CYAN}${txt.secGit}\${RESET}"`);
    lines.push('for f in .gitconfig .gitignore_global .ssh/config; do');
    lines.push('  capture_home_file "$f"');
    lines.push('done');
    lines.push('');
  }

  if (modules.has('editors')) {
    lines.push(`echo -e "\${CYAN}${txt.secEditors}\${RESET}"`);
    lines.push('# VS Code settings & extensions');
    lines.push('VSCODE_USER="$HOME/Library/Application Support/Code/User"');
    lines.push('if [ -d "$VSCODE_USER" ]; then');
    lines.push('  mkdir -p "$DOTFILES_DIR/editors/vscode"');
    lines.push('  for f in settings.json keybindings.json; do');
    lines.push('    if [ -f "$VSCODE_USER/$f" ]; then');
    lines.push('      cp -L "$VSCODE_USER/$f" "$DOTFILES_DIR/editors/vscode/$f"');
    lines.push('      redact_secrets_if_enabled "$DOTFILES_DIR/editors/vscode/$f"');
    lines.push('      CAPTURED_COUNT=$((CAPTURED_COUNT + 1))');
    lines.push(`      echo -e "  \${GREEN}✓\${RESET} ${txt.copied} VS Code \$f"`);
    lines.push('    fi');
    lines.push('  done');
    lines.push('  if command -v code >/dev/null 2>&1; then');
    lines.push('    code --list-extensions > "$DOTFILES_DIR/editors/vscode/extensions.txt" 2>/dev/null || true');
    lines.push('    CAPTURED_COUNT=$((CAPTURED_COUNT + 1))');
    lines.push(`    echo -e "  \${GREEN}✓\${RESET} ${txt.copied} VS Code extensions.txt"`);
    lines.push('  fi');
    lines.push('fi');
    lines.push('');
    lines.push('# Cursor settings & extensions');
    lines.push('CURSOR_USER="$HOME/Library/Application Support/Cursor/User"');
    lines.push('if [ -d "$CURSOR_USER" ]; then');
    lines.push('  mkdir -p "$DOTFILES_DIR/editors/cursor"');
    lines.push('  for f in settings.json keybindings.json; do');
    lines.push('    if [ -f "$CURSOR_USER/$f" ]; then');
    lines.push('      cp -L "$CURSOR_USER/$f" "$DOTFILES_DIR/editors/cursor/$f"');
    lines.push('      redact_secrets_if_enabled "$DOTFILES_DIR/editors/cursor/$f"');
    lines.push('      CAPTURED_COUNT=$((CAPTURED_COUNT + 1))');
    lines.push(`      echo -e "  \${GREEN}✓\${RESET} ${txt.copied} Cursor \$f"`);
    lines.push('    fi');
    lines.push('  done');
    lines.push('  if command -v cursor >/dev/null 2>&1; then');
    lines.push('    cursor --list-extensions > "$DOTFILES_DIR/editors/cursor/extensions.txt" 2>/dev/null || true');
    lines.push('    CAPTURED_COUNT=$((CAPTURED_COUNT + 1))');
    lines.push(`    echo -e "  \${GREEN}✓\${RESET} ${txt.copied} Cursor extensions.txt"`);
    lines.push('  fi');
    lines.push('fi');
    lines.push('');
    lines.push('# Zed, Neovim & Vim');
    lines.push('for f in .config/zed/settings.json .config/zed/keymap.json .vimrc; do');
    lines.push('  capture_home_file "$f"');
    lines.push('done');
    lines.push('capture_home_dir ".config/nvim"');
    lines.push('');
  }

  if (modules.has('terminals')) {
    lines.push(`echo -e "\${CYAN}${txt.secTerms}\${RESET}"`);
    lines.push('for f in .config/ghostty/config .wezterm.lua .config/kitty/kitty.conf .config/alacritty/alacritty.toml .tmux.conf; do');
    lines.push('  capture_home_file "$f"');
    lines.push('done');
    lines.push('capture_home_dir ".warp/themes"');
    lines.push('');
  }

  if (customPaths.length > 0) {
    lines.push(`echo -e "\${CYAN}${txt.secCustom}\${RESET}"`);
    customPaths.forEach(rel => {
      lines.push(`if [ -d "$HOME/${rel}" ]; then capture_home_dir "${rel}"; else capture_home_file "${rel}"; fi`);
    });
    lines.push('');
  }

  if (modules.has('homebrew')) {
    if (brewfileMode === 'selection' && selectedApps.length > 0) {
      lines.push(`echo -e "\${CYAN}${txt.secBrewSel}\${RESET}"`);
      lines.push('cat << \'BULKBREW_BREWFILE_EOF\' > "$DOTFILES_DIR/Brewfile"');
      lines.push('# Brewfile — Generated via BulkBrew (https://bulkbrew-amber.vercel.app)');
      const casks = selectedApps.filter(a => a.type === 'cask');
      const formulas = selectedApps.filter(a => a.type === 'formula');
      if (casks.length > 0) lines.push('tap "homebrew/cask"');
      formulas.forEach(a => lines.push(`brew "${a.brew}"`));
      casks.forEach(a => lines.push(`cask "${a.brew}"`));
      lines.push('BULKBREW_BREWFILE_EOF');
      lines.push('CAPTURED_COUNT=$((CAPTURED_COUNT + 1))');
      lines.push(`echo -e "  \${GREEN}✓\${RESET} ${txt.copied} Brewfile (${selectedApps.length} apps)"`);
      lines.push('');
    } else {
      lines.push(`echo -e "\${CYAN}${txt.secBrewLive}\${RESET}"`);
      lines.push('if [ -f "/opt/homebrew/bin/brew" ]; then eval "$(/opt/homebrew/bin/brew shellenv)"; fi');
      lines.push('if [ -f "/usr/local/bin/brew" ]; then eval "$(/usr/local/bin/brew shellenv)"; fi');
      lines.push('if command -v brew >/dev/null 2>&1; then');
      lines.push('  brew bundle dump --force --file="$DOTFILES_DIR/Brewfile" 2>/dev/null || true');
      lines.push('  if [ -f "$DOTFILES_DIR/Brewfile" ]; then');
      lines.push('    CAPTURED_COUNT=$((CAPTURED_COUNT + 1))');
      lines.push(`    echo -e "  \${GREEN}✓\${RESET} ${txt.copied} Brewfile (\$(wc -l < "\$DOTFILES_DIR/Brewfile" | tr -d ' ') ${isEs ? 'paquetes' : 'entries'})"`);
      lines.push('  fi');
      lines.push('else');
      lines.push(`  echo -e "  \${YELLOW}${txt.secBrewLiveWarn}\${RESET}"`);
      lines.push('fi');
      lines.push('');
    }
  }

  if (modules.has('macos')) {
    lines.push(`echo -e "\${CYAN}${txt.secMacos}\${RESET}"`);
    lines.push('DOCK_AUTOHIDE=$(defaults read com.apple.dock autohide 2>/dev/null || echo "0")');
    lines.push('DOCK_AUTOHIDE_BOOL=$([ "$DOCK_AUTOHIDE" = "1" ] && echo true || echo false)');
    lines.push('DOCK_TILESIZE=$(defaults read com.apple.dock tilesize 2>/dev/null || echo "48")');
    lines.push('FINDER_HIDDEN=$(defaults read com.apple.finder AppleShowAllFiles 2>/dev/null || echo "false")');
    lines.push('FINDER_HIDDEN_BOOL=$( ([ "$FINDER_HIDDEN" = "1" ] || [ "$FINDER_HIDDEN" = "YES" ] || [ "$FINDER_HIDDEN" = "true" ]) && echo true || echo false )');
    lines.push('FINDER_EXT=$(defaults read NSGlobalDomain AppleShowAllExtensions 2>/dev/null || echo "1")');
    lines.push('FINDER_EXT_BOOL=$([ "$FINDER_EXT" = "1" ] && echo true || echo false)');
    lines.push('FINDER_PATHBAR=$(defaults read com.apple.finder ShowPathbar 2>/dev/null || echo "1")');
    lines.push('FINDER_PATHBAR_BOOL=$([ "$FINDER_PATHBAR" = "1" ] && echo true || echo false)');
    lines.push('KEY_REPEAT=$(defaults read NSGlobalDomain KeyRepeat 2>/dev/null || echo "2")');
    lines.push('INIT_KEY_REPEAT=$(defaults read NSGlobalDomain InitialKeyRepeat 2>/dev/null || echo "15")');
    lines.push('cat << MACOS_DEFAULTS_EOF > "$DOTFILES_DIR/macos-defaults.sh"');
    lines.push('#!/bin/bash');
    lines.push(`# macOS Defaults Snapshot — Captured via BulkBrew (${dateStr})`);
    lines.push('defaults write com.apple.dock autohide -bool "$DOCK_AUTOHIDE_BOOL"');
    lines.push('defaults write com.apple.dock tilesize -int "$DOCK_TILESIZE"');
    lines.push('defaults write com.apple.finder AppleShowAllFiles -bool "$FINDER_HIDDEN_BOOL"');
    lines.push('defaults write NSGlobalDomain AppleShowAllExtensions -bool "$FINDER_EXT_BOOL"');
    lines.push('defaults write com.apple.finder ShowPathbar -bool "$FINDER_PATHBAR_BOOL"');
    lines.push('defaults write NSGlobalDomain KeyRepeat -int "$KEY_REPEAT"');
    lines.push('defaults write NSGlobalDomain InitialKeyRepeat -int "$INIT_KEY_REPEAT"');
    lines.push('killall Dock Finder 2>/dev/null || true');
    lines.push('MACOS_DEFAULTS_EOF');
    lines.push('chmod +x "$DOTFILES_DIR/macos-defaults.sh"');
    lines.push('CAPTURED_COUNT=$((CAPTURED_COUNT + 1))');
    lines.push(`echo -e "  \${GREEN}✓\${RESET} ${txt.copied} macos-defaults.sh"`);
    lines.push('');
  }

  lines.push(`echo -e "\${CYAN}${txt.secMeta}\${RESET}"`);
  lines.push('# Hardened .gitignore to prevent accidentally committing secrets');
  lines.push('cat << \'BULKBREW_GITIGNORE_EOF\' > "$DOTFILES_DIR/.gitignore"');
  lines.push('.DS_Store');
  lines.push('.env');
  lines.push('.env.*');
  lines.push('*.pem');
  lines.push('*.key');
  lines.push('*.secret');
  lines.push('*id_rsa*');
  lines.push('*id_ed25519*');
  lines.push('*id_ecdsa*');
  lines.push('known_hosts');
  lines.push('BULKBREW_GITIGNORE_EOF');
  lines.push('');

  const enabledNames = DOTFILE_MODULES
    .filter(m => modules.has(m.id))
    .map(m => `- ${m.icon} **${m.title[isEs ? 'es' : 'en']}**`)
    .join('\n');

  lines.push('cat << \'BULKBREW_README_EOF\' > "$DOTFILES_DIR/README.md"');
  lines.push('# My macOS `.dotfiles`');
  lines.push('');
  lines.push('[![Generated with BulkBrew](https://img.shields.io/badge/Generated_with-BulkBrew-00E599?style=for-the-badge&logo=homebrew&logoColor=black)](https://bulkbrew-amber.vercel.app)');
  lines.push('');
  lines.push(isEs
    ? `Snapshot de configuración de macOS capturado el **${dateStr}** con [BulkBrew](https://bulkbrew-amber.vercel.app).`
    : `macOS configuration snapshot captured on **${dateStr}** with [BulkBrew](https://bulkbrew-amber.vercel.app).`);
  lines.push('');
  lines.push(isEs ? '## Qué incluye' : '## What\'s Included');
  lines.push(enabledNames || '- Custom configuration');
  lines.push('');
  lines.push(isEs ? '## Restaurar en un Mac nuevo' : '## Restore on a New Mac');
  lines.push('```bash');
  lines.push(`git clone <your-dotfiles-repo-url> ${targetDirDisplay}`);
  lines.push(`cd ${targetDirDisplay}`);
  lines.push('./bootstrap.sh');
  lines.push('```');
  lines.push('BULKBREW_README_EOF');
  lines.push('');

  if (includeBootstrap) {
    const bootstrapBody = generateBootstrapScript(config, lang).trimEnd();
    lines.push('cat << \'BULKBREW_BOOTSTRAP_EOF\' > "$DOTFILES_DIR/bootstrap.sh"');
    lines.push(bootstrapBody);
    lines.push('BULKBREW_BOOTSTRAP_EOF');
    lines.push('chmod +x "$DOTFILES_DIR/bootstrap.sh"');
    lines.push('');
  }

  if (initGit) {
    lines.push(`echo -e "\${CYAN}${txt.secGitInit}\${RESET}"`);
    lines.push('if command -v git >/dev/null 2>&1; then');
    lines.push('  if [ ! -d "$DOTFILES_DIR/.git" ]; then');
    lines.push('    git -C "$DOTFILES_DIR" init -b main >/dev/null 2>&1 || git -C "$DOTFILES_DIR" init >/dev/null 2>&1');
    lines.push('  fi');
    lines.push('  git -C "$DOTFILES_DIR" add -A');
    lines.push('  if ! git -C "$DOTFILES_DIR" diff --cached --quiet 2>/dev/null; then');
    lines.push(`    git -C "$DOTFILES_DIR" commit -m "chore: dotfiles snapshot (${dateStr}) via BulkBrew" >/dev/null 2>&1 || true`);
    lines.push('  fi');
    lines.push(`  echo -e "  \${GREEN}${txt.gitDone}\${RESET}"`);
    lines.push('fi');
    lines.push('');
  }

  lines.push('echo ""');
  lines.push(`echo -e "\${GREEN}\${BOLD}${txt.summaryTitle}\${RESET}"`);
  lines.push(`echo -e "  ${txt.summaryDir} \${BOLD}\$DOTFILES_DIR\${RESET}"`);
  lines.push(`echo -e "  ${txt.summaryCount} \${BOLD}\$CAPTURED_COUNT\${RESET}"`);
  lines.push('echo ""');
  lines.push(`echo -e "\${DIM}${txt.summaryNext}\${RESET}"`);
  lines.push(`echo "  cd ${targetDirDisplay} && gh repo create dotfiles --private --source=. --push"`);

  return lines.join('\n') + '\n';
}

/**
 * Generate quick GitHub publish / Terminal usage snippet
 */
export function generateDotfilesQuickGuide(config = {}, lang = 'en') {
  const isEs = lang === 'es';
  const targetDirDisplay = sanitizeShellPath(config.targetDir, '~/dotfiles');

  if (isEs) {
    return [
      '# 1. Ejecuta el script descargado para capturar tu configuración actual:',
      'chmod +x ~/Downloads/snapshot-dotfiles.sh && ~/Downloads/snapshot-dotfiles.sh',
      '',
      '# 2. Revisa los archivos capturados antes de subirlos:',
      `cd ${targetDirDisplay} && ls -la`,
      '',
      '# 3. Súbelo a un repositorio PRIVADO en GitHub (recomendado):',
      'gh repo create dotfiles --private --source=. --push',
      '',
      '# 4. En cualquier Mac nuevo, restaura todo en 1 comando:',
      `git clone https://github.com/<tu-usuario>/dotfiles.git ${targetDirDisplay} && ${targetDirDisplay}/bootstrap.sh`
    ].join('\n');
  }

  return [
    '# 1. Run the downloaded script to snapshot your current Mac config:',
    'chmod +x ~/Downloads/snapshot-dotfiles.sh && ~/Downloads/snapshot-dotfiles.sh',
    '',
    '# 2. Review captured files before pushing:',
    `cd ${targetDirDisplay} && ls -la`,
    '',
    '# 3. Push to a PRIVATE GitHub repository (recommended):',
    'gh repo create dotfiles --private --source=. --push',
    '',
    '# 4. On any new Mac, restore everything in 1 command:',
    `git clone https://github.com/<your-username>/dotfiles.git ${targetDirDisplay} && ${targetDirDisplay}/bootstrap.sh`
  ].join('\n');
}
