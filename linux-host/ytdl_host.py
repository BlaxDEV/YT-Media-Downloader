#!/usr/bin/env python3
"""
YT Media Downloader — Companion Server (Linux/macOS/Windows Cross-Platform)
Runs a local HTTP server on 127.0.0.1:19836 to handle high-speed yt-dlp & ffmpeg processing
and precise video trimming without rate limits or browser sandbox limitations.
"""

import os
import sys
import json
import time
import uuid
import queue
import shutil
import tempfile
import platform
import threading
import subprocess
import re
import urllib.request
from concurrent.futures import Future, TimeoutError as FutureTimeoutError
from urllib.parse import urlparse, parse_qs
from http.server import HTTPServer, BaseHTTPRequestHandler
from socketserver import ThreadingMixIn

try:
    import yt_dlp as _yt_dlp_lib
except Exception:
    _yt_dlp_lib = None

# Prevent crash when built with PyInstaller --noconsole (where sys.stdout/stderr are None)
if sys.stdout is None:
    sys.stdout = open(os.devnull, "w", encoding="utf-8")
if sys.stderr is None:
    sys.stderr = open(os.devnull, "w", encoding="utf-8")

HOST = "127.0.0.1"
PORT = 19836
VERSION = "1.3.5"

# Determine base directory and tools path
if getattr(sys, 'frozen', False):
    BASE_DIR = os.path.dirname(os.path.abspath(sys.executable))
else:
    BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# Check for binaries inside tools/ or tools-linux/ or fallback to system PATH
possible_tools_dirs = [
    os.path.join(BASE_DIR, "tools"),
    os.path.join(BASE_DIR, "..", "tools"),
    os.path.join(BASE_DIR, "..", "..", "tools")
]
TOOLS_DIR = next((d for d in possible_tools_dirs if os.path.exists(d)), os.path.join(BASE_DIR, "tools"))

EXT = ".exe" if platform.system() == "Windows" else ""

def get_binary_path(name):
    # Check local tools folder first
    local_path = os.path.join(TOOLS_DIR, f"{name}{EXT}")
    if os.path.exists(local_path):
        return local_path
    # Check system PATH
    sys_path = shutil.which(name)
    if sys_path:
        return sys_path
    return name

def _extract_video_id(url):
    if not url:
        return ""
    if "v=" in url:
        return url.split("v=")[1].split("&")[0].split("#")[0]
    elif "youtu.be/" in url:
        return url.split("youtu.be/")[1].split("?")[0].split("#")[0]
    elif "/shorts/" in url:
        return url.split("/shorts/")[1].split("?")[0].split("#")[0]
    return ""

YTDLP_BIN = get_binary_path("yt-dlp")
FFMPEG_BIN = get_binary_path("ffmpeg")
FFPROBE_BIN = get_binary_path("ffprobe")

# Windows: hide CMD windows spawned by subprocess
IS_WINDOWS = platform.system() == "Windows"
_subprocess_kwargs = {}
if IS_WINDOWS:
    _subprocess_kwargs["creationflags"] = subprocess.CREATE_NO_WINDOW

# Detect browser for cookies (avoids YouTube bot detection / CAPTCHA)
COOKIES_BROWSER = None
COOKIES_FILE = None

def _get_firefox_fork_profile_paths():
    """Find profile directories for Firefox forks like Zen, Floorp, LibreWolf, Waterfox."""
    paths = []
    if IS_WINDOWS:
        appdata = os.getenv("APPDATA", "")
        if appdata:
            possible_roots = [
                os.path.join(appdata, "Zen", "Profiles"),
                os.path.join(appdata, "floorp", "Profiles"),
                os.path.join(appdata, "LibreWolf", "Profiles"),
                os.path.join(appdata, "Waterfox", "Profiles"),
            ]
            for root in possible_roots:
                if os.path.exists(root):
                    try:
                        for item in os.listdir(root):
                            p_path = os.path.join(root, item)
                            if os.path.isdir(p_path) and (os.path.exists(os.path.join(p_path, "cookies.sqlite")) or os.path.exists(os.path.join(p_path, "cookies.sqlite-wal"))):
                                paths.append(p_path)
                    except Exception:
                        pass
    elif platform.system() == "Linux":
        home = os.path.expanduser("~")
        possible_roots = [
            os.path.join(home, ".zen"),
            os.path.join(home, ".var", "app", "app.zen_browser.zen", ".zen"),
            os.path.join(home, ".floorp"),
            os.path.join(home, ".librewolf"),
            os.path.join(home, ".waterfox"),
        ]
        for root in possible_roots:
            if os.path.exists(root):
                try:
                    for root_dir, dirs, files in os.walk(root):
                        if "cookies.sqlite" in files:
                            paths.append(root_dir)
                except Exception:
                    pass
    elif platform.system() == "Darwin":
        home = os.path.expanduser("~")
        possible_roots = [
            os.path.join(home, "Library", "Application Support", "Zen", "Profiles"),
            os.path.join(home, "Library", "Application Support", "floorp", "Profiles"),
            os.path.join(home, "Library", "Application Support", "LibreWolf", "Profiles"),
            os.path.join(home, "Library", "Application Support", "Waterfox", "Profiles"),
        ]
        for root in possible_roots:
            if os.path.exists(root):
                try:
                    for item in os.listdir(root):
                        p_path = os.path.join(root, item)
                        if os.path.isdir(p_path) and os.path.exists(os.path.join(p_path, "cookies.sqlite")):
                            paths.append(p_path)
                except Exception:
                    pass
    return paths

def _is_browser_installed(browser_name):
    """Checks if standard browser profile directories exist on the operating system."""
    if IS_WINDOWS:
        appdata = os.getenv("APPDATA", "")
        localappdata = os.getenv("LOCALAPPDATA", "")
        paths = {
            "firefox": os.path.join(appdata, "Mozilla", "Firefox", "Profiles"),
            "chrome": os.path.join(localappdata, "Google", "Chrome", "User Data"),
            "edge": os.path.join(localappdata, "Microsoft", "Edge", "User Data"),
            "brave": os.path.join(localappdata, "BraveSoftware", "Brave-Browser", "User Data"),
            "opera": os.path.join(appdata, "Opera Software", "Opera Stable"),
        }
        p = paths.get(browser_name.lower())
        return bool(p and os.path.exists(p))
    return False

def get_browser_cookies_args():
    """Find available browser profile cookies as fallback/supplement to bypass YouTube 403 Forbidden."""
    fork_paths = _get_firefox_fork_profile_paths()
    if fork_paths:
        for fp in fork_paths:
            ck_file = os.path.join(fp, "cookies.sqlite")
            if os.path.exists(ck_file) and os.path.getsize(ck_file) > 0:
                return ["--cookies-from-browser", f"firefox:{fp}"]
        return ["--cookies-from-browser", f"firefox:{fork_paths[0]}"]
    for b in ["firefox", "chrome", "edge", "brave", "opera"]:
        if _is_browser_installed(b):
            return ["--cookies-from-browser", b]
    return []

def get_js_runtime_args():
    """Detect external JavaScript runtime (Node.js, Deno, QuickJS) for solving YouTube n-challenges."""
    # 1. Local tools folder
    for name in ["node", "deno", "quickjs", "qjs"]:
        local_bin = os.path.join(TOOLS_DIR, f"{name}{EXT}")
        if os.path.exists(local_bin):
            return ["--js-runtimes", f"{name}:{local_bin}"]
    # 2. System PATH
    for name in ["node", "deno", "quickjs", "qjs", "bun"]:
        sys_bin = shutil.which(name)
        if sys_bin:
            return ["--js-runtimes", f"{name}:{sys_bin}"]
    # 3. Common Windows paths
    if IS_WINDOWS:
        common_paths = [
            r"C:\Program Files\nodejs\node.exe",
            r"C:\Program Files (x86)\nodejs\node.exe",
            os.path.expandvars(r"%LOCALAPPDATA%\Programs\node\node.exe"),
        ]
        for p in common_paths:
            if os.path.exists(p):
                return ["--js-runtimes", f"node:{p}"]
    return []


def _get_js_runtime_dict():
    """Return js_runtimes mapping for in-process yt_dlp.YoutubeDL."""
    args = get_js_runtime_args()
    if len(args) == 2 and ":" in args[1]:
        name, path = args[1].split(":", 1)
        return {name: {"path": path}}
    return {}


def _get_cookiesfrombrowser_tuple():
    """Return cookiesfrombrowser tuple for in-process yt_dlp.YoutubeDL."""
    args = get_browser_cookies_args()
    if len(args) == 2:
        spec = args[1]
        if ":" in spec:
            browser_name, profile = spec.split(":", 1)
            return (browser_name, profile)
        return (spec,)
    return None

IN_MEMORY_COOKIES_NETSCAPE = None
COOKIES_LOCK = threading.Lock()

PO_TOKEN = None
PO_TOKEN_LOCK = threading.Lock()

def update_po_token(token):
    global PO_TOKEN
    if token and isinstance(token, str):
        with PO_TOKEN_LOCK:
            PO_TOKEN = token.strip()
            print(f"[YTDL-Security] Updated PO-Token: {PO_TOKEN[:15]}... (RAM only)")

def _get_current_po_token():
    with PO_TOKEN_LOCK:
        return PO_TOKEN

def _height_to_res_str(h):
    if not h or not isinstance(h, (int, float)):
        return None
    if h >= 2160: return "4K"
    if h >= 1440: return "1440p"
    if h >= 1080: return "1080p"
    if h >= 720: return "720p"
    if h >= 480: return "480p"
    if h >= 360: return "360p"
    if h >= 240: return "240p"
    return "144p"

