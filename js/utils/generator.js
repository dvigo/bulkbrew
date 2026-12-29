// Script, Brewfile, and Command Generator for BulkBrew (Homebrew Casks & Formulas)

/**
 * Generates a clean single-line or multi-line terminal command
 */
export function generateOneLiner(selectedApps, lang = 'en') {
  if (!selectedApps || selectedApps.length === 0) {
    return lang === 'es'
      ? '# Selecciona al menos una aplicación para generar el comando'
      : '# Select at least one app to generate the command';
  }

  const casks = selectedApps.filter(app => app.type === 'cask').map(app => app.brew);
  const formulas = selectedApps.filter(app => app.type === 'formula').map(app => app.brew);

  const parts = [];
  if (casks.length > 0) {
    parts.push(`brew install --cask ${casks.join(' ')}`);
  }
  if (formulas.length > 0) {
    parts.push(`brew install ${formulas.join(' ')}`);
  }

  return parts.join(' && ');
}

/**
 * Generates an official bulk uninstall command for Homebrew Casks & Formulas
 */
export function generateUninstallOneLiner(selectedApps, zap = false, lang = 'en') {
  if (!selectedApps || selectedApps.length === 0) {
    return lang === 'es'
      ? '# Selecciona al menos una aplicación para desinstalar'
      : '# Select at least one app to uninstall';
  }

  const casks = selectedApps.filter(app => app.type === 'cask').map(app => app.brew);
  const formulas = selectedApps.filter(app => app.type === 'formula').map(app => app.brew);

  const parts = [];
  const zapFlag = zap ? '--zap ' : '';

  if (casks.length > 0) {
    parts.push(`brew uninstall --cask ${zapFlag}${casks.join(' ')}`);
  }
  if (formulas.length > 0) {
    parts.push(`brew uninstall ${formulas.join(' ')}`);
  }

  return parts.join(' && ');
}

/**
 * Generates an executable Bash uninstallation script (uninstall.sh)
 */
export function generateUninstallScript(selectedApps, optZap = false, lang = 'en') {
  const isEs = lang === 'es';
  if (!selectedApps || selectedApps.length === 0) {
    return isEs
      ? '#!/bin/bash\necho "No hay aplicaciones seleccionadas para desinstalar."\nexit 0\n'
      : '#!/bin/bash\necho "No apps selected for uninstallation."\nexit 0\n';
  }

  const casks = selectedApps.filter(app => app.type === 'cask').map(app => app.brew);
  const formulas = selectedApps.filter(app => app.type === 'formula').map(app => app.brew);
  const zapFlag = optZap ? '--zap ' : '';

  const lines = [
    '#!/bin/bash',
    '# =============================================================================',
    isEs ? '# BulkBrew — Script de Desinstalación Masiva para macOS' : '# BulkBrew — Bulk Uninstallation Script for macOS',
    isEs ? '# Generado con BulkBrew (https://bulkbrew-amber.vercel.app)' : '# Generated via BulkBrew (https://bulkbrew-amber.vercel.app)',
    `# ${isEs ? 'Fecha' : 'Date'}: ${new Date().toISOString().split('T')[0]}`,
    '# =============================================================================',
    '',
    'set -e',
    '',
    isEs
      ? 'echo "🗑️ Iniciando desinstalación masiva con BulkBrew..."'
      : 'echo "🗑️ Starting BulkBrew bulk uninstallation..."',
    ''
  ];

  if (casks.length > 0) {
    lines.push(isEs ? '# Desinstalar aplicaciones Cask' : '# Uninstall Cask Applications');
    lines.push(isEs ? `echo "Desinstalando casks: ${casks.join(', ')}..."` : `echo "Uninstalling casks: ${casks.join(', ')}..."`);
    lines.push(`brew uninstall --cask ${zapFlag}${casks.join(' ')} || true`);
    lines.push('');
  }

  if (formulas.length > 0) {
    lines.push(isEs ? '# Desinstalar paquetes Formula' : '# Uninstall Formula Packages');
    lines.push(isEs ? `echo "Desinstalando fórmulas: ${formulas.join(', ')}..."` : `echo "Uninstalling formulas: ${formulas.join(', ')}..."`);
    lines.push(`brew uninstall ${formulas.join(' ')} || true`);
    lines.push('');
  }

  lines.push(isEs ? '# Limpiar caché de Homebrew' : '# Run Homebrew cleanup');
  lines.push(isEs ? 'echo "Ejecutando brew cleanup..."' : 'echo "Running brew cleanup..."');
  lines.push('brew cleanup || true');
  lines.push('');
  lines.push(isEs
    ? 'echo "✅ ¡Desinstalación de BulkBrew completada con éxito!"'
    : 'echo "✅ BulkBrew uninstallation completed successfully!"');

  return lines.join('\n');
}

