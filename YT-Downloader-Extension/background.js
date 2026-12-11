/*
 * Background Service Worker / Script - YT Media Downloader Extension
 * Handles onInstalled welcome tab opening.
 */

const browserAPI = typeof chrome !== "undefined" ? chrome : browser;

browserAPI.runtime.onInstalled.addListener((details) => {
  if (details.reason === "install") {
    browserAPI.tabs.create({
      url: browserAPI.runtime.getURL("welcome/welcome.html")
    });
  } else if (details.reason === "update") {
    browserAPI.tabs.create({
      url: browserAPI.runtime.getURL("welcome/changelog.html")
    });
  }
});

browserAPI.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "proxy_fetch") {
    let targetUrl;
    try {
      targetUrl = new URL(request.url);
    } catch {
      sendResponse({ ok: false, error: "Invalid companion URL" });
      return false;
    }
    if (sender.id !== browserAPI.runtime.id || targetUrl.origin !== "http://127.0.0.1:19836" ||
        targetUrl.username || targetUrl.password) {
      sendResponse({ ok: false, error: "Blocked non-companion URL" });
      return false;
    }
    (async () => {
      const controller = new AbortController();
      const timeoutMs = request.timeoutMs || 120000;
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const headers = new Headers(request.headers);
        headers.set("X-YTDL-Client", "webextension");
        const fetchOpts = {
          method: request.method || "GET",
          signal: controller.signal,
          headers,
          credentials: "omit",
          redirect: "error"
        };
        if (request.body !== undefined) fetchOpts.body = request.body;

        const resp = await fetch(targetUrl, fetchOpts);
        const text = await resp.text();
        let data = null;
        try {
          data = JSON.parse(text);
        } catch (e) {
          data = { error: text || `HTTP ${resp.status}` };
        }
        sendResponse({ ok: true, status: resp.status, data });
      } catch (err) {
        const error = controller.signal.aborted ? "Companion request timed out" : (err?.message || "Fetch failed");
        sendResponse({ ok: false, error });
      } finally {
        clearTimeout(timer);
      }
    })();
    return true;
  }
});

