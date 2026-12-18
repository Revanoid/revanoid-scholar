<img src="horizontal-logo-background.png" width="250" alt="Revanoid">

# Revanoid Scholar

An offline research planner for Windows and Android. Start with a blank project or adapt a nine-task roadmap. Each scholar controls their own profile, thesis title, phases, milestones, deadlines and research records.

**[Download for Windows and Android](https://github.com/Revanoid/revanoid-scholar/releases/latest)** · [Revanoid](https://revanoid.com) · [Apache 2.0](LICENSE)

Developed by Haarish V for Revanoid.

![Example overview with a fictional project](overview.png)

## Install

| Device | Release file | How to use it |
| --- | --- | --- |
| Windows 10 or 11 x64 | `Revanoid-Scholar-Setup.exe` | Run once to install for your Windows account, add desktop and Start menu shortcuts, and open Scholar. |
| Windows x64, no installation | `Revanoid-Scholar.exe` | Launch the standalone EXE. Data stays in your Windows user profile even if the EXE runs from a USB drive. |
| Android 8 or newer | `Revanoid-Scholar.apk` | Open the signed APK using Android's package installer. Use a current Android System WebView. |

Windows needs .NET Framework 4.8 and the [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/). The Windows files are unsigned. Check the SHA-256 digest against the release before running a downloaded file. Follow device and institution policies. Android updates require the same application signing key.

## Make it yours

1. Choose **Create a project**. Set your display name, optional photo, registration number, programme, supervisor, research question, project dates and currency. Choose a strong passphrase and keep it safe. There is no reset service.
2. Open **Settings → Personalise** to choose your phases, accent, word target, week start, menu names and visible sections. **Projects** adds and switches independent projects within the same locked workspace.
3. Create tasks in **Checklist**. Use **Milestones** for important dates. Set prerequisites and mark confirmed dates. Changes update the overview, weekly agenda, deadline table and Gantt chart. The finish calculation keeps the original task duration and starts dependent work the day after its latest prerequisite. It uses calendar days and excludes resource levelling. A forecast is a planning estimate.
4. Link papers, methods, experiments, observations, datasets, figures and decisions to tasks and files. Compare studies in **Literature review**, manage reference keys and insert citations such as `[@example]` into drafts. Review earlier saved drafts and track chapter word counts. Check citations and requirements yourself.
5. Use **Sync & backup** before changing device or removing the app. Export each project individually, transfer its encrypted `.scholar` file to a trusted device, then import it there. Inspect the changes, resolve any conflicts, and transfer the merged copy back. Both sides should have backups first.

## Data and privacy

- The apps start empty. No account, remote database, analytics, or automatic directory scanning is required. Transfers are manual. There is no automatic Wi-Fi discovery or background USB mirroring.
- Local project state is encrypted in the app's IndexedDB. Backups use the same AES-GCM format with a separate passphrase, random salt and nonce. Keys are derived using PBKDF2-HMAC-SHA256 with 600,000 iterations. On first restore, the backup passphrase becomes the local passphrase. You can change it later in Settings.
- Your device, operating system and any app you share with remain part of the trust boundary. Lock when stepping away. CSV files, saved file copies and files you explicitly share leave the app unencrypted. On Android, the share picker grants temporary read access. A recipient can retain a copy.
- Imported files are snapshots, up to 10 MiB per file. The serialized workspace limit is 80 MiB including base64 and revisions. Mobile memory and storage can impose lower limits. Keep large datasets separately and record locations and checksums. This planner is not an archival repository.
- Editing retains stable record IDs. Sync compares up to 100 revision ancestors and flags divergent edits. Removing a record leaves a deletion marker. This does not erase older exports. A merge that would break a dependency or record link is rejected. Review backups from trusted sources only.
- Removing Android app data or deleting the Windows WebView profile can lose local projects. The Windows uninstaller retains the data directory under `%LOCALAPPDATA%\Revanoid\Scholar` and leaves Setup.exe behind. Export and check recovery before uninstalling.

## Build from source

The shared client uses plain HTML, CSS and JavaScript. Windows hosts it in WebView2. Android hosts the same resources in an offline WebView. The build copies an explicit asset list. Keep signing credentials and real research data outside this repository.

### Windows

Run Windows PowerShell from the project root on x64 Windows with .NET Framework 4.8. The build retrieves the pinned WebView2 SDK from NuGet and checks its SHA-256. Redistribution notices are in Settings.

```powershell
.\build.ps1 -Target Windows
.\dist\Revanoid-Scholar.exe --self-test
.\dist\Revanoid-Scholar-Setup.exe --self-test
```

The setup self-test checks the embedded executable and creates and removes a temporary shortcut. It does not install the app.

### Android

Use Android Studio's JDK, Android SDK platform `android-37.0` and build tools `36.0.0` on Windows. Override the paths with `-Jdk`, `-Sdk`, `-Platform` and `-ToolsVersion`. Use your own private PKCS12 keystore with matching key and store passwords. Back up the signing key securely for future updates.

```powershell
$env:SCHOLAR_KEYSTORE = Read-Host 'Full path of your signing keystore'
$password = Read-Host 'Signing password' -AsSecureString
$env:SCHOLAR_STORE_PASS = [System.Net.NetworkCredential]::new('', $password).Password
try { .\build.ps1 -Target Android } finally { Remove-Item Env:\SCHOLAR_STORE_PASS }
```

### Test the interface

Use Node.js with Playwright and Chromium available. Set `CHROME` to a local Chromium executable to use an existing browser. The test uses fictional records in isolated browser contexts.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node test.cjs
```

Before a release, check a clean installation, unlock, keyboard access, portrait layout, record links, exports, conflict handling and recovery on both platforms. Test native file pickers separately.

## Contribute

Open an issue with the app version, platform and reproducible steps using fictional data. Keep real datasets, account numbers, photographs, secrets and unpublished work out of public reports. For security issues use private reporting if available, or contact Revanoid through its website before making details public. Keep changes focused and include tests. Contributions are welcome under the [Apache License 2.0](LICENSE). The [NOTICE](NOTICE) file describes attribution. Revanoid names and logos identify the official project. Use your own branding for independent distributions.