/**
 * Generates an official Brewfile format
 */
export function generateBrewfile(selectedApps, lang = 'en') {
  const isEs = lang === 'es';
  if (!selectedApps || selectedApps.length === 0) {
    return isEs
      ? '# Brewfile generado con BulkBrew (https://bulkbrew-amber.vercel.app)\n# Ninguna aplicación seleccionada'
      : '# Brewfile generated with BulkBrew (https://bulkbrew-amber.vercel.app)\n# No apps selected';
  }

  const casks = selectedApps.filter(app => app.type === 'cask');
  const formulas = selectedApps.filter(app => app.type === 'formula');

  const lines = [
    '# =============================================================================',
    isEs
      ? '# Brewfile — Generado con BulkBrew (https://bulkbrew-amber.vercel.app)'
      : '# Brewfile — Generated with BulkBrew (https://bulkbrew-amber.vercel.app)',
    `# ${isEs ? 'Fecha' : 'Date'}: ${new Date().toISOString().split('T')[0]}`,
    '# =============================================================================',
    '',
    isEs ? '# Taps principales' : '# Core Taps'
  ];

  if (casks.length > 0) {
    lines.push('tap "homebrew/cask"');
  }

  if (formulas.length > 0) {
    lines.push(isEs ? '\n# Formulas (Herramientas CLI y Runtimes)' : '\n# Formulas (CLI Tools & Runtimes)');
    formulas.forEach(app => {
      lines.push(`brew "${app.brew}"`);
    });
  }

  if (casks.length > 0) {
    lines.push(isEs ? '\n# Casks (Aplicaciones macOS)' : '\n# Casks (macOS Applications)');
    casks.forEach(app => {
      lines.push(`cask "${app.brew}"`);
    });
  }

  lines.push('');
  return lines.join('\n');
}

/**
 * Generates an interactive install.sh Bash script (localized to EN or ES)
 */
