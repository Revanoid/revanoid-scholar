# Install Revanoid Scholar

Download the latest [Windows installer](https://github.com/Revanoid/revanoid-scholar/releases/latest/download/Revanoid-Scholar-Setup.exe) or [Android APK](https://github.com/Revanoid/revanoid-scholar/releases/latest/download/Revanoid-Scholar.apk). The source archives are for developers.

## Windows

Use 64-bit Windows 10 or 11 with the operating system's built-in .NET 4.x components intact. Open **Revanoid-Scholar-Setup.exe**, review the terms and privacy policy, and select **Install and launch**. If you already have an installed copy, close it and select **Update and launch**. The per-user installer creates desktop and Start menu shortcuts and a Windows Installed apps entry.

Setup detects [.NET Framework 4.8](https://learn.microsoft.com/en-us/dotnet/framework/install/how-to-determine-which-versions-are-installed) and [Microsoft Edge WebView2](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/distribution). If either is missing or too old, it downloads the corresponding installer from Microsoft, verifies its Authenticode signature and publisher, then starts it. The WebView2 bootstrapper also needs internet. Windows may request administrator approval. If a restart is required, restart and rerun Setup. Setup cannot repair disabled Windows components or bypass institutional device policies.

Windows may show an unknown publisher because the EXEs have no Authenticode signature. [Check the signed GitHub build provenance](SIGNING.md) and hash before running. If your organisation blocks it, ask IT for deployment assistance. Do not disable security controls. If both runtimes are present you can also [run the standalone Windows app](https://github.com/Revanoid/revanoid-scholar/releases/latest/download/Revanoid-Scholar.exe). Your encrypted workspace stays on the PC, even when you launch the EXE from a USB drive.

![Revanoid Scholar Windows installer](images/installer.png)

## Android

Download the signed APK to an Android 8 or newer device with an up-to-date Android System WebView. Open it in Downloads. Review the operating system's installation prompts and choose **Install**, then **Open**. Only install where your device policy permits. The package identifier is `com.revanoid.scholar`. For an update, install over your existing Revanoid Scholar app. Keep the old app installed until the update finishes.

## Verify downloads

Compare your downloaded file with [SHA256SUMS.txt](https://github.com/Revanoid/revanoid-scholar/releases/latest/download/SHA256SUMS.txt). In PowerShell, run this in the folder containing the installer.

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath .\Revanoid-Scholar-Setup.exe
```

## Back up before removal

Export each project in **Sync & backup** and test recovery on a second trusted device. Keep passphrases separately. On Windows, select **Uninstall Revanoid Scholar** in Start or use Settings → Apps → Installed apps. If the installed uninstaller is missing, use the [standalone uninstaller](https://github.com/Revanoid/revanoid-scholar/releases/latest/download/Revanoid-Scholar-Uninstall.exe). It removes program files and shortcuts, preserving your local projects and shared Microsoft runtimes. On Android, uninstalling or clearing app data can permanently erase local projects. See the [privacy policy](PRIVACY.md).
