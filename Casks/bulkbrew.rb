cask "bulkbrew" do
  version "2.0.0"
  sha256 "842ff4f3caae7e03f1625f3239a9d5dbd417f4094b8732ae515d279c3486e9d2"

  url "https://github.com/dvigo/bulkbrew/releases/download/v#{version}/BulkBrew-#{version}-arm64.dmg"
  name "BulkBrew"
  desc "Free, open-source macOS bulk app installer & Homebrew GUI package manager"
  homepage "https://bulkbrew-amber.vercel.app"

  livecheck do
    url "https://github.com/dvigo/bulkbrew/releases/latest"
    strategy :github_latest
  end

  auto_updates true
  depends_on macos: :catalina

  app "BulkBrew.app"

  postflight do
    system_command "xattr", args: ["-cr", "#{appdir}/BulkBrew.app"]
  end

  zap trash: [
    "~/Library/Application Support/BulkBrew",
    "~/Library/Caches/app.bulkbrew.desktop",
    "~/Library/Preferences/app.bulkbrew.desktop.plist",
    "~/Library/Saved Application State/app.bulkbrew.desktop.savedState",
  ]
end
