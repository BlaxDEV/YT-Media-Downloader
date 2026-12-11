/*
 * Updater Module - Update Notifications & Safe Automated Downloads
 * YT Media Downloader Extension
 */

window.YTDL = window.YTDL || {};

window.YTDL.updater = {
  latestUpdate: null,
  _hasCheckedAuto: false,

  // ─── Initialize Event Listeners ─────────────────────────────
  init(panel) {
    if (!panel) return;

    const closeBtn = panel.querySelector("#ytdl-update-close");
    const laterBtn = panel.querySelector("#ytdl-update-btn-later");
    const installBtn = panel.querySelector("#ytdl-update-btn-install");
    const checkBtn = panel.querySelector("#ytdl-btn-check-updates");

    if (closeBtn) {
      closeBtn.addEventListener("click", () => this.postpone(panel));
    }
    if (laterBtn) {
      laterBtn.addEventListener("click", () => this.postpone(panel));
    }
    if (installBtn) {
      installBtn.addEventListener("click", () => this.openReleasePage(panel));
    }
    if (checkBtn) {
      checkBtn.addEventListener("click", () => this.checkManual(panel));
    }

    // Run auto-check once per session if not checked yet
    if (!this._hasCheckedAuto) {
      this._hasCheckedAuto = true;
      setTimeout(() => this.checkAuto(panel), 1500);
    }
  },

  // ─── Query Update API (Companion Host + Fallback to GitHub) ─
  async checkUpdateApi(force = false) {
    const manifestVer = (typeof chrome !== "undefined" && chrome?.runtime?.getManifest?.()?.version) || "1.3.6";
    let res = null;

    // 1. Try local companion server first
    try {
      res = await window.YTDL.serverRequest("/check_update" + (force ? "?force=true" : ""));
    } catch (e) {
      res = null;
    }

    if (res && res.status === "ok") {
      return res;
    }

    // 2. Fallback: Direct GitHub API query if companion host is not reachable
    try {
      const ghRes = await fetch("https://api.github.com/repos/BlaxDEV/YT-Media-Downloader/releases/latest", {
        headers: { "Accept": "application/vnd.github.v3+json" }
      });
      if (!ghRes.ok) throw new Error("GitHub HTTP " + ghRes.status);
      const data = await ghRes.json();
      const tag = (data.tag_name || "").replace(/^[vV]/, "").trim();

      const parseV = (v) => v.split(".").map(n => parseInt(n, 10) || 0);
      const curParts = parseV(manifestVer);
      const latParts = parseV(tag);
      let isNewer = false;
      for (let i = 0; i < Math.max(curParts.length, latParts.length); i++) {
        const c = curParts[i] || 0;
        const l = latParts[i] || 0;
        if (l > c) { isNewer = true; break; }
        if (l < c) { break; }
      }

      return {
        status: "ok",
        update_available: isNewer,
        current_version: manifestVer,
        latest_version: tag,
        title: data.name || `v${tag}`,
        notes: (data.body || "").trim(),
        html_url: data.html_url || "https://github.com/BlaxDEV/YT-Media-Downloader/releases/latest",
      };
    } catch (err) {
      return {
        status: "error",
        update_available: false,
        current_version: manifestVer,
        error: err.message
      };
    }
  },

  // ─── Automatic Check on Startup (Respects 24h Postpone) ─────
  async checkAuto(panel) {
    const storageAPI = typeof browser !== "undefined" ? browser?.storage?.local : chrome?.storage?.local;
    if (storageAPI) {
      try {
        const stored = await new Promise(r => storageAPI.get(["ytdl_postponed_time", "ytdl_postponed_ver"], r));
        const lastTime = stored?.ytdl_postponed_time || 0;
        const now = Date.now();
        // If postponed less than 24 hours ago, do not disturb
        if (now - lastTime < 24 * 60 * 60 * 1000) {
          return;
        }
      } catch (e) {}
    }

    const res = await this.checkUpdateApi(false);
    if (res && res.update_available) {
      this.latestUpdate = res;
      this.showModal(panel, res);
    }
  },

  // ─── Manual Check from Settings Tab ─────────────────────────
  async checkManual(panel) {
    const getLang = () => window.YTDL?.state?.defaultSettings?.defLang || "en";
    const t = (k) => typeof window.YTDL_I18N_get === "function" ? window.YTDL_I18N_get(getLang(), k) : k;

    const checkBtn = panel.querySelector("#ytdl-btn-check-updates");
    const checkTxt = panel.querySelector("#ytdl-txt-check-updates");
    const statusEl = panel.querySelector("#ytdl-update-cfg-status");

    if (checkBtn) checkBtn.disabled = true;
    if (checkTxt) checkTxt.textContent = t("updateChecking") || "Comprobando...";
    if (statusEl) statusEl.style.display = "none";

    const res = await this.checkUpdateApi(true);

    if (checkBtn) checkBtn.disabled = false;
    if (checkTxt) checkTxt.textContent = t("updateCheckBtn") || "Buscar actualizaciones";

    if (res && res.update_available) {
      this.latestUpdate = res;
      this.showModal(panel, res);
      if (statusEl) {
        statusEl.textContent = `🚀 v${res.latest_version}`;
        statusEl.style.color = "#4cd162";
        statusEl.style.display = "block";
      }
    } else if (res && res.status === "ok") {
      if (statusEl) {
        statusEl.textContent = `✓ ${t("updateUpToDate") || "Estás en la última versión"} (v${res.current_version})`;
        statusEl.style.color = "#4cd162";
        statusEl.style.display = "block";
        setTimeout(() => { if (statusEl) statusEl.style.display = "none"; }, 4000);
      }
    } else {
      if (statusEl) {
        statusEl.textContent = t("updateError") || "No se pudo verificar la actualización";
        statusEl.style.color = "#ff4e45";
        statusEl.style.display = "block";
        setTimeout(() => { if (statusEl) statusEl.style.display = "none"; }, 4000);
      }
    }
  },

  // ─── Show Update Modal ──────────────────────────────────────
  showModal(panel, info) {
    const modal = panel.querySelector("#ytdl-update-modal");
    if (!modal) return;

    const getLang = () => window.YTDL?.state?.defaultSettings?.defLang || "en";
    const t = (k) => typeof window.YTDL_I18N_get === "function" ? window.YTDL_I18N_get(getLang(), k) : k;

    const titleEl = panel.querySelector("#ytdl-update-title");
    const verText = panel.querySelector("#ytdl-update-version-text");
    const verStrong = panel.querySelector("#ytdl-update-new-ver");
    const notesEl = panel.querySelector("#ytdl-update-notes-container");
    const installBtn = panel.querySelector("#ytdl-update-btn-install");
    const installTxt = panel.querySelector("#ytdl-update-install-txt");
    const laterBtn = panel.querySelector("#ytdl-update-btn-later");

    if (titleEl) titleEl.textContent = t("updateTitle") || "¡Nueva actualización disponible!";
    if (verStrong) verStrong.textContent = `v${info.latest_version}`;
    if (verText) {
      verText.textContent = "";
      const msgTpl = t("updateAvailableMsg") || "Está disponible la versión v{v} para su descarga.";
      const parts = msgTpl.split("{v}");
      if (parts[0]) verText.appendChild(document.createTextNode(parts[0]));
      const strongEl = document.createElement("strong");
      strongEl.id = "ytdl-update-new-ver";
      strongEl.style.color = "#4cd162";
      strongEl.textContent = `v${info.latest_version}`;
      verText.appendChild(strongEl);
      if (parts[1]) verText.appendChild(document.createTextNode(parts[1]));
    }

    if (notesEl) {
      if (info.notes && info.notes.length > 5) {
        // Strip excessive markdown badges/links for clean reading
        const cleanNotes = info.notes.replace(/!\[.*?\]\(.*?\)/g, "").replace(/\[(.*?)\]\(.*?\)/g, "$1").trim();
        notesEl.textContent = cleanNotes;
        notesEl.style.display = "block";
      } else {
        notesEl.style.display = "none";
      }
    }

    if (installBtn) {
      installBtn.disabled = false;
      if (installTxt) installTxt.textContent = t("updateInstallBtn") || "View on GitHub";
    }
    if (laterBtn) {
      laterBtn.disabled = false;
      laterBtn.textContent = t("updateLaterBtn") || "Recordarme más tarde";
    }

    modal.style.display = "flex";
  },

  // ─── Postpone Update (24 Hours) ─────────────────────────────
  postpone(panel) {
    const modal = panel.querySelector("#ytdl-update-modal");
    if (modal) modal.style.display = "none";

    const storageAPI = typeof browser !== "undefined" ? browser?.storage?.local : chrome?.storage?.local;
    if (storageAPI) {
      try {
        storageAPI.set({
          ytdl_postponed_time: Date.now(),
          ytdl_postponed_ver: this.latestUpdate?.latest_version || ""
        });
      } catch (e) {}
    }
  },

  openReleasePage(panel) {
    window.open("https://github.com/BlaxDEV/YT-Media-Downloader/releases/latest", "_blank", "noopener,noreferrer");
    const modal = panel.querySelector("#ytdl-update-modal");
    if (modal) modal.style.display = "none";
  }
};
