# Set up your workspace

On iPhone or iPad, [install the web app](INSTALL.md#iphone-and-ipad) first and wait for **Ready offline**. Use the same Home Screen icon each time.

1. Choose **Create a project**. Set your display name, optional photo, registration number, programme, supervisor, research question, project dates and currency. Choose a strong passphrase and keep it safe. There is no reset service.
2. Open **Settings → Personalise** to choose your phases, accent, word target, week start, menu names and visible sections. **Projects** adds and switches independent projects within the same locked workspace.
3. Create tasks in **Checklist**. Use **Milestones** for important dates. Set prerequisites and mark confirmed dates. Changes update the overview, weekly agenda, deadline table and Gantt chart. The finish calculation keeps the original task duration and starts dependent work the day after its latest prerequisite. It uses calendar days and excludes resource levelling. A forecast is a planning estimate.
4. Link papers, methods, experiments, observations, datasets, figures and decisions to tasks and files. Compare studies in **Literature review**, manage reference keys and insert citations such as `[@example]` into drafts. Review earlier saved drafts and track chapter word counts. Check citations and requirements yourself.
5. Use **Sync & backup** before changing device or removing the app. Export each project individually, transfer its encrypted `.scholar` file to a trusted device, then import it there. Inspect the changes, resolve any conflicts, and transfer the merged copy back. Both sides should have backups first.

## Sync between devices

Use **Restore encrypted project** on a new installation. After setup, use **Sync & backup → Import or compare**. Choose the .scholar file you exported, enter its passphrase and select **Review copy**. Each project has its own ID. Independently created projects remain separate, even if they have the same title.

Review the count of edits, removals and conflicts. Expand **Here** and **Incoming** for details. Select the version to keep for every conflict. To make a round trip, select **Prepare an encrypted return copy with the incoming passphrase** and apply the changes. Transfer the new file back and review it on the first device. Only enable this option if the owner of that passphrase is allowed to read the merged project. If the save or share dialog is cancelled, use Export to prepare another copy.

On devices with a share sheet, select Files or another approved destination. Some browsers only provide a download. Store the file privately. Anyone with its passphrase can read it. The app transfers the selected project, including imported attachments. It does not monitor directories, upload changes in the background or copy external datasets referenced by path.

## Data and privacy

- The apps start empty. No account, remote database, analytics, or automatic directory scanning is required. Transfers are manual. There is no automatic Wi-Fi discovery or background USB mirroring.
- Local project state is encrypted in the app's IndexedDB. Backups use the same AES-GCM format with a separate passphrase, random salt and nonce. Keys are derived using PBKDF2-HMAC-SHA256 with 600,000 iterations. On first restore, the backup passphrase becomes the local passphrase. You can change it later in Settings.
- Your device, operating system and any app you share with remain part of the trust boundary. Lock when stepping away. CSV files, saved file copies and files you explicitly share leave the app unencrypted. On Android, the share picker grants temporary read access. A recipient can retain a copy.
- Imported files are snapshots, up to 10 MiB per file. The serialized workspace limit is 80 MiB including base64 and revisions. Mobile memory and storage can impose lower limits. Keep large datasets separately and record locations and checksums. This planner is not an archival repository.
- Editing retains stable record IDs. Sync compares up to 100 revision ancestors and flags divergent edits. Removing a record leaves a deletion marker. This does not erase older exports. A merge that would break a dependency or record link is rejected. Review backups from trusted sources only.
- Removing Android app data or deleting the Windows WebView profile can lose local projects. The Windows uninstaller preserves `%LOCALAPPDATA%\Revanoid\Scholar` after removing installed program files. Export and check recovery before uninstalling.

## Document viewer

Go to **File guide → Add files**, select your copies, then choose **View** beside a supported file. Each attachment is an imported snapshot. Changes to the original are not mirrored.

| Format | Preview |
| --- | --- |
| DOCX and PPTX | Read-only page or slide layout. Fonts, pagination and complex effects can vary. |
| DOC and PPT | Experimental support for legacy binary documents. Use an author-exported PDF for unsupported files. |
| PDF | One page at a time. Some uncommon fonts, encodings and embedded content may be missing. |
| PNG, JPG, JPEG, GIF, WebP | Still image preview. |
| TXT, MD and CSV | Plain text, up to 1 MiB. |

Password-protected files and documents exceeding memory or decompression limits may fail to open. The viewer keeps the original bytes intact. It does not execute Office macros.

At **Fit**, swipe left or up to advance and right or down to go back. Pinch or double-tap to zoom and drag to pan. Tap the percentage to fit again. On desktop use the arrow keys, +, − and 0, or the mouse wheel. Close using Escape, Android Back or the Close button.

For publication, verify figures and final page layout in the authoring application. Export an approved PDF when consistent line breaks and pagination matter.
