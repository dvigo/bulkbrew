# ⚙️ BulkBrew `.dotfiles` Snapshot Studio — Tutorial & Guide

> **Turn your current Mac setup into a clean, secret-scrubbed, GitHub-ready `.dotfiles` repository in under a minute — and restore it on any new Mac in one command.**

- 🌐 **Live Tool (English):** https://bulkbrew-amber.vercel.app/dotfiles
- 🇪🇸 **Herramienta en Vivo (Español):** https://bulkbrew-amber.vercel.app/es/dotfiles

---

## 📖 What Are `.dotfiles` and What Does BulkBrew Do?

Your Mac's developer environment is made up of hidden configuration files (`.zshrc`, `.gitconfig`, `~/.config/zed/settings.json`, etc.), installed Homebrew packages (`Brewfile`), editor extensions, and macOS preferences.

Normally, creating and maintaining a `dotfiles` repository by hand means hunting down dozens of paths across `~`, `~/Library/Application Support`, and `~/.config`, worrying about accidentally leaking API tokens or SSH private keys, and writing a symlink restore script from scratch.

**BulkBrew `/dotfiles` automates the entire lifecycle 100% locally on your Mac:**

1. **Snapshot (`snapshot-dotfiles.sh`)**: Reads only the config modules you enable, copies existing files into `~/dotfiles` (skipping anything not installed), dumps your live Homebrew `Brewfile` and VS Code/Cursor extensions, scrubs common tokens/secrets, and initializes a ready-to-push Git repo.
2. **Restore (`bootstrap.sh`)**: Generated automatically inside `~/dotfiles`. On a fresh Mac, running `./bootstrap.sh` backs up any pre-existing files into `~/.dotfiles_backup/<timestamp>`, creates symlinks for all your configs, installs Homebrew + runs `brew bundle`, restores VS Code/Cursor extensions, and optionally applies `macos-defaults.sh`.

---

## 🧩 What Each Module Captures

You can pick a quick preset (**Recommended (5)**, **Minimal**, or **Everything (6)**) or toggle individual modules:

| Module | Default | Captured Paths & Commands |
| :--- | :---: | :--- |
| **🐚 Shell & Prompt** | ✅ | `~/.zshrc`, `~/.zprofile`, `~/.zshenv`, `~/.bashrc`, `~/.bash_profile`, `~/.aliases`, `~/.exports`, `~/.functions`, `~/.p10k.zsh`, `~/.config/starship.toml`, plus Oh My Zsh active theme & plugins metadata (`meta/oh-my-zsh.txt`). |
| **🔀 Git & SSH Config** | ✅ | `~/.gitconfig`, `~/.gitignore_global`, and `~/.ssh/config`. **Private SSH keys (`id_*`, `*.pem`, `*.key`) and `known_hosts` are strictly excluded.** |
| **📝 Code Editors & Extensions** | ✅ | **VS Code** & **Cursor** (`settings.json`, `keybindings.json`, plus live `code --list-extensions` / `cursor --list-extensions` → `extensions.txt`), **Zed** (`~/.config/zed/settings.json`, `keymap.json`), **Neovim** (`~/.config/nvim/`), and **Vim** (`~/.vimrc`). |
| **⚡ Terminals & Tmux** | ✅ | **Ghostty** (`~/.config/ghostty/config`), **Warp** (`~/.warp/themes/`), **WezTerm** (`~/.wezterm.lua`), **Kitty** (`~/.config/kitty/kitty.conf`), **Alacritty** (`~/.config/alacritty/alacritty.toml`), and **Tmux** (`~/.tmux.conf`). |
| **🍺 Homebrew Bundle (`Brewfile`)** | ✅ | Two modes:<br>• **Live installed Mac packages** *(default)*: runs `brew bundle dump --force` to capture every tap, formula, cask, and App Store app currently installed.<br>• **Current BulkBrew selection**: writes a `Brewfile` with the exact apps you picked in the BulkBrew catalog. |
| ** macOS System Defaults** | ⬜ *(opt-in)* | Reads your current `defaults` values for Dock (`autohide`, `tilesize`), Finder (`AppleShowAllFiles`, `AppleShowAllExtensions`, `ShowPathbar`), and Keyboard (`KeyRepeat`, `InitialKeyRepeat`) and writes a replayable `macos-defaults.sh`. |
| **📂 Extra Custom Paths** | Optional | Comma-separated list of any extra files or directories relative to `$HOME` (e.g. `~/.npmrc, ~/.config/karabiner/karabiner.json`). Path traversal (`..`) and credential/key paths are automatically blocked. |

---

## 🔒 Security & Privacy Model

BulkBrew is **100% client-side and local-only**:

- **Zero uploads**: Your configuration files never leave your Mac — the web app only generates a transparent Bash script you can inspect line-by-line before running.
- **Automatic secret redaction** *(enabled by default)*: Before saving copied text configs into `~/dotfiles`, the snapshot script scans for common credential patterns (`ghp_*`, `github_pat_*`, `sk-*`, `AKIA*`, `API_KEY=`, `ACCESS_TOKEN=`, `AUTH_TOKEN=`, `SECRET_KEY=`, `PASSWORD=`) and replaces matched values with `REDACTED_BY_BULKBREW`.
- **Private keys strictly excluded**: `~/.ssh/id_rsa*`, `~/.ssh/id_ed25519*`, `~/.ssh/id_ecdsa*`, `*.pem`, `*.key`, and `~/.aws/credentials` are never copied — even if typed into Extra Custom Paths.
- **Hardened `.gitignore`**: Automatically generated inside `~/dotfiles` to block `.env`, `.env.*`, `*.pem`, `*.key`, `*.secret`, `*id_rsa*`, `*id_ed25519*`, `*id_ecdsa*`, `known_hosts`, and `.DS_Store`.

