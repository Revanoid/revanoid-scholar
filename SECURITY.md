# Security and confidentiality

Use [Revanoid](https://revanoid.com) to request a private reporting channel for suspected security issues. Please avoid public reports containing private records, device identifiers, unreleased research, passphrases or proof-of-concept files with real personal information. Give the affected release, platform, impact and reproducible steps using synthetic input.

## Scope of protection

- Both apps store encrypted workspace data in local IndexedDB. AES-GCM protects the serialized payload. PBKDF2-HMAC-SHA256 uses a random salt and 600,000 iterations. Use a strong unique passphrase. There is no account recovery service.
- Treat imported documents as untrusted. Keep the OS and WebView current. Open only trusted project backups and review merges.
- Android requests [FLAG_SECURE](https://developer.android.com/security/fraud-prevention/activities) and suppresses recents screenshots on Android 13+. Windows requests [capture exclusion](https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-setwindowdisplayaffinity). These mechanisms depend on platform support. They cannot protect an external camera, a compromised device or another app receiving exported material.
- The applications use local preview assets. Windows may contact Microsoft for prerequisites and updates. The Android app does not request internet access.
- Windows EXEs lack an Authenticode publisher signature. [Verify their signed GitHub build provenance](docs/SIGNING.md) and compare SHA-256 checksums with the release. The Android signing certificate SHA-256 is `119aaef07bfd41fd0aa80fb8186e34569fca580f515daa6886e2e9bd1e9bc1f2`.
- Use a device lock and encryption, follow institutional requirements and explicitly lock the workspace before leaving your device. Read the [privacy policy](docs/PRIVACY.md).
