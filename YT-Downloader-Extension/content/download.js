/*
 * Download Module - Download Execution & Progress Polling
 * YT Media Downloader Extension
 */

window.YTDL = window.YTDL || {};

window.YTDL.download = {
  activeJob: null,
  progressHideTimers: {},

  syncCancelButtons(panel = document.getElementById("ytdl-popup-panel")) {
    if (!panel) return;
    const state = window.YTDL.state;
    const lang = state.currentLang || state.defaultSettings.defLang || "en";

    for (const button of panel.querySelectorAll("[data-cancel-download]")) {
      const type = button.dataset.cancelDownload;
      const job = this.activeJob?.type === type ? this.activeJob : null;
      const label = job?.cancelFailed ? "cancelDownloadRetryBtn" : "cancelDownloadBtn";
      button.textContent = window.YTDL_I18N_get(lang, label);
      button.hidden = !job;
      button.disabled = !!job?.cancelPending;
      const downloadButton = panel.querySelector("#ytdl-dl-" + type);
      downloadButton.hidden = !!job;
    }
  },

  setActiveJob(type, id) {
    this.activeJob = id ? { type, id, cancelPending: false, cancelFailed: false } : null;
    this.syncCancelButtons();
  },

  finishDownload() {
    window.YTDL.state.isDownloading = false;
    this.setActiveJob();
  },

  async cancelActiveDownload(type) {
    const job = this.activeJob;
    if (job?.type !== type || job.cancelPending) return;

    job.cancelPending = true;
    job.cancelFailed = false;
    this.syncCancelButtons();
    const result = await window.YTDL.serverPost("/cancel", { id: job.id }).catch(() => null);
    if (this.activeJob !== job) return;

    if (!result?.cancelled && result?.status !== "not_found") {
      job.cancelPending = false;
      job.cancelFailed = true;
      this.syncCancelButtons();
    }
  },

  // ─── Start Download ─────────────────────────────────────────
  async startDownload(type) {
    if (window.YTDL.state.isDownloading) return;
    window.YTDL.state.isDownloading = true;
    clearTimeout(this.progressHideTimers[type]);

    const panel = document.getElementById("ytdl-popup-panel");
    const pageUrl = window.location.href;
    const btn = panel.querySelector(`#ytdl-dl-${type}`);
    const progress = panel.querySelector(`#ytdl-${type === "video" ? "v" : "a"}-progress`);
    const bar = panel.querySelector(`#ytdl-${type === "video" ? "v" : "a"}-bar`);
    const pct = panel.querySelector(`#ytdl-${type === "video" ? "v" : "a"}-pct`);

    const getLang = () => window.YTDL?.state?.defaultSettings?.defLang || "en";
    const t = (k) => typeof window.YTDL_I18N_get === "function" ? window.YTDL_I18N_get(getLang(), k) : k;

    const prefix = type === "video" ? "v" : "a";
    const openBtn = panel.querySelector(`#ytdl-${prefix}-open-folder-btn`);
    if (openBtn) openBtn.style.display = "none";
    btn.disabled = true;
    if (progress) progress.style.display = "flex";
    if (bar) bar.style.width = "0%";
    if (pct) pct.textContent = t("downloadStarting");

    const pageTitle = document.title.replace(/^\(\d+\)\s*/, "").replace(/ - YouTube$/, "") || "Video";
    const durSec = window.YTDL.state.videoInfo?.duration || window.YTDL.preview?.getYouTubeVideo()?.duration || 0;
    const durationStr = durSec ? window.YTDL.formatTime(durSec) : "";
    const thumb = window.YTDL.state.formatsData?.thumbnail || window.YTDL.state.videoInfo?.thumbnail || "";

    let body = { 
      url: window.YTDL.state.currentVideoUrl, 
      type, 
      title: window.YTDL.state.formatsData?.title || window.YTDL.state.videoInfo?.title || pageTitle,
      thumbnail: thumb,
      duration_str: durationStr
    };
    if (type === "video") {
      body.ext = panel.querySelector("#ytdl-v-fmt .ytdl-chip.active")?.dataset.v || "mp4";
      const fmtBtn = panel.querySelector("#ytdl-qualities .ytdl-q-btn.active");
      const fmtId = fmtBtn?.dataset?.fmt || "";
      const resText = fmtBtn?.querySelector(".ytdl-q-res")?.textContent || window.YTDL.state.defaultSettings.videoQuality || "1080p";
      body.quality = resText;
      if (fmtId) body.format_id = fmtId;

      const includeAudio = panel.querySelector("#ytdl-v-include-audio")?.checked !== false;
      if (!includeAudio) {
        body.no_audio = true;
      }

      const dur = window.YTDL.state.videoInfo?.duration || window.YTDL.preview?.getYouTubeVideo()?.duration || 600;
      const timeAEl = panel.querySelector("#ytdl-v-time-a");
      const timeBEl = panel.querySelector("#ytdl-v-time-b");
      const s = parseInt(panel.querySelector("#ytdl-v-start")?.value || 0);
      const e = parseInt(panel.querySelector("#ytdl-v-end")?.value || 1000);
      if (s > 0 || e < 1000 || (timeAEl && timeAEl.value !== "0:00")) {
        const startStr = timeAEl ? timeAEl.value.trim() : window.YTDL.formatTime((s / 1000) * dur);
        const endStr = timeBEl ? timeBEl.value.trim() : window.YTDL.formatTime((e / 1000) * dur);
        body.trim_start = startStr;
        body.trim_end = endStr;
        body.trim_a = startStr;
        body.trim_b = endStr;
      }

      if (panel.querySelector("#ytdl-opt-thumb")?.checked) {
        body.write_thumbnail = true;
      }
      if (panel.querySelector("#ytdl-opt-sub")?.checked) {
        const subLang = panel.querySelector("#ytdl-sel-sub")?.value;
        if (subLang) body.subtitle_lang = subLang;
      }
      if (panel.querySelector("#ytdl-opt-v-audio")?.checked) {
        const aTrack = panel.querySelector("#ytdl-sel-v-audio")?.value;
        if (aTrack) body.audio_track = aTrack;
      }
    } else {
      body.audio_format = panel.querySelector("#ytdl-a-fmt .ytdl-chip.active")?.dataset.v || "mp3";
      body.audio_quality = panel.querySelector("#ytdl-a-q .ytdl-chip.active")?.dataset.v || "192K";
      body.ext = body.audio_format;

      const dur = window.YTDL.state.videoInfo?.duration || window.YTDL.preview?.getYouTubeVideo()?.duration || 600;
      const timeAEl = panel.querySelector("#ytdl-a-time-a");
      const timeBEl = panel.querySelector("#ytdl-a-time-b");
      const s = parseInt(panel.querySelector("#ytdl-a-start")?.value || 0);
      const e = parseInt(panel.querySelector("#ytdl-a-end")?.value || 1000);
      if (s > 0 || e < 1000 || (timeAEl && timeAEl.value !== "0:00")) {
        const startStr = timeAEl ? timeAEl.value.trim() : window.YTDL.formatTime((s / 1000) * dur);
        const endStr = timeBEl ? timeBEl.value.trim() : window.YTDL.formatTime((e / 1000) * dur);
        body.trim_start = startStr;
        body.trim_end = endStr;
        body.trim_a = startStr;
        body.trim_b = endStr;
      }

      if (panel.querySelector("#ytdl-opt-a-audio")?.checked) {
        const aTrack = panel.querySelector("#ytdl-sel-a-audio")?.value;
        if (aTrack) body.audio_track = aTrack;
      }
    }

    // Attach Pro options (LUFS, Audio Metadata, Chapters, GIF/WebP, Multi-Trims)
    if (panel.querySelector("#ytdl-opt-lufs")?.checked || window.YTDL.state.defaultSettings.lufsNorm) {
      body.lufs_norm = true;
    }
    if (panel.querySelector("#ytdl-opt-audio-meta")?.checked || window.YTDL.state.defaultSettings.audioMeta) {
      body.audio_meta = true;
    }
    const prefix2 = type === "video" ? "v" : "a";
    const selectedPlaylist = (window.YTDL.state[`selectedPlaylistItems_${prefix2}`] || []).map(item => ({ ...item }));
    // Default: Single item download (Strictly exclude playlist mode and strip playlist query parameters)
    body.is_playlist = false;
    const vMatch = body.url ? body.url.match(/[?&]v=([a-zA-Z0-9_-]+)/) : null;
    if (vMatch && vMatch[1]) {
      body.url = `https://www.youtube.com/watch?v=${vMatch[1]}`;
    }

    if (window.YTDL.state[`selectedChapters_${prefix2}`] && window.YTDL.state[`selectedChapters_${prefix2}`].length > 0) {
      body.chapters = window.YTDL.state[`selectedChapters_${prefix2}`].map(chapter => ({ start: chapter.start, end: chapter.end }));
    }
    if (window.YTDL.state.lastSelectedFolder || window.YTDL.state.customOutputDir) {
      body.output_dir = window.YTDL.state.lastSelectedFolder || window.YTDL.state.customOutputDir;
    }
    if (window.YTDL.state.scissorsTrims && window.YTDL.state.scissorsTrims.length > 0) {
      const dur = window.YTDL.state.videoInfo?.duration || window.YTDL.preview?.getYouTubeVideo()?.duration || 600;
      body.trim_ranges = window.YTDL.state.scissorsTrims.map(t => {
        const startStr = t.startStr || window.YTDL.formatTime((t.start / 1000) * dur);
        const endStr = t.endStr || window.YTDL.formatTime((t.end / 1000) * dur);
        return `${startStr}-${endStr}`;
      });
      // scissorsTrims is the source of truth — clear individual trim fields to avoid duplicates
      delete body.trim_a;
      delete body.trim_b;
      delete body.trim_start;
      delete body.trim_end;
    }

    const folderRes = await window.YTDL.serverPost("/select_folder", { current_dir: body.output_dir || "" });
    if (folderRes?.cancelled || window.location.href !== pageUrl ||
        document.getElementById("ytdl-popup-panel") !== panel) {
      window.YTDL.state.isDownloading = false;
      btn.disabled = false;
      if (progress) progress.style.display = "none";
      return;
    }
    if (!folderRes?.folder) {
      window.YTDL.state.isDownloading = false;
      btn.disabled = false;
      if (pct) pct.textContent = "Error: " + (folderRes?.error || t("errUnknown"));
      return;
    }
    body.output_dir = folderRes.folder;
    window.YTDL.state.lastSelectedFolder = folderRes.folder;
    window.YTDL.state.customOutputDir = folderRes.folder;

    if (selectedPlaylist.length > 0) {
      await this.downloadPlaylistBatch(type, selectedPlaylist, body);
      return;
    }

    const res = await window.YTDL.serverPost("/download", body);

    if (res?.id) {
      btn.disabled = false;
      this.setActiveJob(type, res.id);
      this.pollProgress(type, res.id);
    } else {
      if (pct) pct.textContent = `Error: ${res?.error || t("errUnknown")}`;
      window.YTDL.state.isDownloading = false;
      btn.disabled = false;
    }
  },

  // ─── Playlist Batch Download ─────────────────────────────────
  async downloadPlaylistBatch(type, items, baseBody) {
    const panel = document.getElementById("ytdl-popup-panel");
    const btn = panel?.querySelector(`#ytdl-dl-${type}`);
    const bar = panel?.querySelector(`#ytdl-${type === "video" ? "v" : "a"}-bar`);
    const pct = panel?.querySelector(`#ytdl-${type === "video" ? "v" : "a"}-pct`);
    const prefix = type === "video" ? "v" : "a";

    const getLang = () => window.YTDL?.state?.defaultSettings?.defLang || "en";
    const t = (k) => typeof window.YTDL_I18N_get === "function" ? window.YTDL_I18N_get(getLang(), k) : k;

    // Clean items list: strip any single-video format or trim pollution
    const cleanItems = items.map((item, idx) => {
      const vId = item.id || (item.url ? (item.url.match(/[?&]v=([a-zA-Z0-9_-]+)/)?.[1] || "") : "");
      const itemUrl = item.url || (vId ? `https://www.youtube.com/watch?v=${vId}` : baseBody.url);
      const thumb = vId ? `https://i.ytimg.com/vi/${vId}/mqdefault.jpg` : (item.thumbnail || baseBody.thumbnail || "");
      return {
        id: vId,
        url: itemUrl,
        title: item.title || `Video ${idx + 1}`,
        duration_str: item.duration_str || "",
        thumbnail: thumb
      };
    });

    const batchPayload = {
      ...baseBody,
      items: cleanItems,
      type: type,
      quality: baseBody.quality || (type === "video" ? "1080p" : "320k"),
      ext: baseBody.ext || (type === "video" ? "mp4" : (baseBody.audio_format || "mp3")),
      output_dir: baseBody.output_dir || window.YTDL.state.lastSelectedFolder || window.YTDL.state.customOutputDir || ""
    };
    // Strip active-player-only single video parameters
    delete batchPayload.format_id;
    delete batchPayload.audio_track;
    delete batchPayload.trim_a;
    delete batchPayload.trim_b;
    delete batchPayload.trim_start;
    delete batchPayload.trim_end;
    delete batchPayload.trim_ranges;
    delete batchPayload.split_chapters;
    delete batchPayload.chapters;

    const batchRes = await window.YTDL.serverPost("/download_batch", batchPayload);
    if (batchRes?.status !== "ok" || !batchRes.jobs?.length) {
      window.YTDL.state.isDownloading = false;
      if (btn) btn.disabled = false;
      if (pct) pct.textContent = "Error: " + (batchRes?.error || t("errUnknown"));
      return;
    }
    const batchJobs = batchRes.jobs;
    if (btn) btn.disabled = false;

    // Immediately load history so all playlist jobs show in Historial right away!
    window.YTDL.history?.loadHistoryData(panel);

    let completedCount = 0;
    let errorCount = 0;
    let cancelledCount = 0;

    for (let i = 0; i < batchJobs.length; i++) {
      const job = batchJobs[i];
      this.setActiveJob(type, job.id);
      if (pct) pct.textContent = "[" + (i + 1) + "/" + batchJobs.length + "] " + job.title.slice(0, 20) + "...";
      if (bar) bar.style.width = `${Math.round((i / batchJobs.length) * 100)}%`;

      const res = await this.pollProgressSync(type, job.id, i + 1, batchJobs.length, job.title);
      if (res?.status === "complete") completedCount++;
      else if (res?.status === "cancelled") cancelledCount++;
      else if (res?.status === "error") errorCount++;
    }

    this.finishDownload();
    window.YTDL.history?.loadHistoryData(panel);

    if (cancelledCount > 0 && completedCount === 0) {
      if (pct) pct.textContent = t("histCancelled") || "Cancelado";
    } else if (errorCount > 0 && completedCount === 0) {
      if (pct) pct.textContent = t("histError") || "Error";
    } else {
      if (bar) bar.style.width = "100%";
      if (pct) pct.textContent = t("histComplete") || "¡Descarga de Playlist completada!";
    }

    if (btn) {
      btn.disabled = false;
      if (completedCount > 0) {
        btn.classList.add("ytdl-btn-success");
        setTimeout(() => btn.classList.remove("ytdl-btn-success"), 3000);
      }
    }

    // Reset selected playlist items after completion
    window.YTDL.state[`selectedPlaylistItems_${prefix}`] = [];
    if (window.YTDL?.panelEvents?.updatePlaylistBreakdown) {
      window.YTDL.panelEvents.updatePlaylistBreakdown(panel, prefix);
    }
  },

  pollProgressSync(type, id, currentIdx, totalCount, itemTitle) {
    return new Promise((resolve) => {
      const prefix = type === "video" ? "v" : "a";
      let errorCount = 0;

      const check = async () => {
        const panel = document.getElementById("ytdl-popup-panel");
        const bar = panel?.querySelector(`#ytdl-${prefix}-bar`);
        const pct = panel?.querySelector(`#ytdl-${prefix}-pct`);
        const data = await window.YTDL.serverRequest(`/progress?id=${id}`);

        if (!data?.status) {
          errorCount++;
          if (errorCount > 5) {
            resolve({ status: "error", error: data?.error || "Connection lost" });
            return;
          }
          setTimeout(check, 1000);
          return;
        }

        errorCount = 0;
        const getLang = () => window.YTDL?.state?.defaultSettings?.defLang || "en";
        const t = (k) => typeof window.YTDL_I18N_get === "function" ? window.YTDL_I18N_get(getLang(), k) : k;

        if (data.status === "queued") {
          const overallPct = Math.round(((currentIdx - 1) / totalCount) * 100);
          if (bar) bar.style.width = overallPct + "%";
          if (pct) pct.textContent = `[${currentIdx}/${totalCount}] ${t("histQueued") || "En cola..."} - ${itemTitle.slice(0, 20)}...`;
        } else if (data.progress !== undefined) {
          const itemPct = Math.min(100, Math.round(data.progress));
          const overallPct = Math.round(((currentIdx - 1 + itemPct / 100) / totalCount) * 100);
          if (bar) bar.style.width = overallPct + "%";
          if (pct) pct.textContent = `[${currentIdx}/${totalCount}] ${itemPct}% - ${itemTitle.slice(0, 20)}...`;
        }

        if (data.status === "complete" || data.status === "error" || data.status === "cancelled") {
          resolve(data);
          return;
        }
        setTimeout(check, 1000);
      };
      check();
    });
  },

  // ─── Poll Progress ──────────────────────────────────────────
  async pollProgress(type, id) {
    const prefix = type === "video" ? "v" : "a";
    let errorCount = 0;

    const check = async () => {
      const panel = document.getElementById("ytdl-popup-panel");
      const bar = panel?.querySelector(`#ytdl-${prefix}-bar`);
      const pct = panel?.querySelector(`#ytdl-${prefix}-pct`);
      const btn = panel?.querySelector(`#ytdl-dl-${type}`);
      const progress = panel?.querySelector(`#ytdl-${prefix}-progress`);

      const data = await window.YTDL.serverRequest(`/progress?id=${id}`);

      const getLang = () => window.YTDL?.state?.defaultSettings?.defLang || "en";
      const t = (k) => typeof window.YTDL_I18N_get === "function" ? window.YTDL_I18N_get(getLang(), k) : k;

      if (!data?.status) {
        errorCount++;
        if (errorCount > 5) {
          if (pct) pct.textContent = t("histError") || "Error";
          this.finishDownload();
          return;
        }
        setTimeout(check, 1500);
        return;
      }

      errorCount = 0;

      if (data.progress !== undefined) {
        const p = Math.min(100, Math.round(data.progress));
        if (bar) bar.style.width = p + "%";
        if (pct) pct.textContent = p + "%";
        
        if (window.YTDL.state.scissorsTrims && window.YTDL.state.scissorsTrims.length > 1) {
          const totalTrims = window.YTDL.state.scissorsTrims.length;
          const chunk = 100 / totalTrims;
          for (let i = 0; i < totalTrims; i++) {
            const span = panel?.querySelector(`#ytdl-trim-progress-${i}`);
            if (span) {
              const startPct = i * chunk;
              const endPct = (i + 1) * chunk;
              let trimPct = 0;
              if (data.progress >= endPct) trimPct = 100;
              else if (data.progress <= startPct) trimPct = 0;
              else trimPct = ((data.progress - startPct) / chunk) * 100;
              
              span.textContent = ` (${Math.round(trimPct)}%)`;
              if (trimPct === 100) span.style.color = "#4caf50";
              else if (trimPct > 0) span.style.color = "#ffeb3b";
              else span.style.color = "#aaa";
            }
          }
        }
      }

      if (data.status === "processing") {
        if (pct) pct.textContent = t("histProcessing") || "Processing...";
      }

      if (data.status === "complete") {
        if (bar) bar.style.width = "100%";
        if (pct) pct.textContent = t("histComplete") || "Complete";
        this.finishDownload();
        if (btn) {
          btn.classList.add("ytdl-btn-success");
          const origNodes = Array.from(btn.childNodes);
          const svgNS = "http://www.w3.org/2000/svg";
          const checkSvg = document.createElementNS(svgNS, "svg");
          checkSvg.setAttribute("viewBox", "0 0 24 24");
          checkSvg.setAttribute("width", "16");
          checkSvg.setAttribute("height", "16");
          checkSvg.setAttribute("fill", "currentColor");
          const path = document.createElementNS(svgNS, "path");
          path.setAttribute("d", "M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z");
          checkSvg.appendChild(path);

          const textSpan = document.createElement("span");
          textSpan.textContent = " " + (t("histComplete") || "Complete");

          btn.replaceChildren(checkSvg, textSpan);
          setTimeout(() => {
            btn.classList.remove("ytdl-btn-success");
            btn.replaceChildren(...origNodes);
          }, 4000);
        }

        const openBtn = panel?.querySelector(`#ytdl-${prefix}-open-folder-btn`);
        if (openBtn) {
          openBtn.style.display = "inline-flex";
          openBtn.textContent = "📁 " + (t("histOpenFolder") || "Open Folder");
          openBtn.onclick = () => {
            window.YTDL.serverPost("/open_folder", { id: id, path: data.output_dir });
          };
        }

        window.YTDL.history.loadHistoryData(panel);

        this.progressHideTimers[type] = setTimeout(() => {
          if (progress) progress.style.display = "none";
        }, 6000);
        return;
      }

      if (data.status === "cancelled") {
        if (pct) pct.textContent = t("histCancelled") || "Cancelado";
        this.finishDownload();
        window.YTDL.history?.loadHistoryData(panel);
        this.progressHideTimers[type] = setTimeout(() => {
          if (progress) progress.style.display = "none";
        }, 2500);
        return;
      }

      if (data.status === "error") {
        if (pct) {
          pct.textContent = t("histError") || "Error";
          pct.title = data.error || "";
        }
        this.finishDownload();
        window.YTDL.history?.loadHistoryData(panel);
        return;
      }

      setTimeout(check, 800);
    };

    check();
  }
};
