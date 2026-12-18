# Building Revanoid Scholar

End users can [install the ready-made apps](INSTALL.md). These instructions are for maintainers.

## Repository

| Folder | Purpose |
| --- | --- |
| apps/desktop | Sandboxed Electron shell for macOS and Linux |
| apps/pwa | Install manifest, offline cache and mobile installation UI |
| apps/windows | WinForms and WebView2 host |
| apps/android | Android manifest, WebView and temporary file-sharing provider |
| installer | Windows setup, runtime checks, shortcuts and removal |
| web | Shared planner, workspace encryption, sync and document viewer |
| assets/brand | Application icons and wordmark |
| tools | Explicit offline resource staging |
| tests | Browser checks, synthetic documents and installer preview |
| docs | User guides, policies and screenshots |

## Web app and offline tests

Use Node.js 24 from the repository root. The public site contains only the staged client. Use a local loopback server or HTTPS for service workers.

```sh
npm ci --ignore-scripts --omit=optional
node tools/stage-pwa.cjs
npx --no-install playwright install chromium webkit
node tests/pwa.cjs
python -m http.server 8080 --bind 127.0.0.1 --directory dist/pwa
```

The [web workflow](../.github/workflows/pwa.yml) publishes only dist/pwa after checking offline reload, conflicting edits and an encrypted return trip. Set SCHOLAR_FIXTURES to the directory created by tests/fixtures.py for document checks. The [iOS workflow](../.github/workflows/ios.yml) boots a disposable simulator and opens a loopback test page in Safari. Its test script stays outside the published app.

## macOS and Linux builds

On the target OS, install the root dependencies as above and run the staging commands below.

```sh
npm --prefix apps/desktop ci --ignore-scripts
node tools/stage.cjs apps/desktop/client
cp LICENSE NOTICE apps/desktop/
cp assets/brand/icon-512.png apps/desktop/icon.png
```

Follow the platform steps in [desktop packaging](../.github/workflows/platforms.yml) for icon conversion, electron-builder and the packaged self-test. The workflow mounts both Mac disk images, verifies code signatures and tests each app in an isolated profile. The Linux test extracts the AppImage and launches its payload with Xvfb and the sandbox enabled.

## Windows patch releases

After the Windows verification workflow succeeds, run [Sign a Windows patch release](../.github/workflows/release-integrity.yml) from the same main commit. Supply the successful Windows run number shown in the URL (run ID), the prior release tag for the unchanged Mac, Android and Linux downloads, and the new release tag. Publish only the matching seven files, checksum list and detached bundle after verification. This workflow is for patches where all other platforms remain unchanged.

## Windows and Android prerequisites

Use Windows x64, Windows PowerShell 5.1, .NET Framework 4.8 with csc.exe, and Node.js 22.13+ with npm. Run from the repository root. Dependencies are pinned in package-lock.json. The Windows build downloads the pinned Microsoft WebView2 SDK from NuGet and checks its SHA-256 before extraction.

```powershell
npm ci --omit=optional --ignore-scripts
.\build.ps1 -Target Windows
```

The output in dist includes the application, setup and a standalone uninstaller. The setup embeds the other two executables. Keep the temporary .build subfolder out of releases. Locally built binaries have no publisher signature. Official Windows releases use the [verified build workflow](SIGNING.md).

## Android

Use Android Studio's JDK, Android SDK platform android-37.0 and build tools 36.0.0. Override locations using -Jdk, -Sdk, -Platform and -ToolsVersion. Sign with a private PKCS12 keystore stored outside the repository. Use matching key and store passwords. Forks need a separate application ID, signing key and brand identity.

```powershell
$env:SCHOLAR_KEYSTORE = Read-Host 'Path to signing keystore'
$password = Read-Host 'Signing password' -AsSecureString
$env:SCHOLAR_STORE_PASS = [System.Net.NetworkCredential]::new('', $password).Password
try { .\build.ps1 -Target Android } finally { Remove-Item Env:\SCHOLAR_STORE_PASS }
```

The Android build verifies the signed application using apksigner. Only the original release key and a higher versionCode can update an existing official installation.

## Verification

Use Python 3 with Pillow, python-docx and python-pptx for synthetic fixtures. Set CHROME to the full path of an installed Chrome executable or install the Playwright Chromium runtime separately. The viewer test uses a temporary loopback-only server for module and WebAssembly resolution. Both apps package the reader locally.

```powershell
node tools/stage.cjs dist/web
python tests/fixtures.py dist/fixtures
npm test
foreach ($name in 'Revanoid-Scholar','Revanoid-Scholar-Setup','Revanoid-Scholar-Uninstall') {
  $proc = Start-Process -FilePath ".\dist\$name.exe" -ArgumentList '--self-test' -Wait -PassThru -WindowStyle Hidden
  if ($proc.ExitCode -ne 0) { throw "$name self-test failed" }
}
```

The Windows app checks loading, capture affinity and preview modules in an isolated profile. Setup stages files and shortcuts in a disposable folder, repeats the operation to test updates, then checks removal. It avoids registry changes and does not install runtimes in test mode. The standalone remover self-test loads and checks the removal window without uninstalling an existing application. The setup and removal interfaces use Windows Presentation Foundation from the system .NET Framework. The setup self-test also opens both policy documents in an invisible window.

On disposable GitHub-hosted Windows VMs, tests/WindowsLifecycle.ps1 runs the installer with explicit acceptance and no automatic launch. It checks installed hashes, three shortcuts, Windows registration, application startup, repeat installation, removal and preservation of a test file. It reports which runtimes were already installed. A successful test on a preconfigured image does not establish clean installation of a missing Microsoft prerequisite.

Also verify missing runtimes, upgrades with synthetic data, device file pickers, capture behaviour, touch navigation, offline transfers and rollback in a disposable environment. Never publish project exports, test workspaces, signing material or machine-specific paths.
