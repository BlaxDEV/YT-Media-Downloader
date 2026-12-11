/*
 * Core Module - Constants, State & Utilities
 * YT Media Downloader Extension
 */

window.YTDL = window.YTDL || {};

// ─── Storage Compatibility ────────────────────────────────
window.YTDL.storage = typeof browser !== "undefined" ? browser.storage : chrome.storage;

// ─── Constants ────────────────────────────────────────────
window.YTDL.SERVER_URL = "http://127.0.0.1:19836";
window.YTDL.CURRENT_VERSION = (typeof chrome !== "undefined" && chrome?.runtime?.getManifest?.()?.version) || "1.3.6";

// ─── State ────────────────────────────────────────────────
window.YTDL.state = {
  currentVideoUrl: null,
  formatsData: null,
  videoInfo: null,
  isDownloading: false,
  panelOpen: false,
  previewMode: null,
  trimUpdateHandlers: [],
  scissorsState: 0,
  scissorsTrimA: null,
  scissorsTrimB: null,
  scissorsTimeSecA: null,
  scissorsTimeSecB: null,
  scissorsTrims: [],
  activeScissorsColor: "#ff1744",
  TRIM_COLORS: ["#3ea6ff", "#00e676", "#ff9100", "#d500f9", "#ff4081", "#ffeb3b", "#00e5ff", "#ff1744", "#aeea00", "#1de9b6"],
  scissorsUnlockedForVideo: false,
  defaultSettings: {
    outputDir: '',
    defLang: 'en',
    videoFormat: 'mp4',
    videoQuality: '1080p',
    audioFormat: 'mp3',
    audioQuality: '192K',
    defThumb: false,
    defSub: false,
    defAudio: false,
    lufsNorm: false,
    gifExport: false,
    audioMeta: false
  }
};

// ─── Utilities ────────────────────────────────────────────
window.YTDL.utils = {
  isVideoPage() {
    return window.location.pathname === "/watch" || window.location.pathname.startsWith("/shorts/");
  },

  formatTime(seconds, precise = false) {
    if (isNaN(seconds) || seconds < 0) seconds = 0;
    const totalSecs = Math.round(seconds);
    const h = Math.floor(totalSecs / 3600);
    const m = Math.floor((totalSecs % 3600) / 60);
    const s = Math.floor(totalSecs % 60);
    const sStr = String(s).padStart(2, "0");
    if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${sStr}`;
    return `${m}:${sStr}`;
  },

  parseTime(timeStr) {
    const parts = timeStr.split(':').map(Number);
    if (parts.some(isNaN)) return 0;
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    return parts[0] || 0;
  },

  async _fetchCompanion(path, fetchOptions = {}, retries = 2, timeoutMs = 120000) {
    const url = `${window.YTDL.SERVER_URL}${path}`;
    const browserAPI = typeof chrome !== "undefined" ? chrome : (typeof browser !== "undefined" ? browser : null);
    let timedOut = false;

    for (let i = 0; i < retries; i++) {
      let resJson = null;
      timedOut = false;
      // Companion requests use the extension's background connection.
      if (browserAPI?.runtime?.sendMessage) {
        try {
          let timer;
          const bgRes = await new Promise((resolve) => {
            timer = setTimeout(() => {
              timedOut = true;
              resolve(null);
            }, timeoutMs);
            browserAPI.runtime.sendMessage({
              action: "proxy_fetch",
              url,
              method: fetchOptions.method || "GET",
              headers: fetchOptions.headers,
              body: fetchOptions.body,
              timeoutMs
            }, (res) => {
              if (browserAPI.runtime.lastError || !res?.ok) {
                timedOut = res?.error === "Companion request timed out";
                resolve(null);
              } else {
                resolve(res || null);
              }
            });
          }).finally(() => clearTimeout(timer));
          if (bgRes && bgRes.ok && bgRes.data) {
            resJson = bgRes.data;
          }
        } catch (e) {}
      }

      if (resJson) {
        if (resJson.version && resJson.version !== window.YTDL.CURRENT_VERSION) {
          window.YTDL.state.companionOutdated = true;
          window.YTDL.state.companionVersion = resJson.version;
        }
        return resJson;
      }

      if (i < retries - 1) {
        await new Promise(r => setTimeout(r, 1000));
      }
    }
    if (timedOut) return { error: "Companion request timed out", code: "companion_timeout" };
    return { error: "Servidor no disponible" };
  },

  async serverRequest(path, retries = 3) {
    return window.YTDL.utils._fetchCompanion(path, { method: "GET" }, retries, 120000);
  },

  async serverPost(path, body = {}) {
    const isVideoMetadata = path === "/info" || path === "/formats";
    const isFolderPicker = path === "/select_folder";
    // Allow the companion's shared metadata deadline to expire before the browser's.
    const timeoutMs = isVideoMetadata ? 65000 : (isFolderPicker ? 310000 : 120000);
    if (path === "/download" || path === "/download_batch") {
      body = { ...body, request_id: body.request_id || crypto.randomUUID() };
    }
    return window.YTDL.utils._fetchCompanion(
      path,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      },
      1,
      timeoutMs
    );
  }
};

// Shorthand aliases
window.YTDL.isVideoPage = window.YTDL.utils.isVideoPage;
window.YTDL.formatTime = window.YTDL.utils.formatTime;
window.YTDL.parseTime = window.YTDL.utils.parseTime;
window.YTDL.serverRequest = window.YTDL.utils.serverRequest;
window.YTDL.serverPost = window.YTDL.utils.serverPost;

// Initialize settings early
window.YTDL.storage.local.get("settings", (r) => {
  if (r.settings) {
    window.YTDL.state.defaultSettings = { ...window.YTDL.state.defaultSettings, ...r.settings };
  }
});