def _extract_video_formats(info):
    formats = []
    duration = info.get("duration") or 0
    target_res = ["4K", "1440p", "1080p", "720p", "480p", "360p", "240p", "144p"]

    # Find best audio stream size to add to video-only DASH streams
    best_audio_size = 0
    for fmt in info.get("formats", []):
        acodec = fmt.get("acodec", "")
        vcodec = fmt.get("vcodec", "none")
        if acodec and acodec != "none" and (vcodec == "none" or not fmt.get("height")):
            a_size = fmt.get("filesize") or fmt.get("filesize_approx") or 0
            if a_size > best_audio_size:
                best_audio_size = a_size

    for fmt in info.get("formats", []):
        height = fmt.get("height")
        res_str = _height_to_res_str(height)
        if res_str and res_str in target_res:
            vcodec = fmt.get("vcodec", "")
            if vcodec and vcodec != "none":
                f_size = fmt.get("filesize") or fmt.get("filesize_approx") or 0
                if not f_size and duration:
                    tbr = fmt.get("tbr") or fmt.get("vbr") or 0
                    if tbr:
                        f_size = int((tbr * 1000 * duration) / 8)
                # Add best audio size for realistic combined download estimate
                if f_size and best_audio_size:
                    f_size += best_audio_size
                formats.append({
                    "format_id": fmt.get("format_id"),
                    "resolution": res_str,
                    "ext": fmt.get("ext", "mp4"),
                    "filesize": f_size,
                    "type": "video"
                })

    # Also extract audio streams so extension can pair audio and display tracks (original track sorted first)
    audio_formats = []
    for fmt in info.get("formats", []):
        acodec = fmt.get("acodec", "")
        vcodec = fmt.get("vcodec", "none")
        if acodec and acodec != "none" and (vcodec == "none" or not fmt.get("height")):
            a_size = fmt.get("filesize") or fmt.get("filesize_approx") or 0
            lang = fmt.get("language") or ""
            lang_pref = fmt.get("language_preference")
            if lang_pref is None:
                lang_pref = -1
            note_low = (fmt.get("format_note") or "").lower()
            is_orig = bool(lang_pref >= 10 or "original" in note_low)
            abr = fmt.get("abr") or fmt.get("tbr") or 0
            audio_formats.append({
                "format_id": fmt.get("format_id"),
                "resolution": "audio only",
                "ext": fmt.get("ext", "m4a"),
                "filesize": a_size,
                "type": "audio",
                "lang": lang,
                "language_preference": lang_pref,
                "is_original": is_orig,
                "abr": abr,
            })

    audio_formats.sort(
        key=lambda a: (
            1 if a["is_original"] else 0,
            a["language_preference"],
            a["abr"],
        ),
        reverse=True,
    )
    formats.extend(audio_formats)

    return formats

def _extract_audio_tracks(info):
    best_by_key = {}
    for fmt in info.get("formats", []):
        acodec = fmt.get("acodec", "")
        vcodec = fmt.get("vcodec", "none")
        if acodec and acodec != "none" and (vcodec == "none" or not fmt.get("height")):
            fid = fmt.get("format_id")
            if not fid:
                continue
            lang = fmt.get("language") or ""
            ext = fmt.get("ext", "m4a")
            note = fmt.get("format_note") or ext or "Audio"
            note_low = note.lower()
            lang_pref = fmt.get("language_preference")
            if lang_pref is None:
                lang_pref = -1
            is_orig = bool(lang_pref >= 10 or "original" in note_low)
            is_desc = "desc" in note_low or lang.endswith("-desc")
            abr = fmt.get("abr") or fmt.get("tbr") or 0

            # Keep the best bitrate for each track type, including same-language originals and dubs.
            dedup_key = (lang or fid, is_desc, ext, is_orig)
            prev = best_by_key.get(dedup_key)
            if prev is None or abr > prev["abr"]:
                abr_str = f"{int(round(abr))}k " if abr else ""
                base_label = f"{note} ({lang})" if lang and lang.lower() not in note_low else note
                if is_orig and "original" not in note_low:
                    base_label += " (original)"
                label = f"{base_label} [{abr_str}{ext.upper()}]".strip()
                best_by_key[dedup_key] = {
                    "format_id": fid,
                    "label": label,
                    "lang": lang,
                    "ext": ext,
                    "is_original": is_orig,
                    "language_preference": lang_pref,
                    "abr": abr,
                }

    tracks = sorted(
        best_by_key.values(),
        key=lambda t: (
            1 if t["is_original"] else 0,
            t["language_preference"],
            t["abr"],
        ),
        reverse=True,
    )
    return tracks

DISCARD_COOKIES = {
    "SID", "HSID", "SSID", "APISID", "SAPISID",
    "ACCOUNT_CHOOSER", "OSID", "__Secure-1PSID", "__Secure-3PSID",
    "__Secure-1PAPISID", "__Secure-3PAPISID", "__Secure-1PSIDTS",
    "__Secure-3PSIDTS", "__Secure-1PSIDCC", "__Secure-3PSIDCC"
}

def _purge_legacy_cookies():
    """Purge any legacy plaintext cookie files from disk for security."""
    target_files = [".yt_cookies.txt", ".yt_cookies_temp.txt", "cookies.txt"]
    search_dirs = [
        DEFAULT_DOWNLOAD_DIR,
        BASE_DIR,
        os.path.dirname(BASE_DIR),
        os.path.expanduser("~/Downloads"),
        os.path.expanduser("~/Documents"),
        os.path.join(os.path.expanduser("~/Downloads"), "YTMediaDownloader"),
        os.path.join(os.path.expanduser("~/Documents"), "YTDownloader"),
    ]
    for d in search_dirs:
        if d and os.path.exists(d) and os.path.isdir(d):
            for fname in target_files:
                fpath = os.path.join(d, fname)
                if os.path.exists(fpath):
                    try:
                        os.remove(fpath)
                        print(f"[YTDL-Security] Purged legacy cookie file: {fpath}")
                    except Exception as e:
                        print(f"[YTDL-Security] Could not delete {fpath}: {e}")

def _pick_folder_tk_main(initial_dir):
    """Run Tkinter folder dialog on the current (main) thread and return selected path or None."""
    try:
        import tkinter as tk
        from tkinter import filedialog
        root = tk.Tk()
        root.withdraw()
        root.attributes("-topmost", True)
        root.lift()
        root.focus_force()
        selected = filedialog.askdirectory(
            initialdir=initial_dir,
            title="Select Download Folder — YT Media Downloader"
        )
        root.destroy()
        return selected or None
    except Exception:
        return None


FOLDER_PICKER_LOCK = threading.Lock()
_active_picker_proc = None


def _terminate_stale_picker():
    global _active_picker_proc
    with FOLDER_PICKER_LOCK:
        proc = _active_picker_proc
        _active_picker_proc = None
        if proc and proc.poll() is None:
            try:
                proc.terminate()
                proc.wait(timeout=1)
            except Exception:
                try:
                    proc.kill()
                except Exception:
                    pass


def _run_picker_subprocess(cmd, env=None, creationflags=0, timeout=300):
    """Run folder picker subprocess, cancelling any stale orphaned picker first."""
    global _active_picker_proc
    _terminate_stale_picker()
    proc = subprocess.Popen(
        cmd,
        stdin=subprocess.DEVNULL,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        encoding="utf-8",
        errors="replace",
        env=env,
        creationflags=creationflags,
    )
    with FOLDER_PICKER_LOCK:
        _active_picker_proc = proc
    try:
        stdout, stderr = proc.communicate(timeout=timeout)
        return proc.returncode, stdout, stderr
    except subprocess.TimeoutExpired:
        try:
            proc.kill()
        except Exception:
            pass
        return 1, "", "timeout"
    finally:
        with FOLDER_PICKER_LOCK:
            if _active_picker_proc is proc:
                _active_picker_proc = None


