# Compiled Apps

Prebuilt release binaries for Sharedots apps.

## Desktop (`windows-x64`)
- `desktop/windows-x64/sharedots-desktop.exe` — Standalone portable Windows x64 executable (WebView2 required, built-in on Windows 10/11).
- `desktop/windows-x64/Sharedots-Desktop_0.1.0_x64_en-US.msi` — Windows x64 MSI installer.

### Updating Compiled Binaries
From `D:\SHAREDOTS-org\sharedots`:
```powershell
pnpm --filter @sharedots/desktop tauri build --bundles msi
Copy-Item -Force target/release/sharedots-desktop.exe compiled-apps/desktop/windows-x64/sharedots-desktop.exe
Copy-Item -Force "target/release/bundle/msi/Sharedots Desktop_0.1.0_x64_en-US.msi" compiled-apps/desktop/windows-x64/Sharedots-Desktop_0.1.0_x64_en-US.msi
```
