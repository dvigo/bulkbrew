# 🍺 BulkBrew — Bulk App Installer & Uninstaller for macOS

> **The free, open-source Ninite for macOS.** Visually select Mac apps & developer tools from **11,000+ Homebrew packages**, then generate one-line Terminal commands, official `Brewfile`s, or automated Bash scripts — or run everything in 1 click with the **native macOS desktop app**.

<p align="center">
  <a href="https://bulkbrew-amber.vercel.app"><img src="https://img.shields.io/badge/Live_Web_App-BulkBrew_Web-0EA5E9?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Web App"></a>
  <a href="https://github.com/dvigo/bulkbrew/releases/latest"><img src="https://img.shields.io/github/v/release/dvigo/bulkbrew?style=for-the-badge&color=22C55E&label=Desktop%20App" alt="Latest Release"></a>
  <a href="https://brew.sh"><img src="https://img.shields.io/badge/Homebrew-11%2C000%2B_Packages-FBBF24?style=for-the-badge&logo=homebrew&logoColor=black" alt="Homebrew"></a>
  <a href="https://apple.com"><img src="https://img.shields.io/badge/macOS-Apple_Silicon_%26_Intel-000000?style=for-the-badge&logo=apple&logoColor=white" alt="macOS"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-00E599?style=for-the-badge" alt="MIT License"></a>
</p>

<p align="center">
  <a href="https://bulkbrew-amber.vercel.app"><strong>🚀 Launch Web App (EN)</strong></a> &nbsp;·&nbsp;
  <a href="https://bulkbrew-amber.vercel.app/es"><strong>🇪🇸 Abrir Web App (ES)</strong></a> &nbsp;·&nbsp;
  <a href="https://bulkbrew-amber.vercel.app/dotfiles"><strong>⚙️ .dotfiles Generator</strong></a> &nbsp;·&nbsp;
  <a href="https://bulkbrew-amber.vercel.app/ninite-for-mac"><strong>⚡ Ninite for Mac</strong></a> &nbsp;·&nbsp;
  <a href="https://bulkbrew-amber.vercel.app/brewfile-generator"><strong>📦 Brewfile Generator</strong></a> &nbsp;·&nbsp;
  <a href="https://bulkbrew-amber.vercel.app/new-mac-setup"><strong>💻 New Mac Setup</strong></a>
</p>

<p align="center">
  <a href="https://bulkbrew-amber.vercel.app">
    <img src="assets/preview.jpg" alt="BulkBrew Live Web App — Visual macOS Bulk App Installer" width="100%">
  </a>
</p>

## 📸 Screenshots

<table>
  <tr>
    <td width="50%"><img src="assets/preview.jpg" alt="BulkBrew Visual App Catalog and 1-Click Presets" width="100%"></td>
    <td width="50%"><img src="assets/showcase-export.jpg" alt="BulkBrew Multi-Format Exporter (Brewfile, One-Liner, Bash)" width="100%"></td>
  </tr>
  <tr>
    <td align="center"><strong>Visual Catalog, Presets &amp; 11,000+ Homebrew Search</strong></td>
    <td align="center"><strong>Multi-Format Export (One-Liner, Brewfile &amp; <code>install.sh</code>)</strong></td>
  </tr>
  <tr>
    <td width="50%"><img src="assets/showcase-uninstall.jpg" alt="BulkBrew Bulk Uninstall Mode with Deep Clean (--zap)" width="100%"></td>
    <td width="50%"><img src="assets/showcase-share.jpg" alt="BulkBrew Share Your Setup for 1-Link Team Onboarding" width="100%"></td>
  </tr>
  <tr>
    <td align="center"><strong>Bulk Uninstall Mode &amp; Deep Clean (<code>--zap</code>)</strong></td>
    <td align="center"><strong>1-Link Team Onboarding &amp; Stateless Setup Sharing (<code>?apps=...</code>)</strong></td>
  </tr>
</table>

---

## ✨ Key Features