def select_output_folder(current_dir=None):
    """Opens a native OS folder picker dialog in an isolated STA/GUI process so repeated calls never hang."""
    initial = current_dir if current_dir and os.path.isdir(current_dir) else DEFAULT_DOWNLOAD_DIR
    selected = None

    if IS_WINDOWS:
        # Run PowerShell in -STA with a shown TopMost (0%-opacity) owner Form and COM IFileOpenDialog
        # (FOS_PICKFOLDERS) so the modern full Windows Explorer dialog renders in front of browsers.
        try:
            ps_script = r"""
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Add-Type -AssemblyName System.Windows.Forms
[System.Windows.Forms.Application]::EnableVisualStyles()
Add-Type -ReferencedAssemblies System.Windows.Forms -TypeDefinition @"
using System;
using System.Runtime.InteropServices;

public static class ModernFolderPicker {
    [ComImport, Guid("DC1C5A9C-E88A-4DDE-A5A1-60F82A20AEF7")]
    private class FileOpenDialogRCW {}

    [ComImport, Guid("42F85136-DB7E-439C-85F1-E4075D135FC8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IFileOpenDialog {
        [PreserveSig] int Show(IntPtr hwndOwner);
        void SetFileTypes(uint cFileTypes, IntPtr rgFilterSpec);
        void SetFileTypeIndex(uint iFileType);
        void GetFileTypeIndex(out uint piFileType);
        void Advise(IntPtr pfde, out uint pdwCookie);
        void Unadvise(uint dwCookie);
        void SetOptions(uint fos);
        void GetOptions(out uint pfos);
        void SetDefaultFolder(IShellItem psi);
        void SetFolder(IShellItem psi);
        void GetFolder(out IShellItem ppsi);
        void GetCurrentSelection(out IShellItem ppsi);
        void SetFileName([MarshalAs(UnmanagedType.LPWStr)] string pszName);
        void GetFileName([MarshalAs(UnmanagedType.LPWStr)] out string pszName);
        void SetTitle([MarshalAs(UnmanagedType.LPWStr)] string pszTitle);
        void SetOkButtonLabel([MarshalAs(UnmanagedType.LPWStr)] string pszText);
        void SetFileNameLabel([MarshalAs(UnmanagedType.LPWStr)] string pszLabel);
        void GetResult(out IShellItem ppsi);
        void AddPlace(IShellItem psi, int fdap);
        void SetDefaultExtension([MarshalAs(UnmanagedType.LPWStr)] string pszDefaultExtension);
        void Close(int hr);
        void SetClientGuid(ref Guid guid);
        void ClearClientData();
        void SetFilter(IntPtr pFilter);
        void GetResults(out IntPtr ppenum);
        void GetSelectedItems(out IntPtr ppsai);
    }

    [ComImport, Guid("43826D1E-E718-42EE-BC55-A1E261C37BFE"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IShellItem {
        void BindToHandler(IntPtr pbc, ref Guid bhid, ref Guid riid, out IntPtr ppv);
        void GetParent(out IShellItem ppsi);
        void GetDisplayName(uint sigdnName, [MarshalAs(UnmanagedType.LPWStr)] out string ppszName);
        void GetAttributes(uint sfgaoMask, out uint psfgaoAttribs);
        void Compare(IShellItem psi, uint hint, out int piOrder);
    }

    [DllImport("shell32.dll", CharSet = CharSet.Unicode, PreserveSig = false)]
    private static extern void SHCreateItemFromParsingName(string pszPath, IntPtr pbc, ref Guid riid, [MarshalAs(UnmanagedType.Interface)] out IShellItem ppv);

    public static string Pick(IntPtr ownerHwnd, string initialDir, string title) {
        var dlg = (IFileOpenDialog)new FileOpenDialogRCW();
        try {
            uint opts;
            dlg.GetOptions(out opts);
            dlg.SetOptions(opts | 0x20u | 0x40u); // FOS_PICKFOLDERS | FOS_FORCEFILESYSTEM
            if (!string.IsNullOrEmpty(title)) dlg.SetTitle(title);
            if (!string.IsNullOrEmpty(initialDir) && System.IO.Directory.Exists(initialDir)) {
                try {
                    Guid g = typeof(IShellItem).GUID;
                    IShellItem item;
                    SHCreateItemFromParsingName(initialDir, IntPtr.Zero, ref g, out item);
                    dlg.SetFolder(item);
                } catch {}
            }
            int hr = dlg.Show(ownerHwnd);
            if (hr != 0) return null;
            IShellItem res;
            dlg.GetResult(out res);
            string path;
            res.GetDisplayName(0x80058000u, out path); // SIGDN_FILESYSPATH
            return path;
        } finally {
            Marshal.ReleaseComObject(dlg);
        }
    }
}
"@
$owner = New-Object System.Windows.Forms.Form
$owner.Text = 'YT Media Downloader'
$owner.FormBorderStyle = 'None'
$owner.ShowInTaskbar = $true
$owner.TopMost = $true
$owner.Opacity = 0
$owner.StartPosition = 'CenterScreen'
$owner.Size = New-Object System.Drawing.Size(1, 1)
$owner.Show()
$owner.BringToFront()
$owner.Activate()
$picked = [ModernFolderPicker]::Pick($owner.Handle, $env:YTDL_PICK_INIT, 'Select Download Folder — YT Media Downloader')
$owner.Close()
$owner.Dispose()
if ($picked) {
    [Console]::Out.WriteLine($picked)
}
"""
            env = os.environ.copy()
            env["YTDL_PICK_INIT"] = initial
            cf = getattr(subprocess, "CREATE_NO_WINDOW", 0)
            rc, stdout, _ = _run_picker_subprocess(
                ["powershell", "-NoProfile", "-STA", "-Command", ps_script],
                env=env,
                creationflags=cf,
                timeout=300,
            )
            if rc == 0:
                out = (stdout or "").strip()
                if out:
                    selected = out
                else:
                    return None
        except Exception:
            selected = None

    # Non-Windows (or fallback if PowerShell unavailable): run isolated --pick-folder helper
    if selected is None:
        tmp_out_path = None
        try:
            tmp = tempfile.NamedTemporaryFile(mode="w", suffix=".ytpick", delete=False, encoding="utf-8")
            tmp_out_path = tmp.name
            tmp.close()
            if getattr(sys, "frozen", False):
                pick_cmd = [sys.executable, "--pick-folder", initial, tmp_out_path]
            else:
                pick_cmd = [sys.executable, os.path.abspath(__file__), "--pick-folder", initial, tmp_out_path]
            cf = getattr(subprocess, "CREATE_NO_WINDOW", 0) if IS_WINDOWS else 0
            rc, _, _ = _run_picker_subprocess(pick_cmd, creationflags=cf, timeout=300)
            if rc == 0 and os.path.exists(tmp_out_path):
                with open(tmp_out_path, "r", encoding="utf-8") as rf:
                    picked = rf.read().strip()
                    if picked:
                        selected = picked
        except Exception:
            pass
        finally:
            if tmp_out_path and os.path.exists(tmp_out_path):
                try:
                    os.remove(tmp_out_path)
                except Exception:
                    pass

    # Linux/macOS native fallbacks if Tkinter subprocess returned nothing
    if not selected and not IS_WINDOWS:
        if platform.system() == "Darwin":
            try:
                rc, stdout, _ = _run_picker_subprocess(
                    ["osascript", "-e", f'POSIX path of (choose folder with prompt "Select Download Folder" default location POSIX file "{initial}")'],
                    timeout=300,
                )
                if rc == 0 and (stdout or "").strip():
                    selected = stdout.strip()
            except Exception:
                pass
        else:
            for tool_cmd in (
                ["zenity", "--file-selection", "--directory", "--title=Select Download Folder — YT Media Downloader", f"--filename={initial}/"],
                ["kdialog", "--getexistingdirectory", initial, "--title", "Select Download Folder — YT Media Downloader"],
            ):
                if shutil.which(tool_cmd[0]):
                    try:
                        rc, stdout, _ = _run_picker_subprocess(tool_cmd, timeout=300)
                        if rc == 0 and (stdout or "").strip():
                            selected = stdout.strip()
                        break
                    except Exception:
                        pass

    if selected and os.path.exists(selected) and os.path.isdir(selected):
        return os.path.abspath(selected)

    return None

def update_in_memory_cookies(cookies_list):
    """Sanitize and format cookies into a Netscape Cookie string in RAM only (0 disk persistence)."""
    global IN_MEMORY_COOKIES_NETSCAPE
    if not cookies_list or not isinstance(cookies_list, list):
        return

    netscape_lines = [
        "# Netscape HTTP Cookie File",
        "# https://curl.haxx.se/docs/http-cookies.html",
        "# Generated dynamically in-memory by YT Media Downloader",
        ""
    ]
    count = 0
    for c in cookies_list:
        if not isinstance(c, dict):
            continue
        name = c.get("name")
        if not name or name in DISCARD_COOKIES or name.startswith("__Secure-"):
            continue
        value = str(c.get("value", ""))
        domain = str(c.get("domain") or ".youtube.com")
        path = str(c.get("path") or "/")
        secure = "TRUE" if c.get("secure") else "FALSE"
        include_subdomains = "TRUE" if domain.startswith(".") else "FALSE"
        try:
            expiration = str(int(c.get("expirationDate") or (time.time() + 86400 * 365)))
        except Exception:
            expiration = str(int(time.time() + 86400 * 365))

        line = f"{domain}\t{include_subdomains}\t{path}\t{secure}\t{expiration}\t{name}\t{value}"
        netscape_lines.append(line)
        count += 1

    if count > 0:
        with COOKIES_LOCK:
            IN_MEMORY_COOKIES_NETSCAPE = "\n".join(netscape_lines) + "\n"
        print(f"[YTDL-Security] Updated in-memory Netscape cookies: {count} entries (RAM only)")

def _get_current_netscape_cookies():
    with COOKIES_LOCK:
        return IN_MEMORY_COOKIES_NETSCAPE

def _run_ytdlp_cmd(args, timeout=None, use_cookies=True, remote_ejs=False, player_clients=None):
    """Run yt-dlp with JS runtime, optional cookies/PO-Token, and optional remote EJS/client overrides."""
    cmd = [YTDLP_BIN] + list(args)

    js_args = get_js_runtime_args()
    if js_args:
        cmd.extend(js_args)

    if remote_ejs:
        cmd.extend(["--remote-components", "ejs:github"])

    po_token_str = _get_current_po_token()
    youtube_args = []
    if use_cookies and po_token_str:
        youtube_args.append(f"po_token=web+{po_token_str}")
    if player_clients:
        youtube_args.append(f"player_client={player_clients}")
    if youtube_args:
        cmd.extend(["--extractor-args", f"youtube:{';'.join(youtube_args)}"])

    temp_cookie_path = None
    if use_cookies:
        netscape_str = _get_current_netscape_cookies()
        browser_cookies = get_browser_cookies_args()
        if browser_cookies:
            cmd.extend(browser_cookies)
        elif netscape_str:
            try:
                tmp = tempfile.NamedTemporaryFile(mode="w", suffix=".ytck", delete=False, encoding="utf-8")
                tmp.write(netscape_str)
                tmp.close()
                temp_cookie_path = tmp.name
                cmd.extend(["--cookies", temp_cookie_path])
            except Exception as e:
                print(f"[YTDL] Error creating ephemeral cookie temp file: {e}")

    try:
        res = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout, **_subprocess_kwargs)
        return res
    finally:
        if temp_cookie_path and os.path.exists(temp_cookie_path):
            try:
                os.remove(temp_cookie_path)
            except Exception:
                pass


