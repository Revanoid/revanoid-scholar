# Install Revanoid Scholar

Choose a [ready-to-run download](../README.md#install-scholar) or open the [web app](https://revanoid.github.io/revanoid-scholar/). Before updating, export each project and test your backup. Close Scholar before replacing a desktop app. Keep the application profile on the device.

## iPhone and iPad

1. Open [Scholar](https://revanoid.github.io/revanoid-scholar/) in a current Safari browser while online.
2. Use **Share → Add to Home Screen**. Enable **Open as Web App** if offered, then tap **Add**. See [Apple’s instructions](https://support.apple.com/en-in/guide/iphone/iphea86e5236/ios).
3. Launch from the Home Screen while connected and wait for **Ready offline**. Create or restore the project there. A Safari tab may have a separate workspace.
4. Keep an encrypted copy in Files or on another trusted device. Storage pressure, removing a Home Screen app or clearing website data can erase local projects. To update the cached program, reconnect, open it, then close all Scholar windows and reopen.

## macOS

Use **About This Mac** to check whether the computer has an Apple chip or Intel processor. Choose the matching DMG. Verify the checksum, open the disk image, drag Scholar into Applications, then eject the image. Launch Scholar from Applications. The app contains its own runtime. The two architectures were tested on macOS 15.

The builds are ad hoc signed without a Developer ID or Apple notarization. Gatekeeper or institutional policy may prevent launch. Keep system protections enabled. Use the web app where permitted. To uninstall, back up, quit and move Scholar from Applications to Trash. The user profile is separate.

## Linux

Download the x86-64 AppImage to a local folder on a compatible Linux desktop. Check its hash, then run these commands in that folder.

```sh
chmod +x Revanoid-Scholar-x86_64.AppImage
./Revanoid-Scholar-x86_64.AppImage
```

The runtime may require FUSE. For hosts without FUSE, try `./Revanoid-Scholar-x86_64.AppImage --appimage-extract-and-run`. The Chromium sandbox must be supported. Do not disable it. If policy prevents use, choose the web app. To remove the program, back up, quit and delete the AppImage. This leaves the user profile in place.

## Windows

For a browser-managed installation, open [Scholar](https://revanoid.github.io/revanoid-scholar/) in Microsoft Edge and use its install icon or [Edge’s app menu](https://support.microsoft.com/en-us/edge/install-manage-or-uninstall-apps-in-microsoft-edge). Wait for **Ready offline**. The web app and Windows EXE have separate storage. Back up each project before switching and use [encrypted sync](GUIDE.md#sync-between-devices) to move it.

For the native installer, use 64-bit Windows 10 or 11 with the operating system's built-in .NET 4.x components intact. Open **Revanoid-Scholar-Setup.exe**, review the terms and privacy policy, and select **Install and launch**. If you already have an installed copy, close it and select **Update and launch**. The per-user installer creates desktop and Start menu shortcuts and a Windows Installed apps entry.

Setup detects [.NET Framework 4.8](https://learn.microsoft.com/en-us/dotnet/framework/install/how-to-determine-which-versions-are-installed) and [Microsoft Edge WebView2](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/distribution). If either is missing or too old, it downloads the corresponding installer from Microsoft, verifies its Authenticode signature and publisher, then starts it. The WebView2 bootstrapper also needs internet. Windows may request administrator approval. If a restart is required, restart and rerun Setup. Setup cannot repair disabled Windows components or bypass institutional device policies.

Windows may show an unknown publisher because the EXEs have no Authenticode signature. [Check the signed GitHub build provenance](SIGNING.md) and hash before running. If your organisation blocks it, ask IT for deployment assistance. Do not disable security controls. If both runtimes are present you can also [run the standalone Windows app](https://github.com/Revanoid/revanoid-scholar/releases/latest/download/Revanoid-Scholar.exe). Your encrypted workspace stays on the PC, even when you launch the EXE from a USB drive.

![Revanoid Scholar Windows installer](images/installer.png)

## Android

Download the signed APK to an Android 8 or newer device with an up-to-date Android System WebView. Open it in Downloads. Review the operating system's installation prompts and choose **Install**, then **Open**. Only install where your device policy permits. The package identifier is `com.revanoid.scholar`. For an update, install over your existing Revanoid Scholar app. Keep the old app installed until the update finishes.

## Verify downloads

For 1.2.1, [verify the signed release bundle](SIGNING.md#release-signatures) with the GitHub CLI. To check the checksum manually, compare your downloaded file with [SHA256SUMS.txt](https://github.com/Revanoid/revanoid-scholar/releases/latest/download/SHA256SUMS.txt). In PowerShell, run this in the folder containing the installer.

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath .\Revanoid-Scholar-Setup.exe
```

For macOS, run `shasum -a 256` followed by the DMG filename. On Linux run `sha256sum Revanoid-Scholar-x86_64.AppImage`. Compare every character with the checksum for the same version and architecture.

## Back up before removal

Export each project in **Sync & backup** and test recovery on a second trusted device. Keep passphrases separately. On Windows, select **Uninstall Revanoid Scholar** in Start or use Settings → Apps → Installed apps. If the installed uninstaller is missing, use the [standalone uninstaller](https://github.com/Revanoid/revanoid-scholar/releases/latest/download/Revanoid-Scholar-Uninstall.exe). It removes program files and shortcuts, preserving your local projects and shared Microsoft runtimes. On Android, uninstalling or clearing app data can permanently erase local projects. See the [privacy policy](PRIVACY.md).
