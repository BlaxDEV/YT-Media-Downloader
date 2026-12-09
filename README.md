# YT Media Downloader — Video & Audio Downloader
**Created by [BlaxDEV](https://github.com/BlaxDEV)** · *Version v1.3.4 (Release — Original Audio Track Selection, Edge/Chromium Local Proxy, Fast Quality Loading & YouTube JS Fix)*

<p align="center">
  <img src="https://img.shields.io/badge/Version-v1.3.4-ff1744?style=for-the-badge&logo=youtube&logoColor=white" alt="Version v1.3.4" />
  <img src="https://img.shields.io/badge/Browsers-Chrome%20%7C%20Firefox%20%7C%20Zen%20%7C%20Edge%20%7C%20Brave-2b2b2b?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Supported Browsers" />
  <img src="https://img.shields.io/badge/Backend-Local%20Port%2019836-107c41?style=for-the-badge" alt="Local Backend" />
  <a href="https://ko-fi.com/blaxdev"><img src="https://img.shields.io/badge/Support-Buy%20me%20a%20Ko--Fi-ff5e5b?style=for-the-badge&logo=kofi&logoColor=white" alt="Ko-Fi" /></a>
</p>

---

## Verified Compatible Browsers & Cookie Bypass Engine

YT Media Downloader includes a smart local companion engine that automatically extracts YouTube session cookies and **PO-Tokens** to **bypass 360p resolution caps, anti-bot throttling (HTTP 429), and age restrictions** without requiring manual configuration.

| Engine Family | Manifest Target | Supported & Verified Browsers | Auto Cookie & PO-Token Bypass | Status |
| :--- | :---: | :--- | :---: | :---: |
| **Chromium** | `Chrome (MV3)` | **Google Chrome**, **Microsoft Edge**, **Brave**, **Opera / Opera GX**, **Vivaldi**, **Thorium**, **Yandex**, **Naver Whale** | ✅ Automatic | **Verified** |
| **Gecko** | `Firefox (Gecko)` | **Mozilla Firefox**, **Zen Browser**, **Floorp**, **LibreWolf**, **Waterfox** | ✅ Automatic *(Native & Profile Scan)* | **Verified** |
| **WebKit** | `macOS Host` | **Apple Safari** | ✅ Automatic *(macOS)* | **Verified** |

---

## Features

**YT Media Downloader** is a powerful, ad-free, high-performance browser extension designed to give you complete control over your YouTube downloads and precision clips directly from the video player.

- **Automated AV-Safe Update System**: Smart detection of new versions on GitHub, interactive in-extension update modal, and non-invasive installer launch via standard Windows UAC without triggering antivirus false positives.
- **Enhanced Playlist & Queue Engine**: Sequential background queue to prevent YouTube HTTP 429 rate limit blocks, restored native folder picker routing, and sanitized parameters for selected playlist videos.
- **Live History Queue & Cancellation**: Queued playlist downloads appear immediately as "Queued..." in the History tab, with live progress updates and individual cancellation buttons.
- **1080p, 4K & 60FPS Video Downloads**: Automatically merges high-definition video streams and standalone audio tracks without quality loss or watermarks.
- **PO-Token Anti-Bot Engine & Playlist Support**: Automatic generation and injection of YouTube PO-Tokens combined with smart rate throttling to prevent HTTP 429 rate limit bans during playlist downloads.
- **YouTube Shorts & Native Player Integration**: Download button seamlessly positioned right above the Like (heart) button on YouTube Shorts, opening the download modal directly alongside the Shorts action bar.
- **Precision Trimming Mode & Exact Frame Grabber (`📷 / ✂️`)**: Click the scissors icon or camera button inside the YouTube player controls to mark exact start/end timestamps and capture snapshots.
- **Multi-Trim & Chapter Batching (`+` / `📚`)**: Add up to 10 distinct slices per video or batch-download all YouTube chapters in one click into separate split files.
- **Pro Audio & Animated Export Studio**: Export animated GIF & WebP loops, normalize audio volume with LUFS (`#ytdl-opt-lufs`), embed ID3 tags & cover art, and dynamically toggle audio streams.
- **Position Memory & Screen Boundary Control**: Remembers custom modal position and strictly prevents dragging off-screen across all monitor resolutions.
- **Single Viewport Layout**: Optimized single-page layout eliminating layout clipping and unwanted scrollbars.
- **Interactive History & Real Video Titles**: Real-time progress monitoring, persistent history with real video titles, and a dedicated Clear History button (`🗑️`).
- **Multi-Language Audio, Subtitles & Custom Output**: Select multi-language dubbed audio tracks, closed captions (.srt), and custom download directories across 9 UI languages with native OS folder picker support.
- **Zero-Disk Security & Cookie Privacy**: Active player cookies and tokens are processed entirely in RAM with instant 0-byte cleanup and automatic legacy cookie file purging on server startup.
- **Zero Ads, Zero Tracking, Zero Paywalls**: 100% clean experience powered locally on your own machine.

---

## Architecture & Setup (Option A — Hybrid Model)

To guarantee maximum download speeds, bypass rate limits, and cleanly merge 4K video and audio streams, **YT Media Downloader works in tandem with a lightweight local companion server (`YTDownloader.exe` on Windows / `YTDownloader` on Linux)** listening on port `19836`.

### Step 1: Download & Start the Companion Server (v1.3.4 Required)
#### For Windows (`Setup_YT_Downloader-Win-v1.3.4.exe`)
1. Go to the [**Releases Tab**](../../releases) of this GitHub repository.
2. Download `Setup_YT_Downloader-Win-v1.3.4.exe`.
3. Run the installer to start the local backend (`YTDownloader.exe` on port `19836`).

> **Note about Windows SmartScreen:**  
> Since our companion server is free, open, and distributed independently without a commercial corporate code-signing certificate, Windows Defender SmartScreen might show a blue warning saying *"Windows protected your PC"*.  
> **How to proceed safely:** Click **"More info"** and then **"Run anyway"**. The software is 100% safe, clean, and communicates strictly on your local loopback address (`127.0.0.1:19836`).

#### For Linux (`Setup_YT_Downloader-Linux-v1.3.4.tar.gz`)
1. Download `Setup_YT_Downloader-Linux-v1.3.4.tar.gz` from the [**Releases Tab**](../../releases).
2. Extract the archive and run the automated installation script:
   ```bash
   tar -xzf Setup_YT_Downloader-Linux-v1.3.4.tar.gz
   cd Setup_YT_Downloader-Linux-v1.3.4
   ./install.sh
   ```
   *This automatically installs the standalone companion binary (`YTDownloader`) to `~/.local/bin/` and registers a **systemd user service** (`yt-downloader.service`) so that the local backend runs continuously and silently in the background on port `19836`.*

### Step 2: Install the Browser Extension
> **Browser Compatibility Notice:** Manifest V3 strictly enforces `"service_worker"` on Chromium browsers, while Firefox & Gecko forks require `"scripts"`. We provide separate dedicated packages for each browser engine (`manifest.json` for Chrome/Edge/Brave and `manifest.firefox.json` for Firefox/Zen/Floorp) to ensure 100% compliance.

- **Chromium Browsers (Chrome, Edge, Brave, Opera, Vivaldi, Thorium):**
  1. Download `YT-Media-Downloader-Extension-Chrome-v1.3.4.zip` from the [Releases](../../releases) tab and extract it.
  2. Open `chrome://extensions` in your browser.
  3. Enable **Developer mode** in the top right corner.
  4. Click **Load unpacked** and select the extracted folder.
- **Gecko Browsers (Firefox, Zen Browser, Floorp, LibreWolf, Waterfox):**
  1. Download `YT-Media-Downloader-Extension-Firefox-v1.3.4.zip` from the [Releases](../../releases) tab.
  2. Load via `about:debugging` -> **This Firefox** -> **Load Temporary Add-on**, or install directly via Firefox/Zen addon settings.

### Step 3: Enjoy on YouTube!
Open any YouTube video or Short. You will see the new **Download** button directly inside the native YouTube action bar right before the overflow menu (`...`). Click it to open the floating panel or use the scissors icon to trim clips.

---

## Building from Source (For Developers)

This repository is completely open-source and transparent. You can easily compile both the browser extension and the Windows companion server installer directly from the source scripts included in this repository.

### Prerequisites
- **Python 3.10+** (with `pip` installed)
- **PyInstaller & yt-dlp**: `pip install pyinstaller "yt-dlp[default]"`
- **Inno Setup 6+** (to compile the Windows `.exe` installer)
- **PowerShell 5.1+** (included natively in Windows)

### 1. Build the Companion Server
#### For Windows (`Setup_YT_Downloader-Win-v1.3.4.exe`)
The local backend service for Windows is driven by `linux-host/ytdl_host.py` alongside local video processing tools.
1. Place the required binaries (`ffmpeg.exe`, `ffprobe.exe`, `yt-dlp.exe`) inside the `tools/` directory.
2. Run the automated PowerShell build script from the root of the repository:
   ```powershell
   .\scripts\build_installer.ps1
   ```
   *This script automatically compiles `ytdl_host.py` (with bundled `yt_dlp` & `yt_dlp_ejs` for fast in-process extraction) into a standalone native Windows binary (`native-host/YTDownloader.exe`) using `PyInstaller`, embeds version metadata (`scripts/version_info.txt`), and then invokes `Inno Setup` (`scripts/installer.iss`) to package the complete standalone installer `Output/Setup_YT_Downloader-Win-v1.3.4.exe`.*

#### For Linux (`Setup_YT_Downloader-Linux-v1.3.4.tar.gz`)
The native Linux companion server environment is completely isolated inside the `linux-host/` directory.
1. Ensure `python3` and `pyinstaller` (`pip install --user pyinstaller`) are installed on your Linux build machine.
2. Run the automated bash build script inside the `linux-host/` directory:
   ```bash
   cd linux-host
   ./build_linux.sh
   ```
   *This script compiles `ytdl_host.py` into a standalone POSIX ELF binary (`YTDownloader`) using `PyInstaller --onefile`, packages it alongside `install_linux.sh` and the `systemd` user service unit (`yt-downloader.service`), and creates the final release archive (`Output/Setup_YT_Downloader-Linux-v1.3.4.tar.gz`).*

### 2. Build the WebExtension ZIP
To package the clean browser extension into POSIX-compliant archives (`YT-Media-Downloader-Extension-Chrome-v1.3.4.zip` and `YT-Media-Downloader-Extension-Firefox-v1.3.4.zip`) ready for Chrome Web Store and Mozilla Add-ons without browser-specific warnings:
```powershell
python scripts/pack_extension.py
```
*The packaging script (`scripts/pack_extension.py`) guarantees strict UNIX forward-slash entry headers (`create_system = 3`), automatically swaps `manifest.firefox.json` for Firefox builds, and enforces official release naming rules:*
- `Setup_YT_Downloader-Linux-<version>.tar.gz`
- `Setup_YT_Downloader-Win-<version>.exe`
- `YT-Media-Downloader-Extension-Chrome-<version>.zip`
- `YT-Media-Downloader-Extension-Firefox-<version>.zip`

---

## Frequently Asked Questions (FAQ)

#### Server disconnected or not responding (especially on Edge / Chromium)
- **Solution:** Ensure `YTDownloader.exe` (on Windows) or the `yt-downloader.service` systemd service (on Linux: check with `systemctl --user status yt-downloader.service`) is running on your PC and listening on port `19836`. Upgrade both the extension and Companion Server to **v1.3.4** — extension requests are now routed through the extension background service worker and the companion sends `Access-Control-Allow-Private-Network: true`, resolving Edge/Chromium Private Network Access blocks.

#### Rate limit, missing formats, or HTTP 403 Forbidden errors during downloads
- **Solution:** Ensure you are using Companion Server **v1.3.4** which includes `yt-dlp 2026.11.23`, fast in-process extraction with shared RAM caching, original audio track prioritization, automatic JavaScript *n-challenge* solving (`yt_dlp_ejs` + `ejs:github` remote fallback + Node.js/Deno/QuickJS/Bun detection), cookieless & multi-client fallbacks, automatic Zen/Firefox/Chrome cookie extraction, and PO-Token injection.

#### Download button not appearing on YouTube
- **Solution:** Refresh the YouTube page (`F5`). Check that the extension is enabled in your browser's extension manager.

---

## License

This project is licensed under the [MIT License](LICENSE) — see the LICENSE file for details.

---

## Support BlaxDEV

If **YT Media Downloader** saves you time and enhances your workflow, consider supporting its ongoing development and ad-free maintenance!

[![Buy Me A Coffee](https://img.shields.io/badge/Support%20BlaxDEV-Buy%20Me%20A%20Ko--Fi-ff5e5b?style=for-the-badge&logo=kofi&logoColor=white)](https://ko-fi.com/blaxdev)

---

*Created by BlaxDEV — Video & Audio Downloader Pro v1.3.4*