def _run_ytdlp_with_fallbacks(args, timeout=None, player_clients_fallback="android_vr,android,ios,mweb,web"):
    """Run yt-dlp with automatic fallbacks for player JS updates and cookie/client blocks."""
    strategies = [
        {"use_cookies": True, "remote_ejs": False, "player_clients": None},
        {"use_cookies": True, "remote_ejs": True, "player_clients": None},
        {"use_cookies": False, "remote_ejs": True, "player_clients": player_clients_fallback},
    ]
    first_res = None
    last_res = None
    for strat in strategies:
        try:
            res = _run_ytdlp_cmd(args, timeout=timeout, **strat)
        except subprocess.TimeoutExpired:
            res = subprocess.CompletedProcess(args, 1, stdout="", stderr="yt-dlp attempt timed out")
        if first_res is None:
            first_res = res
        last_res = res
        if res.returncode == 0 and res.stdout and res.stdout.strip():
            return res
    # Prefer original error if cookieless retry hit an auth/age gate
    if last_res and first_res and "Sign in to confirm" in (last_res.stderr or "") and "Sign in to confirm" not in (first_res.stderr or ""):
        return first_res
    return last_res


_INFO_CACHE = {}
_INFO_CACHE_LOCK = threading.Lock()
_INFLIGHT_EXTRACTIONS = {}
_INFO_CACHE_TTL = 180.0
_INFO_CACHE_MAX = 50
_VIDEO_METADATA_TIMEOUT = 60.0


class VideoMetadataTimeout(Exception):
    pass


class _QuietYtdlpLogger:
    def debug(self, msg):
        pass

    def warning(self, msg):
        pass

    def error(self, msg):
        pass


def _canonical_video_key(url):
    vid = _extract_video_id(url)
    if vid:
        return f"yt:{vid}"
    return (url or "").strip()


def _extract_info_inprocess_single(url, use_cookies=False, remote_ejs=False, player_clients=None):
    """Run in-process yt_dlp.YoutubeDL extraction without subprocess startup overhead."""
    if _yt_dlp_lib is None:
        return None, "yt_dlp library unavailable"

    ydl_opts = {
        "quiet": True,
        "no_warnings": True,
        "noplaylist": True,
        "logger": _QuietYtdlpLogger(),
        "skip_download": True,
        "socket_timeout": 10,
    }
    js_dict = _get_js_runtime_dict()
    if js_dict:
        ydl_opts["js_runtimes"] = js_dict
    if remote_ejs:
        ydl_opts["remote_components"] = ["ejs:github"]

    youtube_ea = {}
    po_token_str = _get_current_po_token()
    if use_cookies and po_token_str:
        youtube_ea["po_token"] = [f"web+{po_token_str}"]
    if player_clients:
        youtube_ea["player_client"] = [c.strip() for c in player_clients.split(",") if c.strip()]
    if youtube_ea:
        ydl_opts["extractor_args"] = {"youtube": youtube_ea}

    temp_cookie_path = None
    if use_cookies:
        cfb = _get_cookiesfrombrowser_tuple()
        netscape_str = _get_current_netscape_cookies()
        if cfb:
            ydl_opts["cookiesfrombrowser"] = cfb
        elif netscape_str:
            try:
                tmp = tempfile.NamedTemporaryFile(mode="w", suffix=".ytck", delete=False, encoding="utf-8")
                tmp.write(netscape_str)
                tmp.close()
                temp_cookie_path = tmp.name
                ydl_opts["cookiefile"] = temp_cookie_path
            except Exception:
                pass

    try:
        with _yt_dlp_lib.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=False)
            if info:
                return ydl.sanitize_info(info), None
            return None, "Empty video info"
    except Exception as e:
        return None, str(e)
    finally:
        if temp_cookie_path and os.path.exists(temp_cookie_path):
            try:
                os.remove(temp_cookie_path)
            except Exception:
                pass


def _extract_video_json(target_url, deadline):
    """Extract raw yt-dlp info dict using fast in-process library first, with CLI fallback."""
    if _yt_dlp_lib is not None:
        # Cookieless first: ~1-2s faster and returns full 144p-4K format list without reading browser DB.
        # Falls back to browser cookies & remote EJS if auth/age-gate/solver requires them.
        strategies = [
            {"use_cookies": False, "remote_ejs": False, "player_clients": None},
            {"use_cookies": True, "remote_ejs": False, "player_clients": None},
            {"use_cookies": True, "remote_ejs": True, "player_clients": None},
            {"use_cookies": False, "remote_ejs": True, "player_clients": "android_vr,android,ios,mweb,web"},
        ]
        last_err = None
        best_info = None
        best_res_count = -1
        for strat in strategies:
            if time.monotonic() >= deadline:
                break
            info, err = _extract_info_inprocess_single(target_url, **strat)
            if info:
                fmts = _extract_video_formats(info)
                res_count = len(set(f["resolution"] for f in fmts))
                if res_count > best_res_count:
                    best_info = info
                    best_res_count = res_count
                if res_count > 1:
                    return info, None
            elif err:
                last_err = err
        if best_info is not None:
            return best_info, None
        if last_err:
            return None, last_err

    # Fallback to external yt-dlp binary (when yt_dlp Python library is not installed)
    res = _run_ytdlp_with_fallbacks(
        ["--dump-json", "--no-warnings", "--no-playlist", target_url],
        timeout=15,
        player_clients_fallback="android_vr,android,ios,mweb,web"
    )
    if res.returncode != 0 or not (res.stdout or "").strip():
        err_msg = res.stderr.strip() if res.stderr else f"Error executing yt-dlp (exit code {res.returncode})"
        return None, err_msg
    return json.loads(res.stdout), None


def _extract_video_json_uncached(url, deadline):
    vid = _extract_video_id(url)
    target_url = f"https://www.youtube.com/watch?v={vid}" if vid and "list=" in url else url
    info, err = _extract_video_json(target_url, deadline)
    if not info:
        return info, err

    formats = _extract_video_formats(info)
    if len({f["resolution"] for f in formats}) > 1:
        return info, None

    # Try the extra format lookup within the same deadline as the primary extraction.
    remaining = deadline - time.monotonic()
    if remaining <= 1:
        return info, None

    try:
        retry = _run_ytdlp_cmd(
            ["--dump-json", "--no-warnings", "--no-playlist", target_url],
            timeout=min(10, remaining - 1),
            use_cookies=False,
            remote_ejs=True,
            player_clients="android_vr,android,ios,mweb,web",
        )
        if retry.returncode == 0 and retry.stdout.strip():
            retry_info = json.loads(retry.stdout)
            if len(_extract_video_formats(retry_info)) > len(formats):
                return retry_info, None
    except (OSError, subprocess.TimeoutExpired, ValueError):
        pass
    return info, None


def _run_video_extraction(key, url, deadline, result):
    try:
        info, err = _extract_video_json_uncached(url, deadline)
    except Exception as exc:
        info, err = None, str(exc) or "Failed to fetch video metadata"

    with _INFO_CACHE_LOCK:
        finished_at = time.monotonic()
        if finished_at >= deadline:
            result.set_exception(VideoMetadataTimeout())
        else:
            if info and not err:
                if len(_INFO_CACHE) >= _INFO_CACHE_MAX:
                    oldest_key = min(_INFO_CACHE, key=lambda k: _INFO_CACHE[k]["ts"])
                    _INFO_CACHE.pop(oldest_key, None)
                _INFO_CACHE[key] = {"ts": finished_at, "info": info}
            result.set_result((info, err))
        _INFLIGHT_EXTRACTIONS.pop(key)


def _get_or_extract_video_json(url):
    """Give /info and /formats the same extraction result and deadline."""
    key = _canonical_video_key(url)
    with _INFO_CACHE_LOCK:
        now = time.monotonic()
        cached = _INFO_CACHE.get(key)
        if cached and now - cached["ts"] < _INFO_CACHE_TTL:
            return cached["info"], None

        inflight = _INFLIGHT_EXTRACTIONS.get(key)
        if inflight is None:
            result = Future()
            deadline = now + _VIDEO_METADATA_TIMEOUT
            worker = threading.Thread(target=_run_video_extraction, args=(key, url, deadline, result), daemon=True)
            _INFLIGHT_EXTRACTIONS[key] = (deadline, result)
            try:
                worker.start()
            except Exception:
                _INFLIGHT_EXTRACTIONS.pop(key)
                raise
        else:
            deadline, result = inflight

    try:
        return result.result(timeout=max(0, deadline - time.monotonic()))
    except FutureTimeoutError:
        raise VideoMetadataTimeout() from None


def _fetch_video_info(url):
    """Fetch metadata and chapters for a YouTube video."""
    info, err_msg = _get_or_extract_video_json(url)
    if err_msg or not info:
        return None, err_msg or "Failed to fetch video info"
    chapters = []
    for idx, ch in enumerate(info.get("chapters") or []):
        chapters.append({
            "index": idx + 1,
            "title": ch.get("title", f"Chapter {idx + 1}"),
            "start_time": ch.get("start_time", 0),
            "end_time": ch.get("end_time", 0)
        })
    return {
        "title": info.get("title", "YouTube Video"),
        "duration": info.get("duration", 0),
        "thumbnail": info.get("thumbnail", ""),
        "uploader": info.get("uploader", ""),
        "chapters": chapters
    }, None


def _fetch_video_formats(url):
    """Fetch available video/audio formats, subtitles, and audio tracks."""
    info, err_msg = _get_or_extract_video_json(url)
    if err_msg or not info:
        return None, err_msg or "Failed to fetch video formats"
    return {
        "formats": _extract_video_formats(info),
        "title": info.get("title", "Video"),
        "subtitles": list((info.get("subtitles") or {}).keys()),
        "automatic_captions": list((info.get("automatic_captions") or {}).keys()),
        "audio_tracks": _extract_audio_tracks(info)
    }, None

# Default download directory (Documents/YTDownloader)
DOCUMENTS_DIR = os.path.join(os.path.expanduser("~"), "Documents")
DEFAULT_DOWNLOAD_DIR = os.path.join(DOCUMENTS_DIR, "YTDownloader")
os.makedirs(DEFAULT_DOWNLOAD_DIR, exist_ok=True)
UPDATES_DIR = os.path.join(DEFAULT_DOWNLOAD_DIR, "Updates")
os.makedirs(UPDATES_DIR, exist_ok=True)

