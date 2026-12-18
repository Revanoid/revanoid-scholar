# Release notes

## 1.2.1 · 18 December 2026

- Windows setup, update and removal now use a scalable interface, an illustrated cover and per-component status. Setup shows progress during installation and keeps the legal documents inside the same window.
- The Windows application, installer and uninstaller share the same product name and version. GitHub verifies their build provenance.
- The signed release bundle covers all seven downloads and the checksum list. The Windows builds still lack a trusted Authenticode publisher certificate.
- macOS, Linux and Android downloads remain byte-for-byte identical to 1.2.0. The installed web app is unchanged.

## 1.2.0 · 18 December 2026

- Added macOS disk images for Apple Silicon and Intel, a Linux x86-64 AppImage and an installable web app for iPhone and iPad.
- Brought all 26 sections to the new platforms, including offline file previews, research records, configurable deadlines and thesis drafts.
- Added an optional encrypted return copy after resolving incoming changes. Existing Revanoid-1 files remain readable.
- Added a touch-friendly browser share option where supported and a download fallback.
- Added packaged desktop tests, offline Chromium and WebKit tests, an iPhone Safari simulator check and release checksum verification.

## 1.1.1 · 18 December 2026

- Windows releases now include a signed GitHub build provenance record for the application, setup and removal tool. See the [code signing policy](docs/SIGNING.md).
- The installer creates missing shortcut folders and checks the full version before replacing a newer build.
- The release workflow tests installation, repair, application startup, removal and data preservation on clean Windows Server 2022 and 2025 VMs.
- The Android download remains the signed 1.1.0 build. Android users do not need to reinstall.

## 1.1.0 · 18 December 2026

- Added a branded Windows installer that detects .NET Framework and WebView2, checks Microsoft signatures and installs missing prerequisites. Added Windows removal through Start, Settings or a standalone uninstaller.
- Added on-device document previews for Word, PowerPoint, PDF, images and plain text. Legacy Office previews are experimental.
- Added four-way swipe navigation, pinch and double-tap zoom, panning, keyboard navigation and Fit.
- Added Windows capture exclusion and disabled Android recents snapshots on supported systems. Android secure-window protection remains enabled.
- Added terms, a privacy policy, direct downloads and illustrated installation and user guides.
- Preserved the existing Windows storage location and Android signing identity.

## 1.0.0 · 18 December 2026

Initial public release with customisable projects, academic planning, linked research records, writing tools and manual encrypted transfers.