export function generateInstallScript(selectedApps, options = {}, lang = 'en') {
  const isEs = lang === 'es';
  const {
    autoBrew = true,
    cleanup = true,
    upgrade = false
  } = options;

  if (!selectedApps || selectedApps.length === 0) {
    return isEs
      ? '#!/bin/bash\necho "No hay aplicaciones seleccionadas para instalar."'
      : '#!/bin/bash\necho "No applications selected for installation."';
  }

  const casks = selectedApps.filter(app => app.type === 'cask');
  const formulas = selectedApps.filter(app => app.type === 'formula');

  const txt = isEs
    ? {
        title: 'BulkBrew — Script de Instalación Automatizada para macOS',
        genAt: 'Generado en',
        count: 'Aplicaciones a instalar',
        colors: 'Colores para mensajes en la terminal',
        start: 'Iniciando proceso de instalación masiva con BulkBrew...',
        loadEnv: 'Cargar entorno de Homebrew si existe',
        checkBrew: '1. Verificar si Homebrew está instalado',
        missingBrew: '⚠️  Homebrew no está instalado. Instalando Homebrew primero...',
        brewReady: '✓ Homebrew está listo.',
        brewAssumed: '# Homebrew preinstalado asumido',
        updating: '🔄 Actualizando catálogo de Homebrew...',
        upgrading: '🆙 Actualizando paquetes existentes...',
        formulasTitle: '2. Instalación de Formulas (CLI Tools & Runtimes)',
        installingCli: `📦 Instalando herramientas de consola (${formulas.length})...`,
        alreadyInstalled: 'ya está instalado.',
        installing: 'Instalando',
        installErr: 'Error al instalar',
        casksTitle: '3. Instalación de Casks (Aplicaciones macOS)',
        installingGui: `🖥️  Instalando aplicaciones GUI (${casks.length})...`,
        cleanupTitle: '4. Limpieza de archivos temporales',
        cleaning: '🧹 Limpiando caché de instalación...',
        done: '🎉 ¡Proceso de BulkBrew completado con éxito!',
        doneSub: 'Todas las aplicaciones seleccionadas han sido procesadas.'
      }
    : {
        title: 'BulkBrew — Automated Installation Script for macOS',
        genAt: 'Generated at',
        count: 'Applications to install',
        colors: 'Terminal output colors',
        start: 'Starting BulkBrew bulk installation...',
        loadEnv: 'Load Homebrew environment if available',
        checkBrew: '1. Check if Homebrew is installed',
        missingBrew: '⚠️  Homebrew not found. Installing Homebrew first...',
        brewReady: '✓ Homebrew is ready.',
        brewAssumed: '# Pre-installed Homebrew assumed',
        updating: '🔄 Updating Homebrew catalog...',
        upgrading: '🆙 Upgrading existing packages...',
        formulasTitle: '2. Install Formulas (CLI Tools & Runtimes)',
        installingCli: `📦 Installing CLI tools (${formulas.length})...`,
        alreadyInstalled: 'is already installed.',
        installing: 'Installing',
        installErr: 'Failed to install',
        casksTitle: '3. Install Casks (macOS Applications)',
        installingGui: `🖥️  Installing GUI applications (${casks.length})...`,
        cleanupTitle: '4. Cleanup temporary files',
        cleaning: '🧹 Running brew cleanup...',
        done: '🎉 BulkBrew installation completed successfully!',
        doneSub: 'All selected applications have been processed.'
      };

  return `#!/bin/bash
# =============================================================================
# ${txt.title}
# ${txt.genAt}: https://bulkbrew-amber.vercel.app
# ${txt.count}: ${selectedApps.length}
# =============================================================================

# ${txt.colors}
BOLD="\\033[1m"
CYAN="\\033[36m"
GREEN="\\033[32m"
YELLOW="\\033[33m"
RED="\\033[31m"
RESET="\\033[0m"

echo -e "\${CYAN}\${BOLD}"
cat << 'EOF'
  ____        _ _    ____                    
 | __ ) _   _| | | _| __ ) _ __ _____      __
 |  _ \\| | | | | |/ /  _ \\| '__/ _ \\ \\ /\\ / /
 | |_) | |_| | |   <| |_) | | |  __/\\ V  V / 
 |____/ \\__,_|_|_|\\_\\____/|_|  \\___| \\_/\\_/  
EOF
echo -e "\${RESET}"
echo -e "\${BOLD}${txt.start}\${RESET}\\n"

# ${txt.loadEnv}
if [ -f "/opt/homebrew/bin/brew" ]; then
  eval "$(/opt/homebrew/bin/brew shellenv)"
elif [ -f "/usr/local/bin/brew" ]; then
  eval "$(/usr/local/bin/brew shellenv)"
fi

${autoBrew ? `# ${txt.checkBrew}
if ! command -v brew >/dev/null 2>&1; then
  echo -e "\${YELLOW}${txt.missingBrew}\${RESET}"
  /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
  if [ -f "/opt/homebrew/bin/brew" ]; then
    eval "$(/opt/homebrew/bin/brew shellenv)"
  elif [ -f "/usr/local/bin/brew" ]; then
    eval "$(/usr/local/bin/brew shellenv)"
  fi
else
  echo -e "\${GREEN}${txt.brewReady}\${RESET}"
fi` : txt.brewAssumed}

echo -e "\\n\${CYAN}${txt.updating}\${RESET}"
brew update || true

${upgrade ? `echo -e "\\n\${CYAN}${txt.upgrading}\${RESET}"
brew upgrade || true
` : ''}
${formulas.length > 0 ? `# ${txt.formulasTitle}
echo -e "\\n\${CYAN}${txt.installingCli}\${RESET}"
FORMULAS=(${formulas.map(a => `"${a.brew}"`).join(' ')})

for formula in "\${FORMULAS[@]}"; do
  if brew list "$formula" >/dev/null 2>&1; then
    echo -e "  \${YELLOW}➜ $formula ${txt.alreadyInstalled}\${RESET}"
  else
    echo -e "  \${GREEN}➜ ${txt.installing} $formula...\${RESET}"
    brew install "$formula" || echo -e "  \${RED}❌ ${txt.installErr} $formula\${RESET}"
  fi
done
` : ''}
${casks.length > 0 ? `# ${txt.casksTitle}
echo -e "\\n\${CYAN}${txt.installingGui}\${RESET}"
CASKS=(${casks.map(a => `"${a.brew}"`).join(' ')})

for cask in "\${CASKS[@]}"; do
  if brew list --cask "$cask" >/dev/null 2>&1; then
    echo -e "  \${YELLOW}➜ $cask ${txt.alreadyInstalled}\${RESET}"
  else
    echo -e "  \${GREEN}➜ ${txt.installing} $cask...\${RESET}"
    brew install --cask "$cask" || echo -e "  \${RED}❌ ${txt.installErr} $cask\${RESET}"
  fi
done
` : ''}
${cleanup ? `# ${txt.cleanupTitle}
echo -e "\\n\${CYAN}${txt.cleaning}\${RESET}"
brew cleanup || true
` : ''}
echo -e "\\n\${GREEN}\${BOLD}${txt.done}\${RESET}"
echo -e "${txt.doneSub}\\n"
`;
}