# ─── Update System (Safe, AV-Friendly) ───────────────────────────
GITHUB_REPO = "BlaxDEV/YT-Media-Downloader"
update_cache = {"timestamp": 0, "data": None}
update_download_state = {
    "status": "idle",
    "progress": 0.0,
    "downloaded_bytes": 0,
    "total_bytes": 0,
    "file_path": None,
    "error": None
}
update_download_lock = threading.Lock()

def _parse_version(v_str):
    if not v_str:
        return (0,)
    clean = re.sub(r'^[vV]', '', str(v_str).strip())
    parts = []
    for p in clean.split('.'):
        digits = re.match(r'^\d+', p)
        if digits:
            try:
                parts.append(int(digits.group(0)))
            except ValueError:
                parts.append(0)
        else:
            parts.append(0)
    return tuple(parts)

def check_for_updates(force=False):
    global update_cache
    now = time.time()
    if not force and update_cache["data"] and (now - update_cache["timestamp"] < 3600):
        return update_cache["data"]

    api_url = f"https://api.github.com/repos/{GITHUB_REPO}/releases/latest"
    req = urllib.request.Request(
        api_url,
        headers={
            "User-Agent": f"YT-Media-Downloader/{VERSION}",
            "Accept": "application/vnd.github.v3+json"
        }
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as response:
            if response.status != 200:
                raise Exception(f"GitHub API returned status {response.status}")
            data = json.loads(response.read().decode("utf-8"))

        tag = data.get("tag_name", "").strip()
        latest_clean = re.sub(r'^[vV]', '', tag)
        current_parsed = _parse_version(VERSION)
        latest_parsed = _parse_version(latest_clean)
        is_newer = latest_parsed > current_parsed

        is_win = platform.system() == "Windows"
        assets = data.get("assets") or []
        target_asset = None
        for asset in assets:
            name = asset.get("name", "")
            if is_win:
                if name.endswith(".exe") and ("Win" in name or "Setup" in name or "YT_Downloader" in name):
                    target_asset = asset
                    break
            else:
                if (name.endswith(".tar.gz") or name.endswith(".sh")) and ("Linux" in name or "YT_Downloader" in name):
                    target_asset = asset
                    break

        if not target_asset and assets:
            target_asset = assets[0]

        result = {
            "status": "ok",
            "update_available": is_newer,
            "current_version": VERSION,
            "latest_version": latest_clean,
            "tag_name": tag,
            "title": data.get("name") or f"Versión {tag}",
            "notes": (data.get("body") or "").strip(),
            "html_url": data.get("html_url") or f"https://github.com/{GITHUB_REPO}/releases/latest",
            "asset_name": target_asset.get("name") if target_asset else "",
            "download_url": target_asset.get("browser_download_url") if target_asset else "",
            "asset_size": target_asset.get("size") if target_asset else 0,
            "published_at": data.get("published_at", "")
        }
        update_cache["timestamp"] = now
        update_cache["data"] = result
        return result
    except Exception as e:
        if update_cache["data"]:
            return update_cache["data"]
        return {
            "status": "error",
            "update_available": False,
            "current_version": VERSION,
            "error": str(e)
        }

def _download_update_worker(download_url, dest_path):
    global update_download_state
    try:
        req = urllib.request.Request(
            download_url,
            headers={"User-Agent": f"YT-Media-Downloader/{VERSION}"}
        )
        with urllib.request.urlopen(req, timeout=30) as resp:
            total_size = int(resp.headers.get("Content-Length", 0))
            with update_download_lock:
                update_download_state["status"] = "downloading"
                update_download_state["total_bytes"] = total_size
                update_download_state["downloaded_bytes"] = 0
                update_download_state["progress"] = 0.0
                update_download_state["file_path"] = dest_path
                update_download_state["error"] = None

            downloaded = 0
            chunk_size = 65536
            temp_path = dest_path + ".part"
            with open(temp_path, "wb") as f:
                while True:
                    chunk = resp.read(chunk_size)
                    if not chunk:
                        break
                    f.write(chunk)
                    downloaded += len(chunk)
                    pct = round((downloaded / total_size) * 100, 1) if total_size > 0 else 50.0
                    with update_download_lock:
                        update_download_state["downloaded_bytes"] = downloaded
                        update_download_state["progress"] = pct

            if os.path.exists(dest_path):
                try:
                    os.remove(dest_path)
                except Exception:
                    pass
            os.replace(temp_path, dest_path)

        with update_download_lock:
            update_download_state["status"] = "ready"
            update_download_state["progress"] = 100.0
            update_download_state["file_path"] = dest_path
    except Exception as e:
        with update_download_lock:
            update_download_state["status"] = "error"
            update_download_state["error"] = str(e)

# In-memory job tracking and persistent disk history
jobs = {}
jobs_lock = threading.Lock()
history = []
history_lock = threading.Lock()
HISTORY_FILE = os.path.join(DEFAULT_DOWNLOAD_DIR, ".ytdl_history.json")

def _load_history():
    global history
    try:
        if os.path.exists(HISTORY_FILE):
            with open(HISTORY_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
                if isinstance(data, list):
                    history = data[:100]
    except Exception:
        history = []

def _clean_history_item(item):
    if not isinstance(item, dict):
        return {}
    cleaned = dict(item)
    cleaned.pop("process", None)
    return cleaned

def _save_history():
    try:
        clean_list = [_clean_history_item(h) for h in history[:100]]
        with open(HISTORY_FILE, "w", encoding="utf-8") as f:
            json.dump(clean_list, f, ensure_ascii=False, indent=2)
    except Exception:
        pass

def _check_item_exists(item):
    out_dir = item.get("output_dir") or DEFAULT_DOWNLOAD_DIR
    if not os.path.exists(out_dir):
        return False
    fname = item.get("filename")
    if fname and os.path.exists(fname):
        return True
    if fname and os.path.exists(os.path.join(out_dir, os.path.basename(fname))):
        return True
    if os.path.exists(out_dir):
        title = item.get("title", "")
        if not title or title == "Descargando...":
            return True
        t_clean = "".join(c for c in title if c.isalnum()).lower()
        if not t_clean or len(t_clean) <= 2:
            return True
        try:
            for f in os.listdir(out_dir):
                f_clean = "".join(c for c in f if c.isalnum()).lower()
                if t_clean[:12] in f_clean or f_clean.startswith(t_clean[:10]):
                    return True
        except Exception:
            pass
    return False

_load_history()

download_queue = queue.Queue()

def cancel_job(job_id):
    """Cancels an active or queued download job, terminating any running process and updating history."""
    with jobs_lock:
        job = jobs.get(job_id)
        if job:
            job["cancelled"] = True
            job["status"] = "cancelled"
            job["progress"] = 0.0
            job["error"] = "Cancelled by user"

    if job:
        proc = job.get("process")
        if proc and proc.poll() is None:
            try:
                if IS_WINDOWS:
                    subprocess.run(
                        ["taskkill", "/F", "/T", "/PID", str(proc.pid)],
                        capture_output=True,
                        creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0)
                    )
                else:
                    proc.terminate()
                    try:
                        proc.wait(timeout=2)
                    except subprocess.TimeoutExpired:
                        proc.kill()
            except Exception as e:
                print(f"[YTDL] Error terminating process for {job_id}: {e}")

    with history_lock:
        found = False
        for h in history:
            if h.get("id") == job_id:
                h["status"] = "cancelled"
                h["progress"] = 0.0
                h["error"] = "Cancelled by user"
                found = True
                break
        _save_history()

    if job:
        fname = job.get("filename")
        if fname:
            part_file = f"{fname}.part"
            for fpath in (fname, part_file):
                if os.path.exists(fpath):
                    try:
                        os.remove(fpath)
                    except Exception:
                        pass
        return True
    return found

class ThreadingHTTPServer(ThreadingMixIn, HTTPServer):
    daemon_threads = True
    allow_reuse_address = True

class YTDLRequestHandler(BaseHTTPRequestHandler):
    def _send_cors_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Access-Control-Request-Private-Network")
        self.send_header("Access-Control-Allow-Private-Network", "true")

    def _send_json(self, data, status_code=200):
        body = json.dumps(data).encode("utf-8")
        self.send_response(status_code)
        self._send_cors_headers()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self._send_cors_headers()
        self.end_headers()

    def _send_video_metadata(self, url, fetch):
        if not url:
            self._send_json({"error": "URL is required"}, status_code=400)
            return
        try:
            data, error = fetch(url)
        except VideoMetadataTimeout:
            self._send_json({
                "error": "Video metadata lookup timed out",
                "code": "metadata_timeout",
            }, status_code=504)
            return
        except Exception as exc:
            data, error = None, str(exc) or "Failed to fetch video metadata"

        if error:
            self._send_json({"error": error}, status_code=500)
        else:
            self._send_json(data)

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path
        query = parse_qs(parsed.query)

        if path == "/ping" or path == "/status":
            self._send_json({
                "status": "ok",
                "version": VERSION,
                "platform": platform.system(),
                "has_cookies": bool(_get_current_netscape_cookies()),
                "has_potoken": bool(_get_current_po_token()),
                "features": ["po_token", "playlist_queue", "audio_studio", "trimming", "cookie_bypass"]
            })

        elif path == "/history":
            with history_lock:
                history_data = []
                for job in history:
                    item = _clean_history_item(job)
                    live_job = jobs.get(item.get("id"))
                    if live_job:
                        item["progress"] = live_job.get("progress", item.get("progress", 0))
                        item["status"] = live_job.get("status", item.get("status"))
                    if item.get("status") == "complete":
                        item["file_exists"] = _check_item_exists(item)
                    else:
                        item["file_exists"] = True
                    history_data.append(item)
                self._send_json({"downloads": history_data, "history": history_data})

        elif path == "/info":
            self._send_video_metadata(query.get("url", [""])[0], _fetch_video_info)

        elif path == "/formats":
            self._send_video_metadata(query.get("url", [""])[0], _fetch_video_formats)

        elif path == "/check_update":
            force = query.get("force", ["false"])[0] == "true"
            res = check_for_updates(force=force)
            self._send_json(res)

        elif path == "/update_progress":
            with update_download_lock:
                state_copy = dict(update_download_state)
            self._send_json(state_copy)

        elif path == "/progress":
            job_id = query.get("id", [""])[0]
            job = jobs.get(job_id)
            if not job:
                self._send_json({"error": "Job not found"}, status_code=404)
                return
            self._send_json({
                "progress": job["progress"],
                "status": job["status"],
                "output_dir": job["output_dir"]
            })

        else:
            self._send_json({"error": "Invalid path"}, status_code=404)

    def do_POST(self):
        parsed = urlparse(self.path)
        path = parsed.path

        content_length = int(self.headers.get("Content-Length", 0))
        body_data = self.rfile.read(content_length)
        try:
            body = json.loads(body_data.decode("utf-8"))
        except:
            body = {}

        # Ingest and sanitize in-memory cookies if transmitted
        cookies_data = body.get("cookies")
        if cookies_data and isinstance(cookies_data, list):
            update_in_memory_cookies(cookies_data)

        # Ingest PO-Token if transmitted
        potoken_data = body.get("po_token") or body.get("potoken")
        if potoken_data:
            update_po_token(potoken_data)

        if path == "/cookies" or path == "/po_token":
            self._send_json({"status": "ok", "has_potoken": bool(_get_current_po_token())})

        elif path == "/info":
            self._send_video_metadata(body.get("url"), _fetch_video_info)

        elif path == "/formats":
            self._send_video_metadata(body.get("url"), _fetch_video_formats)

        elif path == "/playlist_info":
            url = body.get("url")
            if not url:
                self._send_json({"error": "URL is required"}, status_code=400)
                return
            try:
                items = []
                playlist_title = "Playlist"
                entries = None
                if _yt_dlp_lib is not None:
                    try:
                        pl_opts = {
                            "quiet": True,
                            "no_warnings": True,
                            "extract_flat": "in_playlist",
                            "playlistend": 100,
                            "logger": _QuietYtdlpLogger(),
                        }
                        with _yt_dlp_lib.YoutubeDL(pl_opts) as ydl:
                            pl_info = ydl.extract_info(url, download=False)
                        if pl_info:
                            playlist_title = pl_info.get("title") or playlist_title
                            entries = list(pl_info.get("entries") or [])
                    except Exception:
                        entries = None

                if entries is not None:
                    for idx, item_json in enumerate(entries):
                        if not isinstance(item_json, dict):
                            continue
                        p_title = item_json.get("playlist_title") or item_json.get("playlist")
                        if p_title:
                            playlist_title = p_title
                        v_id = item_json.get("id") or _extract_video_id(item_json.get("url") or "")
                        v_url = f"https://www.youtube.com/watch?v={v_id}" if v_id else (item_json.get("url") or url)
                        dur_val = item_json.get("duration") or 0
                        dur_str = item_json.get("duration_string") or (f"{int(dur_val//60)}:{int(dur_val%60):02d}" if dur_val else "")
                        items.append({
                            "index": idx + 1,
                            "id": v_id,
                            "title": item_json.get("title") or f"Video {idx + 1}",
                            "duration_str": dur_str,
                            "url": v_url
                        })
                else:
                    res = _run_ytdlp_with_fallbacks(["--flat-playlist", "--dump-json", "--no-warnings", "--playlist-end", "100", url])
                    if res.returncode != 0:
                        err_msg = res.stderr.strip() if res.stderr else f"Error fetching playlist info (exit code {res.returncode})"
                        self._send_json({"error": err_msg}, status_code=500)
                        return

                    lines = [line.strip() for line in res.stdout.strip().split("\n") if line.strip()]
                    for idx, line in enumerate(lines):
                        try:
                            item_json = json.loads(line)
                            p_title = item_json.get("playlist_title") or item_json.get("playlist")
                            if p_title:
                                playlist_title = p_title

                            v_id = item_json.get("id") or _extract_video_id(item_json.get("url") or "")
                            v_url = f"https://www.youtube.com/watch?v={v_id}" if v_id else (item_json.get("url") or url)
                            dur_val = item_json.get("duration") or 0
                            dur_str = item_json.get("duration_string") or (f"{int(dur_val//60)}:{int(dur_val%60):02d}" if dur_val else "")

                            items.append({
                                "index": idx + 1,
                                "id": v_id,
                                "title": item_json.get("title") or f"Video {idx + 1}",
                                "duration_str": dur_str,
                                "url": v_url
                            })
                        except Exception:
                            pass

                self._send_json({
                    "status": "ok",
                    "playlist_title": playlist_title,
                    "total_videos": len(items),
                    "items": items
                })
            except Exception as e:
                self._send_json({"error": f"Error fetching playlist: {str(e)}"}, status_code=500)

        elif path == "/frame_grab":
            url = body.get("url")
            timestamp = body.get("timestamp", 0)
            title = body.get("title", "Frame")
            out_dir = body.get("output_dir") or DEFAULT_DOWNLOAD_DIR
            os.makedirs(out_dir, exist_ok=True)
            try:
                clean_title = "".join(c for c in title if c.isalnum() or c in " -_()").strip() or "frame"
                time_str = f"{int(float(timestamp))}s"
                out_path = os.path.join(out_dir, f"{clean_title} - Frame {time_str}.png")
                
                if body.get("data_url"):
                    import base64
                    header, encoded = body["data_url"].split(",", 1) if "," in body["data_url"] else ("", body["data_url"])
                    data = base64.b64decode(encoded)
                    with open(out_path, "wb") as f:
                        f.write(data)
                else:
                    stream_res = _run_ytdlp_with_fallbacks(["--no-warnings", "-g", "-f", "bestvideo/best", url])
                    if stream_res.returncode != 0:
                        raise Exception(stream_res.stderr or "Error extracting stream URL")
                    stream_url = stream_res.stdout.strip().split("\n")[0]
                    ff_cmd = [FFMPEG_BIN, "-y", "-ss", str(timestamp), "-i", stream_url, "-vframes", "1", "-q:v", "2", out_path]
                    subprocess.run(ff_cmd, capture_output=True, check=True, **_subprocess_kwargs)
                self._send_json({"status": "ok", "path": out_path})
            except Exception as e:
                self._send_json({"error": str(e)}, status_code=500)

        elif path == "/download":
            url = body.get("url")
            if not url:
                self._send_json({"error": "URL is required"}, status_code=400)
                return

            job_id = str(uuid.uuid4())[:8]
            out_dir = body.get("output_dir") or DEFAULT_DOWNLOAD_DIR
            os.makedirs(out_dir, exist_ok=True)

            import datetime
            now_dt = datetime.datetime.now()
            date_str = now_dt.strftime("%d/%m/%Y")
            time_str = now_dt.strftime("%H:%M")
            timestamp_str = f"{date_str} {time_str}"

            video_id = _extract_video_id(url)
            thumb_url = body.get("thumbnail")
            if not thumb_url and video_id:
                thumb_url = f"https://i.ytimg.com/vi/{video_id}/mqdefault.jpg"

            fmt_type = body.get("type", "video")
            quality = body.get("quality", "1080p" if fmt_type == "video" else "320k")
            fmt_ext = (body.get("ext") or body.get("audio_format") or "MP4").upper()
            duration_val = body.get("duration") or body.get("duration_str") or ""

            initial_status = "processing" if download_queue.empty() else "queued"

            job_entry = {
                "id": job_id,
                "url": url,
                "title": body.get("title", "Downloading..."),
                "type": fmt_type,
                "quality": quality,
                "format": fmt_ext,
                "duration": duration_val,
                "thumbnail": thumb_url,
                "date": date_str,
                "timestamp_str": timestamp_str,
                "filesize_str": "",
                "progress": 0.0,
                "status": initial_status,
                "output_dir": out_dir
            }

            with jobs_lock:
                jobs[job_id] = dict(job_entry)

            with history_lock:
                history.insert(0, dict(job_entry))
                active_ids = {j_id for j_id, j in jobs.items() if j.get("status") in ("processing", "queued")}
                while len(history) > 100:
                    evicted = False
                    for idx in range(len(history) - 1, -1, -1):
                        if history[idx].get("id") not in active_ids:
                            history.pop(idx)
                            evicted = True
                            break
                    if not evicted:
                        break
                _save_history()

            download_queue.put((job_id, body))

            self._send_json({"id": job_id, "status": initial_status})

        elif path == "/download_batch":
            items = body.get("items")
            if not items or not isinstance(items, list):
                self._send_json({"error": "Items list is required"}, status_code=400)
                return

            out_dir = body.get("output_dir") or DEFAULT_DOWNLOAD_DIR
            os.makedirs(out_dir, exist_ok=True)

            fmt_type = body.get("type", "video")
            quality = body.get("quality", "1080p" if fmt_type == "video" else "320k")
            fmt_ext = (body.get("ext") or body.get("audio_format") or "MP4").upper()

            import datetime
            now_dt = datetime.datetime.now()
            date_str = now_dt.strftime("%d/%m/%Y")
            time_str = now_dt.strftime("%H:%M")
            timestamp_str = f"{date_str} {time_str}"

            created_jobs = []
            with history_lock, jobs_lock:
                for idx, item in enumerate(items):
                    item_url = item.get("url") or (f"https://www.youtube.com/watch?v={item.get('id')}" if item.get('id') else "")
                    if not item_url:
                        continue
                    job_id = str(uuid.uuid4())[:8]
                    v_id = item.get("id") or _extract_video_id(item_url)
                    thumb_url = item.get("thumbnail") or (f"https://i.ytimg.com/vi/{v_id}/mqdefault.jpg" if v_id else "")

                    item_body = dict(body)
                    item_body.pop("items", None)
                    item_body["url"] = item_url
                    item_body["title"] = item.get("title") or f"Video {idx + 1}"
                    item_body["duration_str"] = item.get("duration_str") or ""
                    item_body["thumbnail"] = thumb_url
                    item_body["is_playlist"] = False
                    # Remove active-player-only parameters
                    item_body.pop("format_id", None)
                    item_body.pop("trim_a", None)
                    item_body.pop("trim_b", None)
                    item_body.pop("trim_start", None)
                    item_body.pop("trim_end", None)
                    item_body.pop("trim_ranges", None)
                    item_body.pop("split_chapters", None)
                    item_body.pop("chapters", None)

                    initial_status = "processing" if (idx == 0 and download_queue.empty()) else "queued"

                    job_entry = {
                        "id": job_id,
                        "url": item_url,
                        "title": item_body["title"],
                        "type": fmt_type,
                        "quality": quality,
                        "format": fmt_ext,
                        "duration": item_body["duration_str"],
                        "thumbnail": thumb_url,
                        "date": date_str,
                        "timestamp_str": timestamp_str,
                        "filesize_str": "",
                        "progress": 0.0,
                        "status": initial_status,
                        "output_dir": out_dir
                    }
                    jobs[job_id] = dict(job_entry)
                    history.insert(0, dict(job_entry))
                    download_queue.put((job_id, item_body))
                    created_jobs.append({"id": job_id, "title": job_entry["title"], "url": item_url})

                active_ids = {j_id for j_id, j in jobs.items() if j.get("status") in ("processing", "queued")}
                while len(history) > 100:
                    evicted = False
                    for i in range(len(history) - 1, -1, -1):
                        if history[i].get("id") not in active_ids:
                            history.pop(i)
                            evicted = True
                            break
                    if not evicted:
                        break
                _save_history()

            self._send_json({
                "status": "ok",
                "count": len(created_jobs),
                "jobs": created_jobs
            })

        elif path == "/select_folder":
            curr = body.get("current_dir") or DEFAULT_DOWNLOAD_DIR
            chosen = select_output_folder(curr)
            if chosen:
                self._send_json({"folder": chosen, "cancelled": False, "status": "ok"})
            else:
                self._send_json({"folder": None, "cancelled": True, "status": "cancelled"})

        elif path == "/clear_history":
            with history_lock:
                history.clear()
                _save_history()
            self._send_json({"status": "ok"})

        elif path == "/cancel":
            job_id = body.get("id")
            if not job_id:
                self._send_json({"error": "Job ID is required"}, status_code=400)
                return
            ok = cancel_job(job_id)
            self._send_json({"status": "ok" if ok else "not_found", "cancelled": ok})

        elif path == "/download_update":
            url = body.get("download_url")
            name = body.get("asset_name")
            if not url:
                cached = update_cache.get("data") or {}
                url = cached.get("download_url")
                name = cached.get("asset_name")
            if not url:
                self._send_json({"error": "No download URL provided and no cached update found"}, status_code=400)
                return
            if not name:
                name = f"Setup_YT_Downloader-Win-v{VERSION}.exe" if platform.system() == "Windows" else f"Setup_YT_Downloader-Linux-v{VERSION}.tar.gz"

            dest_path = os.path.join(UPDATES_DIR, name)
            with update_download_lock:
                if update_download_state.get("status") == "downloading":
                    self._send_json({"status": "already_downloading", "progress": update_download_state.get("progress", 0)})
                    return
                update_download_state["status"] = "downloading"
                update_download_state["progress"] = 0.0
                update_download_state["error"] = None
                update_download_state["file_path"] = dest_path

            t = threading.Thread(target=_download_update_worker, args=(url, dest_path), daemon=True)
            t.start()
            self._send_json({"status": "started", "file_path": dest_path})

        elif path == "/install_update":
            with update_download_lock:
                file_path = update_download_state.get("file_path")
            if not file_path or not os.path.exists(file_path):
                file_path = body.get("file_path")
            if not file_path or not os.path.exists(file_path):
                self._send_json({"error": "No downloaded installer file found"}, status_code=400)
                return
            try:
                abs_path = os.path.abspath(file_path)
                if platform.system() == "Windows":
                    os.startfile(abs_path)
                else:
                    subprocess.Popen(["xdg-open", abs_path])
                self._send_json({"status": "ok", "message": "Installer launched", "file_path": abs_path})
            except Exception as e:
                self._send_json({"error": f"Failed to launch installer: {e}"}, status_code=500)

        elif path == "/open_folder":
            folder = body.get("path") or DEFAULT_DOWNLOAD_DIR
            if os.path.exists(folder):
                try:
                    if IS_WINDOWS:
                        os.startfile(folder)
                    elif platform.system() == "Darwin":
                        subprocess.run(["open", folder])
                    else:
                        subprocess.run(["xdg-open", folder])
                    self._send_json({"status": "ok"})
                except Exception as e:
                    self._send_json({"error": str(e)}, status_code=500)
            else:
                self._send_json({"error": "Folder does not exist"}, status_code=404)

        else:
            self._send_json({"error": "Invalid POST path"}, status_code=404)

def _build_download_cmd(body, out_dir, url, ext, fmt_type, is_anim_export, use_cookies=True, remote_ejs=False, player_clients=None):
    """Build yt-dlp download command and optional ephemeral cookie file path."""
    trim_a = body.get("trim_a") or body.get("trim_start")
    trim_b = body.get("trim_b") or body.get("trim_end")
    trim_ranges = body.get("trim_ranges", [])
    split_chapters = body.get("split_chapters", False)
    selected_chapters = body.get("chapters", [])
    lufs_norm = body.get("lufs_norm", False)
    audio_meta = body.get("audio_meta", False)

    cmd = [YTDLP_BIN, "--no-warnings", "--newline", "--progress-template", "%(progress._percent_str)s"]

    # Attach JS runtime for solving YouTube challenges (avoids 403 Forbidden)
    js_args = get_js_runtime_args()
    if js_args:
        cmd.extend(js_args)

    if remote_ejs:
        cmd.extend(["--remote-components", "ejs:github"])

    # Attach PO-Token if present in payload or global memory
    po_token_val = body.get("po_token") or body.get("potoken")
    if po_token_val:
        update_po_token(po_token_val)
    cur_po = _get_current_po_token()
    youtube_args = []
    if use_cookies and cur_po:
        youtube_args.append(f"po_token=web+{cur_po}")
    if player_clients:
        youtube_args.append(f"player_client={player_clients}")
    if youtube_args:
        cmd.extend(["--extractor-args", f"youtube:{';'.join(youtube_args)}"])

    # Playlist & Rate Throttling
    is_playlist = bool(body.get("is_playlist", False))
    if is_playlist:
        sleep_val = body.get("sleep_interval", 3)
        cmd.extend([
            "--sleep-requests", "1.5",
            "--sleep-interval", str(sleep_val),
            "--max-sleep-interval", str(int(sleep_val) + 3)
        ])
    else:
        cmd.append("--no-playlist")
        v_id = _extract_video_id(url)
        if v_id and "list=" in url:
            url = f"https://www.youtube.com/watch?v={v_id}"

    temp_cookie_path = None
    if use_cookies:
        netscape_str = _get_current_netscape_cookies()
        browser_cookies = get_browser_cookies_args()
        if browser_cookies:
            cmd.extend(browser_cookies)
        elif netscape_str:
            try:
                tmp = tempfile.NamedTemporaryFile(mode="w", suffix=".ytck", delete=False, encoding="utf-8")
                tmp.write(netscape_str)
                tmp.close()
                temp_cookie_path = tmp.name
                cmd.extend(["--cookies", temp_cookie_path])
            except Exception as e:
                print(f"[YTDL] Error creating ephemeral cookie temp file for download: {e}")

    if FFMPEG_BIN != "ffmpeg":
        cmd.extend(["--ffmpeg-location", os.path.dirname(FFMPEG_BIN)])

    # Chapters handling
    if split_chapters:
        cmd.append("--split-chapters")
    elif selected_chapters:
        for ch in selected_chapters:
            if ch.get("start") is not None and ch.get("end") is not None:
                cmd.extend(["--download-sections", f"*{ch['start']}-{ch['end']}"])

    # Trimming arguments (Multi-cuts or single cut)
    if not split_chapters and not selected_chapters:
        if trim_ranges and len(trim_ranges) > 0:
            for tr in trim_ranges:
                if isinstance(tr, dict) and tr.get("start") is not None and tr.get("end") is not None:
                    cmd.extend(["--download-sections", f"*{tr['start']}-{tr['end']}"])
                elif isinstance(tr, str) and "-" in tr:
                    cmd.extend(["--download-sections", f"*{tr}"])
        elif trim_a is not None and trim_b is not None and (str(trim_a) != "0:00" or str(trim_b) != ""):
            cmd.extend(["--download-sections", f"*{trim_a}-{trim_b}"])

    default_audio_spec = "bestaudio[language_preference>=10]/bestaudio[format_note*=original]/bestaudio[language_preference>=5]/bestaudio"
    audio_track = body.get("audio_track")

    if fmt_type == "audio":
        audio_f_spec = f"{audio_track}/{default_audio_spec}/best" if audio_track else f"{default_audio_spec}/best"
        cmd.extend(["-f", audio_f_spec, "-x", "--audio-format", ext])
        audio_q = body.get("audio_quality") or body.get("quality")
        if audio_q:
            cmd.extend(["--audio-quality", str(audio_q).lower()])
        postprocessor_args = []
        if lufs_norm:
            postprocessor_args.extend(["-af", "loudnorm=I=-14:LRA=11:TP=-1.5"])
        if postprocessor_args:
            cmd.extend(["--postprocessor-args", f"ffmpeg:{' '.join(postprocessor_args)}"])
        if audio_meta:
            cmd.extend(["--embed-metadata", "--embed-thumbnail"])
    else:
        # Video format combining
        if is_anim_export:
            cmd.extend(["-f", "bestvideo[height<=1080]/best"])
        else:
            fmt_id = str(body.get("format_id") or "")
            quality = str(body.get("quality") or "1080p")
            # Extract target height from quality field (e.g. "1080p" -> "1080")
            target_h = quality.replace("p", "").strip() or "1080"
            no_audio = bool(body.get("no_audio", False))

            has_real_fmt = fmt_id and not fmt_id.startswith("res:") and fmt_id not in ("", "undefined")

            if no_audio:
                # User explicitly opted out of audio
                v_only_fmt = fmt_id.split("+")[0] if has_real_fmt else ""
                if v_only_fmt:
                    format_spec = f"{v_only_fmt}/bestvideo[height<={target_h}]/bestvideo"
                else:
                    format_spec = f"bestvideo[height<={target_h}]/bestvideo/best"
            else:
                # Default: Include sound. Prefer selected audio_track or original audio stream.
                a_spec = f"({audio_track}/{default_audio_spec})" if audio_track else f"({default_audio_spec})"
                if has_real_fmt:
                    if "+" in fmt_id and not audio_track:
                        # fmt_id already includes audio combination (e.g. "137+140")
                        format_spec = f"{fmt_id}/bestvideo[height<={target_h}]+{a_spec}/bestvideo[height<={target_h}]+bestaudio/best"
                    else:
                        # fmt_id is video-only (e.g. "137") -> append selected/original audio stream with +
                        v_only_fmt = fmt_id.split("+")[0]
                        format_spec = f"{v_only_fmt}+{a_spec}/{v_only_fmt}+bestaudio/bestvideo[height<={target_h}]+{a_spec}/bestvideo[height<={target_h}]+bestaudio/best"
                else:
                    format_spec = f"bestvideo[height<={target_h}]+{a_spec}/bestvideo[height<={target_h}]+bestaudio/bestvideo[height<={target_h}]+best/best"

            cmd.extend(["-f", format_spec, "--merge-output-format", ext])
        if audio_meta:
            cmd.extend(["--embed-metadata"])

    out_template = os.path.join(out_dir, "%(title)s.temp_conv.%(ext)s" if is_anim_export else "%(title)s.%(ext)s")
    cmd.extend(["-o", out_template, url])
    return cmd, temp_cookie_path


def _execute_download_subprocess(job, cmd, is_anim_export):
    """Execute yt-dlp download subprocess and stream progress into job dict."""
    process = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, **_subprocess_kwargs)
    job["process"] = process

    last_lines = []
    while True:
        if job.get("cancelled") or job.get("status") == "cancelled":
            break
        line = process.stdout.readline()
        if not line and process.poll() is not None:
            break
        if line:
            line = line.strip()
            last_lines.append(line)
            if len(last_lines) > 20:
                last_lines.pop(0)
            if "%" in line:
                try:
                    clean_pct = line.replace("%", "").strip()
                    pct_val = float(clean_pct)
                    job["progress"] = pct_val if not is_anim_export else (pct_val * 0.7)
                except:
                    pass
            for prefix in ("[download] Destination:", "[Merger] Merging formats into", "[ExtractAudio] Destination:"):
                if prefix in line:
                    fname = line.split(prefix)[-1].strip().strip('"').strip("'")
                    if fname:
                        job["filename"] = fname
    return process.returncode, last_lines


