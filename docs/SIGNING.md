# Code signing policy

## Release signatures

Version 1.2.1 includes a [detached Sigstore bundle](https://github.com/Revanoid/revanoid-scholar/releases/download/v1.2.1/Revanoid-Scholar.sigstore.json) that covers the Windows downloads, both Mac builds, Linux AppImage, Android APK and SHA256SUMS.txt. The [release workflow](../.github/workflows/release-integrity.yml) checks the tested Windows build and verifies the other downloads against the previous release. A GitHub Actions workflow identity signs a statement containing each SHA-256 digest, the tag and the origin of the files. This signature verifies the release set. Windows checks Authenticode separately.

Download the file and its bundle from the same release. With the [GitHub CLI](https://cli.github.com/manual/gh_attestation_verify), run this in the download directory.

```sh
gh attestation verify Revanoid-Scholar-Setup.exe --repo Revanoid/revanoid-scholar --bundle Revanoid-Scholar.sigstore.json --predicate-type https://github.com/Revanoid/revanoid-scholar/attestations/release/v1 --signer-workflow Revanoid/revanoid-scholar/.github/workflows/release-integrity.yml --deny-self-hosted-runners
```

Replace the installer filename to check another file. A mismatch is a reason to stop. The bundle is verification data. It does not need to be installed or added to any certificate store.

## Windows downloads

From version 1.1.1, GitHub Actions builds the Windows app, installer and uninstaller from the public repository. The [release workflow](../.github/workflows/windows.yml) tests the same three files on separate Windows Server 2022 and 2025 virtual machines. Both jobs must pass before GitHub can issue a signed build provenance attestation. The release uses those exact files.

The attestation identifies the source repository, workflow and build revision. It does not issue a Windows publisher certificate or establish that the application is free of vulnerabilities. These EXEs have no Authenticode publisher signature. SmartScreen or organisational policies may block them. Do not bypass those controls or install a certificate supplied with an executable.

### Verify the installer

From the download folder, use the [GitHub CLI](https://cli.github.com/manual/gh_attestation_verify) with a signed-in GitHub account.

```powershell
gh attestation verify .\Revanoid-Scholar-Setup.exe --repo Revanoid/revanoid-scholar --signer-workflow Revanoid/revanoid-scholar/.github/workflows/windows.yml
```

Confirm that the repository and workflow match the command. Substitute the app or uninstaller filename to verify those files. If verification fails, stop and check the [release](https://github.com/Revanoid/revanoid-scholar/releases/latest). You can also compare your file against SHA256SUMS.txt using the [installation guide](INSTALL.md).

## Android

Official APKs use the project's Android application signing key. Android enforces update signature continuity. The certificate fingerprint is recorded in [SECURITY.md](../SECURITY.md). Keys remain outside the public repository and Windows build workflow.

## macOS, Linux and the web

Mac apps use ad hoc signatures, which do not authenticate the publisher. They have no Apple notarization. Linux AppImages have release checksums. Verify downloads against the matching release and review the [build workflow](../.github/workflows/platforms.yml). A checksum detects a mismatch and cannot establish publisher identity by itself.

Use only the [official HTTPS site](https://revanoid.github.io/revanoid-scholar/) for the hosted app. The worker checks each asset against its build manifest before a new offline cache becomes active. This checks file consistency within a deployment. It does not protect against compromise of the origin.

## Release responsibility

The [Revanoid account](https://github.com/Revanoid) maintains the project and approves public releases. Contributions go through maintainer review. The signing workflow accepts releases from the main branch of this repository. It does not expose private signing material to proposed changes.

Publicly trusted Windows signing is a separate approval process. No third-party signing service has issued a certificate for this project. The [SignPath Foundation conditions](https://signpath.org/terms) describe one potential route for eligible open-source projects. See the [privacy policy](PRIVACY.md) for the application's data handling and third-party services.
