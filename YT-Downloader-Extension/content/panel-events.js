/*
 * Panel Events Module - Panel Logic & Event Wiring
 * YT Media Downloader Extension
 */

window.YTDL = window.YTDL || {};

window.YTDL.panelEvents = {
  // ─── Clamp Position to Screen Viewport ───────────────────────
  clampPosition(left, top, pWidth = 340, pHeight = 450) {
    const minMargin = 8;
    const maxLeft = Math.max(minMargin, window.innerWidth - pWidth - minMargin);
    const maxTop = Math.max(minMargin, window.innerHeight - pHeight - minMargin);

    return {
      left: Math.min(Math.max(left, minMargin), maxLeft),
      top: Math.min(Math.max(top, minMargin), maxTop)
    };
  },

  // ─── Setup Panel Events ─────────────────────────────────────
  setupPanelEvents(panel) {
    // Close
    panel.querySelector("#ytdl-close-btn").addEventListener("click", () => {
      window.YTDL.preview.stopPreview();
      if (window.YTDL.state.trimUpdateHandlers) {
        window.YTDL.state.trimUpdateHandlers.forEach(h => h.destroy());
        window.YTDL.state.trimUpdateHandlers = [];
      }
      panel.classList.remove("ytdl-popup-show");
      setTimeout(() => panel.remove(), 200);
      window.YTDL.state.panelOpen = false;
    });

    // Drag & Drop on header
    const header = panel.querySelector(".ytdl-popup-header");
    const inner = panel.querySelector(".ytdl-popup-inner");
    if (header && inner) {
      let dragging = false, startX, startY, startLeft, startTop;

      header.addEventListener("mousedown", (e) => {
        if (e.target.closest("#ytdl-close-btn")) return;
        dragging = true;
        panel.classList.add("ytdl-dragging");

        const rect = panel.getBoundingClientRect();
        startX = e.clientX;
        startY = e.clientY;
        startLeft = rect.left;
        startTop = rect.top;

        panel.style.position = "fixed";
        panel.style.left = startLeft + "px";
        panel.style.top = startTop + "px";
        panel.style.bottom = "auto";
        panel.style.right = "auto";

        e.preventDefault();
      });

      document.addEventListener("mousemove", (e) => {
        if (!dragging) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        const pWidth = panel.offsetWidth || 340;
        const pHeight = panel.offsetHeight || 450;
        const clamped = this.clampPosition(startLeft + dx, startTop + dy, pWidth, pHeight);
        panel.style.left = clamped.left + "px";
        panel.style.top = clamped.top + "px";
      });

      document.addEventListener("mouseup", () => {
        if (dragging) {
          dragging = false;
          panel.classList.remove("ytdl-dragging");
          const rect = panel.getBoundingClientRect();
          const pWidth = rect.width || 340;
          const pHeight = rect.height || 450;
          const clamped = this.clampPosition(rect.left, rect.top, pWidth, pHeight);
          panel.style.left = clamped.left + "px";
          panel.style.top = clamped.top + "px";

          const savedPos = { left: clamped.left, top: clamped.top };
          if (typeof chrome !== 'undefined' && chrome.storage?.local) {
            chrome.storage.local.set({ ytdl_panel_pos: savedPos });
          }
          try { localStorage.setItem("ytdl_panel_pos", JSON.stringify(savedPos)); } catch(err){}
        }
      });
    }

    // Tabs
    panel.querySelectorAll(".ytdl-popup-tab").forEach(tab => {
      tab.addEventListener("click", () => {
        panel.querySelectorAll(".ytdl-popup-tab").forEach(t => t.classList.remove("active"));
        panel.querySelectorAll(".ytdl-popup-content").forEach(c => c.classList.remove("active"));
        tab.classList.add("active");
        panel.querySelector(`[data-content="${tab.dataset.tab}"]`).classList.add("active");
        if (tab.dataset.tab === "history") {
          window.YTDL.history.loadHistoryData(panel);
        } else {
          window.YTDL.history?.stopAutoRefresh();
        }
      });
    });

    panel.querySelector("#ytdl-hist-refresh")?.addEventListener("click", () => {
      window.YTDL.history.loadHistoryData(panel);
    });

    panel.querySelector("#ytdl-hist-clear")?.addEventListener("click", () => {
      window.YTDL.serverPost("/clear_history", {}).then(() => {
        if (window.YTDL.storage?.local) {
          window.YTDL.storage.local.set({ ytdl_history: [] }, () => {
            window.YTDL.history.loadHistoryData(panel);
          });
        } else {
          window.YTDL.history.loadHistoryData(panel);
        }
      });
    });

    // Chips
    panel.querySelectorAll(".ytdl-chips").forEach(group => {
      group.querySelectorAll(".ytdl-chip").forEach(chip => {
        chip.addEventListener("click", () => {
          group.querySelectorAll(".ytdl-chip").forEach(c => c.classList.remove("active"));
          chip.classList.add("active");
          if (group.id === "ytdl-v-fmt") window.YTDL.videoData.renderQualities();
        });
      });
    });

    // Sliders & Multi-Trims (+)
    window.YTDL.sliders.setupSliders(panel);

    panel.querySelector("#ytdl-v-add-trim")?.addEventListener("click", (e) => { e.preventDefault(); window.YTDL.sliders.addCurrentTrimSlice("v"); });
    panel.querySelector("#ytdl-a-add-trim")?.addEventListener("click", (e) => { e.preventDefault(); window.YTDL.sliders.addCurrentTrimSlice("a"); });



    // ─── Chapter Modal Open Buttons ──────────────────────────────
    const vOpenModal = panel.querySelector("#ytdl-v-btn-open-modal");
    const aOpenModal = panel.querySelector("#ytdl-a-btn-open-modal");
    if (vOpenModal) vOpenModal.addEventListener("click", () => this.openChaptersModal(panel, "v"));
    if (aOpenModal) aOpenModal.addEventListener("click", () => this.openChaptersModal(panel, "a"));

    // ─── Chapter Modal Actions (Select All, Deselect All, Close, Apply) ─
    const modal = panel.querySelector("#ytdl-chapters-modal");
    if (modal) {
      const btnAll = modal.querySelector("#ytdl-modal-btn-all");
      const btnNone = modal.querySelector("#ytdl-modal-btn-none");
      const btnClose = modal.querySelector("#ytdl-modal-close");
      const btnApply = modal.querySelector("#ytdl-modal-btn-apply");

      if (btnAll) {
        btnAll.addEventListener("click", () => {
          modal.querySelectorAll("#ytdl-modal-list input[type='checkbox']").forEach(cb => cb.checked = true);
          this.updateModalSelectAllState(modal);
        });
      }
      if (btnNone) {
        btnNone.addEventListener("click", () => {
          modal.querySelectorAll("#ytdl-modal-list input[type='checkbox']").forEach(cb => cb.checked = false);
          this.updateModalSelectAllState(modal);
        });
      }

      const saveModalSelection = () => {
        const prefix = modal.dataset.currentPrefix || "v";
        const selected = [];
        modal.querySelectorAll("#ytdl-modal-list input[type='checkbox']").forEach(cb => {
          if (cb.checked) {
            const { range, title, start, end } = cb.dataset;
            selected.push({ range, title, start, end, text: title + " (" + range + ")" });
          }
        });
        window.YTDL.state[`selectedChapters_${prefix}`] = selected;
        this.updateChaptersBreakdown(panel, prefix);
        modal.style.display = "none";
      };

      if (btnClose) btnClose.addEventListener("click", saveModalSelection);
      if (btnApply) btnApply.addEventListener("click", saveModalSelection);
    }

    // ─── Playlist Modal Open Buttons ─────────────────────────────
    const vOpenPlModal = panel.querySelector("#ytdl-v-btn-open-playlist-modal");
    const aOpenPlModal = panel.querySelector("#ytdl-a-btn-open-playlist-modal");
    if (vOpenPlModal) vOpenPlModal.addEventListener("click", () => this.openPlaylistModal(panel, "v"));
    if (aOpenPlModal) aOpenPlModal.addEventListener("click", () => this.openPlaylistModal(panel, "a"));

    // ─── Playlist Modal Actions ──────────────────────────────────
    const plModal = panel.querySelector("#ytdl-playlist-modal");
    if (plModal) {
      const btnAll = plModal.querySelector("#ytdl-pl-modal-btn-all");
      const btnNone = plModal.querySelector("#ytdl-pl-modal-btn-none");
      const btnClose = plModal.querySelector("#ytdl-pl-modal-close");
      const btnApply = plModal.querySelector("#ytdl-pl-modal-btn-apply");

      if (btnAll) {
        btnAll.addEventListener("click", () => {
          plModal.querySelectorAll("#ytdl-pl-modal-list input[type='checkbox']").forEach(cb => cb.checked = true);
          this.updatePlaylistSelectAllState(plModal);
        });
      }
      if (btnNone) {
        btnNone.addEventListener("click", () => {
          plModal.querySelectorAll("#ytdl-pl-modal-list input[type='checkbox']").forEach(cb => cb.checked = false);
          this.updatePlaylistSelectAllState(plModal);
        });
      }

      const savePlModalSelection = () => {
        const prefix = plModal.dataset.currentPrefix || "v";
        const selected = [];
        plModal.querySelectorAll("#ytdl-pl-modal-list input[type='checkbox']").forEach(cb => {
          if (cb.checked) {
            selected.push({
              index: parseInt(cb.dataset.index || "0"),
              id: cb.dataset.id,
              title: cb.dataset.title,
              url: cb.dataset.url,
              duration_str: cb.dataset.durationStr
            });
          }
        });
        window.YTDL.state[`selectedPlaylistItems_${prefix}`] = selected;
        this.updatePlaylistBreakdown(panel, prefix);
        plModal.style.display = "none";
      };

      if (btnClose) btnClose.addEventListener("click", savePlModalSelection);
      if (btnApply) btnApply.addEventListener("click", savePlModalSelection);
    }

    // Include/Exclude Audio toggle in Video tab
    panel.querySelector("#ytdl-v-include-audio")?.addEventListener("change", (e) => {
      const isAudioOn = e.target.checked;
      const icon = panel.querySelector("#ytdl-audio-icon");
      if (icon) {
        icon.src = (typeof chrome !== 'undefined' && chrome.runtime) ? chrome.runtime.getURL(isAudioOn ? 'icons/audio.png' : 'icons/no-audio.png') : '';
      }
      window.YTDL.panelI18n.applyPanelTranslations(panel, window.YTDL.state.defaultSettings.defLang || "en");
    });

    // Preview trim checkboxes
    panel.querySelector("#ytdl-v-preview-cb")?.addEventListener("change", (e) => {
      if (e.target.checked) {
        window.YTDL.preview.startPreview("v", !window.YTDL.buttons.isApplyingScissors);
      } else {
        window.YTDL.preview.stopPreview();
      }
    });
    panel.querySelector("#ytdl-a-preview-cb")?.addEventListener("change", (e) => {
      if (e.target.checked) {
        window.YTDL.preview.startPreview("a", !window.YTDL.buttons.isApplyingScissors);
      } else {
        window.YTDL.preview.stopPreview();
      }
    });

    // Retry
    panel.querySelector("#ytdl-retry")?.addEventListener("click", () => {
      window.YTDL.videoData.loadVideoData();
    });

    // Download Video
    panel.querySelector("#ytdl-dl-video").addEventListener("click", () => window.YTDL.download.startDownload("video"));

    // Download Audio
    panel.querySelector("#ytdl-dl-audio").addEventListener("click", () => window.YTDL.download.startDownload("audio"));
    panel.querySelectorAll("[data-cancel-download]").forEach(button => {
      button.addEventListener("click", () => window.YTDL.download.cancelActiveDownload(button.dataset.cancelDownload));
    });
    window.YTDL.download.syncCancelButtons(panel);

    // Save Config
    panel.querySelector("#ytdl-save-cfg").addEventListener("click", () => {
      const dLang = panel.querySelector("#ytdl-def-lang")?.value || "en";
      const vfmt = panel.querySelector("#ytdl-def-vfmt").value;
      const vq = panel.querySelector("#ytdl-def-vq").value;
      const afmt = panel.querySelector("#ytdl-def-afmt").value;
      const aq = panel.querySelector("#ytdl-def-aq").value;
      const dThumb = panel.querySelector("#ytdl-def-thumb")?.checked || false;
      const dSub = panel.querySelector("#ytdl-def-sub")?.checked || false;
      const dAudio = panel.querySelector("#ytdl-def-audio")?.checked || false;
      const dLufs = panel.querySelector("#ytdl-opt-lufs")?.checked || false;
      const dGif = panel.querySelector("#ytdl-opt-gif-export")?.checked || false;
      const dMeta = panel.querySelector("#ytdl-opt-audio-meta")?.checked || false;
      window.YTDL.state.defaultSettings = { defLang: dLang, videoFormat: vfmt, videoQuality: vq, audioFormat: afmt, audioQuality: aq, defThumb: dThumb, defSub: dSub, defAudio: dAudio, lufsNorm: dLufs, gifExport: dGif, audioMeta: dMeta };
      window.YTDL.storage.local.set({ settings: window.YTDL.state.defaultSettings }, () => {
        window.YTDL.panelI18n.applyOptionVisibilities(panel);
        window.YTDL.panelI18n.applyPanelTranslations(panel, window.YTDL.state.defaultSettings.defLang);
        const msg = panel.querySelector("#ytdl-cfg-msg");
        const t = (k) => typeof window.YTDL_I18N_get === "function" ? window.YTDL_I18N_get(window.YTDL.state.defaultSettings.defLang, k) : k;
        msg.textContent = t("savedMsg") || "Saved!";
        msg.className = "ytdl-cfg-msg ok";
        setTimeout(() => { msg.textContent = ""; msg.className = "ytdl-cfg-msg"; }, 2000);
      });
    });

    panel.querySelector("#ytdl-def-lang")?.addEventListener("change", () => {
      const selectedLang = panel.querySelector("#ytdl-def-lang").value;
      window.YTDL.state.defaultSettings.defLang = selectedLang;
      window.YTDL.storage.local.set({ settings: window.YTDL.state.defaultSettings }, () => {
        window.YTDL.panelI18n.applyPanelTranslations(panel, selectedLang);
      });
    });

    ["#ytdl-def-thumb", "#ytdl-def-sub", "#ytdl-def-audio", "#ytdl-opt-gif-export"].forEach(sel => {
      panel.querySelector(sel)?.addEventListener("change", () => {
        window.YTDL.panelI18n.applyOptionVisibilities(panel);
      });
    });

    // Load saved config
    window.YTDL.storage.local.get("settings", (r) => {
      if (r.settings) {
        window.YTDL.state.defaultSettings = { ...window.YTDL.state.defaultSettings, ...r.settings };
        if (r.settings.defLang && panel.querySelector("#ytdl-def-lang")) {
          panel.querySelector("#ytdl-def-lang").value = r.settings.defLang;
        } else if (panel.querySelector("#ytdl-def-lang")) {
          panel.querySelector("#ytdl-def-lang").value = window.YTDL.state.defaultSettings.defLang || "en";
        }
        if (r.settings.videoFormat) panel.querySelector("#ytdl-def-vfmt").value = r.settings.videoFormat;
        if (r.settings.videoQuality) panel.querySelector("#ytdl-def-vq").value = r.settings.videoQuality;
        if (r.settings.audioFormat) panel.querySelector("#ytdl-def-afmt").value = r.settings.audioFormat;
        if (r.settings.audioQuality) panel.querySelector("#ytdl-def-aq").value = r.settings.audioQuality;
        if (r.settings.defThumb !== undefined && panel.querySelector("#ytdl-def-thumb")) panel.querySelector("#ytdl-def-thumb").checked = !!r.settings.defThumb;
        if (r.settings.defSub !== undefined && panel.querySelector("#ytdl-def-sub")) panel.querySelector("#ytdl-def-sub").checked = !!r.settings.defSub;
        if (r.settings.defAudio !== undefined && panel.querySelector("#ytdl-def-audio")) panel.querySelector("#ytdl-def-audio").checked = !!r.settings.defAudio;
        if (r.settings.lufsNorm !== undefined && panel.querySelector("#ytdl-opt-lufs")) panel.querySelector("#ytdl-opt-lufs").checked = !!r.settings.lufsNorm;
        if (r.settings.gifExport !== undefined && panel.querySelector("#ytdl-opt-gif-export")) panel.querySelector("#ytdl-opt-gif-export").checked = !!r.settings.gifExport;
        if (r.settings.audioMeta !== undefined && panel.querySelector("#ytdl-opt-audio-meta")) panel.querySelector("#ytdl-opt-audio-meta").checked = !!r.settings.audioMeta;

        const vfmtChip = panel.querySelector(`#ytdl-v-fmt .ytdl-chip[data-v="${window.YTDL.state.defaultSettings.videoFormat}"]`);
        if (vfmtChip) {
          panel.querySelectorAll("#ytdl-v-fmt .ytdl-chip").forEach(c => c.classList.remove("active"));
          vfmtChip.classList.add("active");
        }
        const afmtChip = panel.querySelector(`#ytdl-a-fmt .ytdl-chip[data-v="${window.YTDL.state.defaultSettings.audioFormat}"]`);
        if (afmtChip) {
          panel.querySelectorAll("#ytdl-a-fmt .ytdl-chip").forEach(c => c.classList.remove("active"));
          afmtChip.classList.add("active");
        }
        const aqChip = panel.querySelector(`#ytdl-a-q .ytdl-chip[data-v="${window.YTDL.state.defaultSettings.audioQuality}"]`);
        if (aqChip) {
          panel.querySelectorAll("#ytdl-a-q .ytdl-chip").forEach(c => c.classList.remove("active"));
          aqChip.classList.add("active");
        }
      }
      window.YTDL.panelI18n.applyOptionVisibilities(panel);
      window.YTDL.panelI18n.applyPanelTranslations(panel, window.YTDL.state.defaultSettings.defLang || "en");
    });

    // Initialize updater module (check for updates and wire events)
    if (window.YTDL?.updater?.init) {
      window.YTDL.updater.init(panel);
    }

    panel.addEventListener("mousedown", (e) => e.stopPropagation());
    panel.addEventListener("pointerdown", (e) => e.stopPropagation());

    // Click outside to close
    document.addEventListener("mousedown", function outsideClick(e) {
      if (document.getElementById("ytdl-popup-panel")?.contains(e.target)) return;
      if (document.getElementById("ytdl-action-btn")?.contains(e.target)) return;
      if (e.target.closest("#movie_player, .html5-video-player, video, ytd-player")) return;

      window.YTDL.preview.stopPreview();
      const p = document.getElementById("ytdl-popup-panel");
      if (p) {
        p.classList.remove("ytdl-popup-show");
        setTimeout(() => p.remove(), 200);
      }
      window.YTDL.state.panelOpen = false;
      document.removeEventListener("mousedown", outsideClick);
    });
  },

  // ─── Open Chapters Modal ──────────────────────────────────────
  openChaptersModal(panel, prefix) {
    if (!panel) return;
    const modal = panel.querySelector("#ytdl-chapters-modal");
    if (!modal) return;
    const list = modal.querySelector("#ytdl-modal-list");
    if (!list) return;

    const chapters = window.YTDL.state.currentChapters || window.YTDL.state.videoInfo?.chapters || [];
    if (!window.YTDL.state[`selectedChapters_${prefix}`]) {
      window.YTDL.state[`selectedChapters_${prefix}`] = [];
    }
    const currentSelRanges = new Set(window.YTDL.state[`selectedChapters_${prefix}`].map(x => x.range));

    list.textContent = "";
    chapters.forEach((c, idx) => {
      const startTime = window.YTDL.formatTime(c.start_time);
      const endTime = window.YTDL.formatTime(c.end_time);
      const range = `${startTime}-${endTime}`;

      const item = document.createElement("label");
      item.className = "ytdl-modal-ch-item";

      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.dataset.range = range;
      cb.dataset.title = c.title;
      cb.dataset.start = String(c.start_time);
      cb.dataset.end = String(c.end_time);
      cb.checked = currentSelRanges.has(range);
      cb.addEventListener("change", () => this.updateModalSelectAllState(modal));

      const info = document.createElement("span");
      info.className = "ytdl-modal-ch-info";
      info.textContent = `${idx + 1}. ${c.title}`;

      const time = document.createElement("span");
      time.className = "ytdl-modal-ch-time";
      time.textContent = `${startTime} - ${endTime}`;

      item.appendChild(cb);
      item.appendChild(info);
      item.appendChild(time);
      list.appendChild(item);
    });

    modal.dataset.currentPrefix = prefix;
    this.updateModalSelectAllState(modal);
    modal.style.display = "flex";
  },

  // ─── Update Modal Select All Button State ─────────────────────
  updateModalSelectAllState(modal) {
    if (!modal) return;
    const btnAll = modal.querySelector("#ytdl-modal-btn-all");
    if (!btnAll) return;

    const checkboxes = Array.from(modal.querySelectorAll("#ytdl-modal-list input[type='checkbox']"));
    const allChecked = checkboxes.length > 0 && checkboxes.every(cb => cb.checked);
    if (allChecked) {
      btnAll.classList.add("active");
    } else {
      btnAll.classList.remove("active");
    }
  },

  updateChaptersBreakdown(panel, prefix) {
    if (!panel) return;
    const bd = panel.querySelector(`#ytdl-${prefix}-chapters-breakdown`);
    if (!bd) return;

    const sel = window.YTDL.state[`selectedChapters_${prefix}`] || [];
    bd.textContent = "";
    if (sel.length === 0) {
      bd.style.display = "none";
    } else {
      bd.style.display = "block";
      sel.forEach((c) => {
        const badge = document.createElement("span");
        badge.className = "ytdl-ch-badge";
        badge.textContent = `${c.title} (${c.range})`;
        bd.appendChild(badge);
      });
    }
    if (window.YTDL?.panelI18n?.updateDownloadButtons) {
      window.YTDL.panelI18n.updateDownloadButtons(panel);
    }
  },

  // ─── Open Playlist Modal ──────────────────────────────────────
  openPlaylistModal(panel, prefix) {
    if (!panel) return;
    const modal = panel.querySelector("#ytdl-playlist-modal");
    if (!modal) return;
    const list = modal.querySelector("#ytdl-pl-modal-list");
    if (!list) return;

    const items = window.YTDL.state.playlistInfo?.items || [];
    if (!window.YTDL.state[`selectedPlaylistItems_${prefix}`]) {
      window.YTDL.state[`selectedPlaylistItems_${prefix}`] = [];
    }
    const currentSelIds = new Set(window.YTDL.state[`selectedPlaylistItems_${prefix}`].map(x => x.id));

    list.textContent = "";
    items.forEach((item, idx) => {
      const row = document.createElement("label");
      row.className = "ytdl-modal-ch-item";

      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.dataset.index = item.index || (idx + 1);
      cb.dataset.id = item.id || "";
      cb.dataset.title = item.title || "";
      cb.dataset.url = item.url || "";
      cb.dataset.durationStr = item.duration_str || "";
      cb.checked = currentSelIds.has(item.id);
      cb.addEventListener("change", () => this.updatePlaylistSelectAllState(modal));

      const info = document.createElement("span");
      info.className = "ytdl-modal-ch-info";
      info.textContent = `${item.index || (idx + 1)}. ${item.title}`;

      const time = document.createElement("span");
      time.className = "ytdl-modal-ch-time";
      time.textContent = item.duration_str || "";

      row.appendChild(cb);
      row.appendChild(info);
      row.appendChild(time);
      list.appendChild(row);
    });

    modal.dataset.currentPrefix = prefix;
    this.updatePlaylistSelectAllState(modal);
    modal.style.display = "flex";
  },

  // ─── Update Playlist Select All Button State ──────────────────
  updatePlaylistSelectAllState(modal) {
    if (!modal) return;
    const btnAll = modal.querySelector("#ytdl-pl-modal-btn-all");
    if (!btnAll) return;

    const checkboxes = Array.from(modal.querySelectorAll("#ytdl-pl-modal-list input[type='checkbox']"));
    const allChecked = checkboxes.length > 0 && checkboxes.every(cb => cb.checked);
    if (allChecked) {
      btnAll.classList.add("active");
    } else {
      btnAll.classList.remove("active");
    }
  },

  updatePlaylistBreakdown(panel, prefix) {
    if (!panel) return;
    const bd = panel.querySelector(`#ytdl-${prefix}-playlist-breakdown`);
    if (!bd) return;

    const sel = window.YTDL.state[`selectedPlaylistItems_${prefix}`] || [];
    bd.textContent = "";
    if (sel.length === 0) {
      bd.style.display = "none";
    } else {
      bd.style.display = "block";
      const badge = document.createElement("span");
      badge.className = "ytdl-ch-badge";
      badge.style.background = "rgba(62, 166, 255, 0.2)";
      badge.style.color = "#3ea6ff";
      badge.style.border = "1px solid rgba(62, 166, 255, 0.4)";
      
      const getLang = () => window.YTDL?.state?.defaultSettings?.defLang || "en";
      const t = (k) => typeof window.YTDL_I18N_get === "function" ? window.YTDL_I18N_get(getLang(), k) : k;
      const countTpl = t("plSelectedCount") || "{n} video(s) seleccionado(s)";
      badge.textContent = countTpl.replace("{n}", sel.length);
      bd.appendChild(badge);
    }
    if (window.YTDL?.panelI18n?.updateDownloadButtons) {
      window.YTDL.panelI18n.updateDownloadButtons(panel);
    }
  }
};