def _run_download_task(job_id, body):
    job = jobs[job_id]
    url = job.get("url") or body.get("url", "")
    out_dir = job.get("output_dir") or body.get("out_dir") or DEFAULT_DOWNLOAD_DIR
    try:
        fmt_type = body.get("type", "video") # "video" or "audio"

        if fmt_type == "audio":
            ext = (body.get("ext") or body.get("audio_format") or "mp3").lower()
            valid_audio = ("best", "aac", "alac", "flac", "m4a", "mka", "mp3", "ogg", "opus", "vorbis", "wav")
            if ext not in valid_audio:
                ext = "mp3"
        else:
            ext = body.get("ext", "mp4").lower()

        is_anim_export = ext in ("gif", "webp")
        target_ext = ext
        if is_anim_export:
            ext = "mp4"

        strategies = [
            {"use_cookies": True, "remote_ejs": False, "player_clients": None},
            {"use_cookies": True, "remote_ejs": True, "player_clients": None},
            {"use_cookies": False, "remote_ejs": True, "player_clients": "android_vr,android,ios,mweb,web"},
        ]

        returncode = 1
        last_lines = []
        for strat in strategies:
            if job.get("cancelled") or job.get("status") == "cancelled":
                break
            temp_cookie_path = None
            try:
                cmd, temp_cookie_path = _build_download_cmd(
                    body, out_dir, url, ext, fmt_type, is_anim_export, **strat
                )
                returncode, last_lines = _execute_download_subprocess(job, cmd, is_anim_export)
            finally:
                if temp_cookie_path and os.path.exists(temp_cookie_path):
                    try:
                        os.remove(temp_cookie_path)
                    except Exception:
                        pass
            if returncode == 0 or job.get("cancelled") or job.get("status") == "cancelled":
                break

        if job.get("cancelled") or job.get("status") == "cancelled":
            job["status"] = "cancelled"
            job["progress"] = 0.0
            with history_lock:
                for h in history:
                    if h.get("id") == job_id:
                        h["status"] = job.get("status", "unknown")
                        h["progress"] = job.get("progress", 0.0)
                        h["filesize_str"] = job.get("filesize_str", "")
                        if job.get("filename"):
                            h["filename"] = job["filename"]
                        if job.get("error"):
                            h["error"] = job["error"]
                        break
                _save_history()
            return

        if returncode == 0:
            if is_anim_export and job.get("filename") and os.path.exists(job["filename"]):
                temp_mp4 = job["filename"]
                final_path = temp_mp4.replace(".temp_conv.mp4", f".{target_ext}")
                job["progress"] = 85.0
                if target_ext == "gif":
                    ff_conv = [FFMPEG_BIN, "-y", "-i", temp_mp4, "-vf", "fps=15,scale=720:-1:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse", final_path]
                else:
                    ff_conv = [FFMPEG_BIN, "-y", "-i", temp_mp4, "-vf", "fps=20,scale=1080:-1:flags=lanczos", "-vcodec", "libwebp", "-lossless", "0", "-qscale", "80", "-preset", "default", "-loop", "0", "-an", "-vsync", "0", final_path]
                subprocess.run(ff_conv, capture_output=True, **_subprocess_kwargs)
                try:
                    os.remove(temp_mp4)
                except:
                    pass
                job["filename"] = final_path

            job["progress"] = 100.0
            job["status"] = "complete"
            if job.get("filename") and os.path.exists(job["filename"]):
                try:
                    size_b = os.path.getsize(job["filename"])
                    if size_b >= 1073741824:
                        job["filesize_str"] = f"{size_b / 1073741824:.2f} GB"
                    else:
                        job["filesize_str"] = f"{round(size_b / 1048576)} MB"
                except Exception:
                    pass
        else:
            if job.get("cancelled"):
                job["status"] = "cancelled"
                job["progress"] = 0.0
            else:
                job["status"] = "error"
                err_text = "\n".join(l for l in last_lines if "ERROR:" in l or "WARNING:" in l) or (last_lines[-1] if last_lines else "Download process exited with non-zero status")
                job["error"] = err_text
                print(f"[YTDL] Error downloading {job_id}: {err_text}")
        with history_lock:
            _save_history()
    except Exception as e:
        job["status"] = "error"
        job["error"] = str(e)
        with history_lock:
            _save_history()