- ⚡ **3-Pane macOS Workbench & Original App Icons**: Browse by category on the left, pick curated apps with authentic local macOS icons in the center, and manage your live stack & terminal output on the right — zero scrolling fatigue.
- 🌐 **Universal Homebrew Search (11,000+ Packages)**: Press `⌘K` to search Homebrew's official API (`formulae.brew.sh`) and add **any** `cask` or `formula` instantly.
- 🚀 **1-Click Starter Stacks**: Ready-made bundles for *Full-Stack Dev*, *DevOps & Cloud*, *Designer / Creative*, *Mac Power User*, and *Minimalist Essential*.
- 💻 **Native macOS Desktop App**: Execute installations and uninstallations directly with live terminal output — no manual copy-paste required.
- 🗑️ **Bulk Uninstall Mode (`--zap`)**: Switch from Install Mode to Uninstall Mode to remove multiple apps cleanly, including leftover preferences and caches with `--zap`.
- 📥 **Detect & Import Installed Apps**: Paste `brew list --cask | pbcopy` to highlight your current Mac setup, share it, or bulk-clean old apps.
- 📦 **Multi-Format Export Engine (EN & ES)**:
  - **Terminal One-Liner**: Copy and paste straight into macOS Terminal.
  - **Official `Brewfile`**: Standard Homebrew Bundle format (`brew bundle`).
  - **Standalone Bash Script (`install.sh` / `uninstall.sh`)**: Checks and installs Homebrew automatically if missing, localized in English or Spanish, with optional `brew cleanup` and `brew upgrade`.
- ⚙️ **`.dotfiles` Snapshot Studio (`/dotfiles`)**: Capture your currently installed shell, Git, SSH config, VS Code/Cursor/Zed/Neovim settings & extensions, terminal themes, live `Brewfile`, and macOS `defaults` into a clean, secret-scrubbed `~/dotfiles` repo with a 1-command `bootstrap.sh` restorer — or execute directly in 1 click inside BulkBrew Desktop. See the full **[DOTFILES.md tutorial](DOTFILES.md)**.
- 🔗 **Shareable Setup URLs & Dotfiles README Badge**: Share team onboarding stacks via URL (`?apps=...`) or copy a 1-click Markdown badge for your GitHub `dotfiles` README.
- 🌍 **Bilingual & Privacy-First**: Available in English and Spanish, Light & Dark themes, zero cookies, zero accounts required.

---

## ⚙️ `.dotfiles` Snapshot Studio (`/dotfiles`)