> **Best Practice:** Even with automatic secret redaction enabled, always review `git diff` / `ls -la` inside `~/dotfiles` and push to a **private** GitHub repository (`gh repo create dotfiles --private`).

---

## 🚀 Step-by-Step Tutorial

### Step 1: Configure Your Snapshot

Open **[https://bulkbrew-amber.vercel.app/dotfiles](https://bulkbrew-amber.vercel.app/dotfiles)** (or click **`.dotfiles`** in the top bar of BulkBrew Web or BulkBrew Desktop):

1. Toggle the modules you want (or click a quick preset: *Recommended*, *Minimal*, or *Everything*).
2. Set your **Target folder** (default: `~/dotfiles`) and **Brewfile source** (*Live installed Mac packages* or *Current BulkBrew selection*).
3. Optionally add any **Extra custom paths** (e.g. `~/.npmrc, ~/.config/karabiner/karabiner.json`).
4. Keep the 3 recommended guardrails checked:
   - Auto-redact secrets & tokens
   - Generate `bootstrap.sh` safe symlink restorer
   - Run `git init` + hardened `.gitignore` & `README.md`

---

### Step 2: Generate Your Local `~/dotfiles` Folder

#### Option A — From the Web App (Terminal)
1. Click **Download `snapshot-dotfiles.sh`** (or copy it from the live preview).
2. Run it in your Mac's Terminal:
   ```bash
   chmod +x ~/Downloads/snapshot-dotfiles.sh && ~/Downloads/snapshot-dotfiles.sh
   ```

#### Option B — From BulkBrew Desktop (1-Click Native)
1. Click **⚡ Generate Dotfiles Now on Mac**.
2. Watch the live terminal output panel inside the app as BulkBrew captures your configs and initializes `~/dotfiles` automatically.

---

### Step 3: Inspect the Generated Repository

Your new `~/dotfiles` directory will have a clean, standard structure:

```text
~/dotfiles/
├── home/                        # Mirrors your $HOME structure for symlinking
│   ├── .zshrc
│   ├── .gitconfig
│   ├── .ssh/config
│   └── .config/
│       ├── starship.toml
│       ├── ghostty/config
│       └── zed/settings.json
├── editors/
│   ├── vscode/
│   │   ├── settings.json
│   │   ├── keybindings.json
│   │   └── extensions.txt       # Exported via `code --list-extensions`
│   └── cursor/
│       ├── settings.json
│       └── extensions.txt       # Exported via `cursor --list-extensions`
├── meta/
│   └── oh-my-zsh.txt            # Active ZSH_THEME & plugins summary
├── Brewfile                     # Complete Homebrew bundle of your apps & CLI tools
├── macos-defaults.sh            # (Optional) Replayable macOS Dock/Finder/Keyboard defaults
├── bootstrap.sh                 # Safe 1-command symlink + Homebrew + extensions restorer
├── .gitignore                   # Hardened ignore rules for keys & .env files
└── README.md                    # Auto-generated docs with restore instructions
```

---

### Step 4: Push to a Private GitHub Repository

Review your captured files, then publish to GitHub with one command (using the [GitHub CLI](https://cli.github.com/)):

```bash
cd ~/dotfiles
ls -la
gh repo create dotfiles --private --source=. --push
```

*(Or create an empty private repo on GitHub and run `git remote add origin <url> && git push -u origin main`.)*

---

### Step 5: Restore Everything on a New Mac

On any new or freshly wiped Mac:

```bash
git clone https://github.com/<your-username>/dotfiles.git ~/dotfiles
cd ~/dotfiles
./bootstrap.sh
```

What `./bootstrap.sh` does safely:
1. **Backs up existing files**: If `~/.zshrc` or any target file already exists (and isn't already a symlink), it moves the original safely into `~/.dotfiles_backup/<YYYYMMDD_HHMMSS>/` before creating the symlink.
2. **Symlinks all configs**: Links every file under `home/` into `$HOME` and links VS Code / Cursor `settings.json` & `keybindings.json` into `~/Library/Application Support/...`.
3. **Installs Homebrew & runs `Brewfile`**: Automatically installs Homebrew if missing, then runs `brew bundle --file="$DOTFILES_DIR/Brewfile"`.
4. **Reinstalls Editor Extensions**: Runs `code --install-extension` and `cursor --install-extension` for every entry in `extensions.txt`.
5. **Applies macOS Defaults** *(if captured)*: Runs `macos-defaults.sh` and restarts Dock/Finder.

---

## 🔄 Updating Your Snapshot Later

Whenever you install new apps, tweak `.zshrc`, or add new VS Code extensions, simply re-run `snapshot-dotfiles.sh` targeting the same `~/dotfiles` directory — it refreshes the files in place, preserves your existing `.git` history, and commits the updated snapshot cleanly so you only need to run:

```bash
cd ~/dotfiles && git push
```

---

## ❓ Frequently Asked Questions

- **Does `snapshot-dotfiles.sh` modify or delete my current configs in `$HOME`?**
  No. Taking a snapshot is strictly **read-only** on your existing configs — it only copies them into `~/dotfiles`.
- **What if a tool isn't installed on my Mac (e.g., I don't use Cursor or Kitty)?**
  The script silently skips any file or app that doesn't exist on your machine — zero errors, zero empty clutter.
- **Can I edit `snapshot-dotfiles.sh` or `bootstrap.sh` before running?**
  Yes! Both scripts are plain, human-readable Bash files with zero obfuscation or external dependencies.
- **What if automatic secret redaction masked a non-sensitive variable?**
  You can either uncheck **Auto-redact secrets & tokens** in BulkBrew `/dotfiles`, or restore the value locally inside `~/dotfiles` (and keep the repo private).