def _download_worker():
    while True:
        try:
            job_id, body = download_queue.get()
        except Exception:
            break
        try:
            with jobs_lock:
                job = jobs.get(job_id)
                if not job or job.get("cancelled") or job.get("status") == "cancelled":
                    continue
                job["status"] = "processing"
            with history_lock:
                for h in history:
                    if h.get("id") == job_id:
                        h["status"] = "processing"
                        break
                _save_history()
            _run_download_task(job_id, body)
        except Exception as e:
            print(f"[YTDL] Download worker error for {job_id}: {e}")
        finally:
            download_queue.task_done()

_worker_thread = threading.Thread(target=_download_worker, daemon=True)

def main():
    if len(sys.argv) >= 4 and sys.argv[1] == "--pick-folder":
        initial_arg = sys.argv[2]
        out_file = sys.argv[3]
        picked = _pick_folder_tk_main(initial_arg)
        if picked:
            try:
                with open(out_file, "w", encoding="utf-8") as wf:
                    wf.write(picked)
            except Exception:
                pass
        sys.exit(0)

    _worker_thread.start()
    print(f"=========================================================")
    print(f"  YT Media Downloader Companion Server v{VERSION}")
    print(f"  Running on: {platform.system()} ({platform.machine()})")
    print(f"  Listening at: http://{HOST}:{PORT}")
    print(f"=========================================================")
    # Purge legacy cookies files from disk on startup for security
    _purge_legacy_cookies()
    server = None
    for attempt in range(5):
        try:
            server = ThreadingHTTPServer((HOST, PORT), YTDLRequestHandler)
            break
        except Exception as e:
            if attempt < 4:
                time.sleep(1)
            else:
                try:
                    err_log = os.path.join(DEFAULT_DOWNLOAD_DIR, "server_error.log")
                    with open(err_log, "a", encoding="utf-8") as f:
                        f.write(f"[{time.ctime()}] Fatal error starting server: {e}\n")
                except Exception:
                    pass
                sys.exit(1)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n[YTDL] Server stopped by user.")
        sys.exit(0)
    except Exception as e:
        print(f"\n[YTDL] Fatal error starting server: {e}")
        sys.exit(1)

if __name__ == "__main__":
    main()