Want to back up your **entire currently installed Mac configuration** — not just your Homebrew apps? Open **[https://bulkbrew-amber.vercel.app/dotfiles](https://bulkbrew-amber.vercel.app/dotfiles)** (or click **`.dotfiles`** in the top navbar):

1. **Pick what to capture**: Shell & Prompt (`.zshrc`, Starship, p10k, Oh My Zsh), Git & safe `~/.ssh/config`, Code Editors (VS Code, Cursor + `extensions.txt`, Zed, Neovim), Terminals (Ghostty, Warp, WezTerm, Kitty, Tmux), live `Brewfile` dump, macOS `defaults`, plus any custom paths.
2. **Run locally (or 1-click in BulkBrew Desktop)**: Generates `snapshot-dotfiles.sh`, automatically redacts common tokens/secrets (`ghp_`, `sk-`, `API_KEY=`, etc.), strictly excludes SSH private keys, and creates a ready-to-push `~/dotfiles` Git repo with `bootstrap.sh`, `.gitignore`, and `README.md`.
3. **Restore on any new Mac**: Clone your private dotfiles repo and run `./bootstrap.sh` (automatically backs up existing files to `~/.dotfiles_backup/` before symlinking).

📖 **Read the full step-by-step guide, directory tree & security model in [DOTFILES.md](DOTFILES.md).**

---

## 🏷️ Add a BulkBrew Badge to Your `dotfiles` README

Pick your favorite apps in BulkBrew, click **Share → Copy Badge**, and paste it into your GitHub `dotfiles` repository so anyone (or your future self on a fresh Mac) can install your exact stack in 1 click:

```markdown
[![Install my Mac setup with BulkBrew](https://img.shields.io/badge/Setup_my_Mac-BulkBrew-00E599?style=for-the-badge&logo=homebrew&logoColor=black)](https://bulkbrew-amber.vercel.app/?apps=visual-studio-code,google-chrome,iterm2,docker,postman,slack,git,node,python)
```

---

## 💻 Install the Desktop App (macOS)

### Option 1: Install via Homebrew (Recommended)
```bash
brew tap dvigo/bulkbrew https://github.com/dvigo/bulkbrew && brew install --cask --force bulkbrew
```

### Option 2: Direct `.dmg` Download
Download the latest release from [GitHub Releases](https://github.com/dvigo/bulkbrew/releases/latest).

> **macOS Gatekeeper Note:** If you install from the direct `.dmg`, run `xattr -cr /Applications/BulkBrew.app` in Terminal or Right-Click → Open on first launch.

---

## 🌐 Use the Web App (No Install Needed)

Open **[https://bulkbrew-amber.vercel.app](https://bulkbrew-amber.vercel.app)** directly in any browser:

1. **Select Applications**: Pick from curated categories, apply a 1-click preset, or search 11,000+ Homebrew packages.
2. **Choose Mode**: Use **Install Mode** for a fresh Mac or **Uninstall Mode** to clean up apps.
3. **Export Your Installer**: Click **"Get Installer"** to copy the one-liner, download a `Brewfile`, or download `install.sh`.
4. **Run in Terminal**:
   ```bash
   chmod +x install.sh && ./install.sh
   ```

---

## 🛠️ Run Locally from Source

BulkBrew is built with zero-dependency vanilla HTML, CSS, and ES6 modules — no build step required:

```bash
git clone https://github.com/dvigo/bulkbrew.git
cd bulkbrew
python3 -m http.server 8080
```
Then visit `http://localhost:8080`.

---

## 📄 Example Generated `install.sh` Output

```bash
#!/bin/bash
# =============================================================================
# BulkBrew — Automated Installation Script for macOS
# Generated at: https://bulkbrew-amber.vercel.app
# =============================================================================

# 1. Verify Homebrew Installation
if ! command -v brew &> /dev/null; then
  echo "Homebrew not found. Installing Homebrew..."
  /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
fi

# 2. Install CLI Formulas
brew install "git" "node" "python"

# 3. Install macOS Cask Applications
brew install --cask "google-chrome" "visual-studio-code" "docker" "slack"

# 4. Cleanup Temp Cache
brew cleanup
```

---

## 📁 Repository Structure

```
.
├── index.html               # Main BulkBrew web application (English)
├── dotfiles.html            # Dedicated /dotfiles Snapshot Studio page (English)
├── docs.html                # User documentation & Homebrew guide (English)
├── privacy.html             # Cookie-free privacy policy (English)
├── ninite-for-mac.html      # Dedicated SEO guide: Ninite alternative for macOS
├── brewfile-generator.html  # Dedicated SEO guide: Visual Brewfile generator
├── new-mac-setup.html       # Dedicated SEO guide: New Mac setup checklist
├── es/                      # Spanish localized pages (index, dotfiles, docs, privacy)
├── styles.css               # macOS dark/light glassmorphism stylesheet
├── docs.css                 # Documentation & SEO guides stylesheet
├── Casks/bulkbrew.rb         # Homebrew Cask formula for Desktop App
├── .github/
│   ├── ISSUE_TEMPLATE/      # App request, Stack request & Bug report forms
│   └── workflows/           # GitHub Pages automated deployment workflow
├── assets/
│   ├── icons/               # 38 authentic local macOS app & CLI icons
│   ├── preview.jpg          # Main showcase & Open Graph preview
│   ├── social-preview.png   # 1280x640 GitHub Social Preview banner
│   └── showcase-*.jpg       # Export, Uninstall (--zap) & Share screenshots
├── DOTFILES.md              # Full .dotfiles Snapshot Studio tutorial & security guide
├── LICENSE                  # MIT License
├── robots.txt               # Search engine crawl rules
├── sitemap.xml              # Bilingual & SEO pages sitemap
├── js/
│   ├── app.js               # Core application controller & Homebrew API search
│   ├── dotfiles-page.js     # Dedicated /dotfiles route controller (Web + Desktop)
│   ├── theme.js             # Light / Dark mode switcher
│   ├── i18n/translations.js # English & Spanish translations
│   ├── data/
│   │   ├── apps.js          # Curated catalog of macOS apps & CLI tools
│   │   ├── presets.js       # 1-click developer & power-user presets
│   │   └── icons.js         # Vector SVG icon dictionary
│   └── utils/
│       ├── generator.js     # One-liner, Brewfile, and install/uninstall script generator
│       └── dotfiles.js      # .dotfiles snapshot, secret redaction & bootstrap.sh generator
└── README.md
```

---

## 🤝 Contributing

Contributions are welcome! Feel free to open an issue or submit a pull request to suggest new curated apps, presets, translations, or features.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📜 License

Distributed under the **MIT License**.
