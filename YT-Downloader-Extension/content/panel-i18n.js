/*
 * Panel i18n Module - Translations & Option Visibilities
 * YT Media Downloader Extension
 */

window.YTDL = window.YTDL || {};

window.YTDL.panelI18n = {
  // ─── Apply Panel Translations ───────────────────────────────
  applyPanelTranslations(panel, lang) {
    if (!panel) return;
    if (!lang) {
      lang = window.YTDL?.state?.currentLang || window.YTDL?.state?.defaultSettings?.defLang || (navigator.language && navigator.language.startsWith("es") ? "es" : "en");
    }
    if (window.YTDL?.state) {
      window.YTDL.state.currentLang = lang;
    }
    const t = (k) => typeof window.YTDL_I18N_get === "function" ? window.YTDL_I18N_get(lang, k) : k;

    // Header
    if (panel.querySelector("#i18n-subtitleCreator")) panel.querySelector("#i18n-subtitleCreator").textContent = t("subtitleCreator");
    if (panel.querySelector("#i18n-buyMeKofi")) panel.querySelector("#i18n-buyMeKofi").textContent = t("buyMeKofi");
    if (panel.querySelector("#ytdl-header-drag")) panel.querySelector("#ytdl-header-drag").setAttribute("title", t("dragTitle") || "Haz clic y arrastra para mover la ventana");

    // Tabs
    const tabs = panel.querySelectorAll(".ytdl-popup-tab");
    tabs.forEach(tab => {
      const dt = tab.dataset.tab;
      if (dt === "video") tab.lastChild.textContent = " " + t("tabVideo");
      if (dt === "audio") tab.lastChild.textContent = " " + t("tabAudio");
      if (dt === "history") tab.lastChild.textContent = " " + t("tabHistory");
    });

    // Video tab
    const errorLabel = panel.querySelector("#ytdl-server-err span");
    if (errorLabel?.dataset.i18nKey) errorLabel.textContent = t(errorLabel.dataset.i18nKey);
    if (panel.querySelector("#ytdl-retry")) panel.querySelector("#ytdl-retry").textContent = t("retryServer");
    if (panel.querySelector("#ytdl-loading span")) panel.querySelector("#ytdl-loading span").textContent = t("loadingQualities");
    if (panel.querySelector("#ytdl-vfmt-row label")) panel.querySelector("#ytdl-vfmt-row label").textContent = t("formatLabel");
    if (panel.querySelector("#ytdl-opt-thumb + span")) panel.querySelector("#ytdl-opt-thumb + span").textContent = t("thumbCb");
    if (panel.querySelector("#ytdl-opt-sub + span")) panel.querySelector("#ytdl-opt-sub + span").textContent = t("subCb");
    if (panel.querySelector("#ytdl-opt-v-audio + span")) panel.querySelector("#ytdl-opt-v-audio + span").textContent = t("audioCb");
    if (panel.querySelector("#ytdl-video-trim .ytdl-trim-title")) panel.querySelector("#ytdl-video-trim .ytdl-trim-title").textContent = t("trimLabel");
    if (panel.querySelector("#ytdl-video-trim .ytdl-preview-label")) panel.querySelector("#ytdl-video-trim .ytdl-preview-label").textContent = t("previewCb");
    if (panel.querySelector("#ytdl-audio-toggle-wrapper")) panel.querySelector("#ytdl-audio-toggle-wrapper").setAttribute("title", t("audioToggleTitle") || "Incluir / Excluir Audio");

    // Save as button texts
    if (panel.querySelector("#ytdl-v-save-as .ytdl-save-as-txt")) panel.querySelector("#ytdl-v-save-as .ytdl-save-as-txt").textContent = t("btnSaveAs") || "Guardar como...";
    if (panel.querySelector("#ytdl-a-save-as .ytdl-save-as-txt")) panel.querySelector("#ytdl-a-save-as .ytdl-save-as-txt").textContent = t("btnSaveAs") || "Guardar como...";

    // Chapters modal translations
    if (panel.querySelector("#ytdl-v-txt-chapters-btn")) panel.querySelector("#ytdl-v-txt-chapters-btn").textContent = t("btnSelectChapters") || "Seleccionar Capítulos";
    if (panel.querySelector("#ytdl-a-txt-chapters-btn")) panel.querySelector("#ytdl-a-txt-chapters-btn").textContent = t("btnSelectChapters") || "Seleccionar Capítulos";
    if (panel.querySelector("#ytdl-v-txt-playlist-btn")) panel.querySelector("#ytdl-v-txt-playlist-btn").textContent = t("btnSelectPlaylist") || "Seleccionar Playlist";
    if (panel.querySelector("#ytdl-a-txt-playlist-btn")) panel.querySelector("#ytdl-a-txt-playlist-btn").textContent = t("btnSelectPlaylist") || "Seleccionar Playlist";
    if (panel.querySelector("#ytdl-modal-title")) panel.querySelector("#ytdl-modal-title").textContent = t("chModalTitle") || "Capítulos del Video";
    if (panel.querySelector("#ytdl-modal-btn-all")) panel.querySelector("#ytdl-modal-btn-all").textContent = "✓ " + (t("btnSelectAll") || "Seleccionar todos");
    if (panel.querySelector("#ytdl-modal-btn-none")) panel.querySelector("#ytdl-modal-btn-none").textContent = "✗ " + (t("btnDeselectAll") || "Deseleccionar todos");
    if (panel.querySelector("#ytdl-modal-btn-apply")) panel.querySelector("#ytdl-modal-btn-apply").textContent = t("btnApplySelection") || "Aplicar Selección";

    // Audio tab
    const afmtRow = panel.querySelector("[data-content='audio'] .ytdl-opt-row:nth-of-type(1) label");
    if (afmtRow) afmtRow.textContent = t("formatLabel");
    const aqRow = panel.querySelector("[data-content='audio'] .ytdl-opt-row:nth-of-type(2) label");
    if (aqRow) aqRow.textContent = t("qualityLabel");
    if (panel.querySelector("#ytdl-opt-a-audio + span")) panel.querySelector("#ytdl-opt-a-audio + span").textContent = t("audioCb");
    if (panel.querySelector("#ytdl-audio-trim .ytdl-trim-title")) panel.querySelector("#ytdl-audio-trim .ytdl-trim-title").textContent = t("trimLabel");
    if (panel.querySelector("#ytdl-audio-trim .ytdl-preview-label")) panel.querySelector("#ytdl-audio-trim .ytdl-preview-label").textContent = t("previewCb");

    // Dynamic Download Button Labels
    this.updateDownloadButtons(panel);

    // History tab
    if (panel.querySelector(".ytdl-history-header span")) panel.querySelector(".ytdl-history-header span").textContent = t("histHeader");
    if (panel.querySelector("#ytdl-hist-clear")) panel.querySelector("#ytdl-hist-clear").setAttribute("title", t("histClear") || "Borrar Historial");
    if (panel.querySelector("#ytdl-v-open-folder-btn")) panel.querySelector("#ytdl-v-open-folder-btn").textContent = "📁 " + t("histOpenFolder");
    if (panel.querySelector("#ytdl-a-open-folder-btn")) panel.querySelector("#ytdl-a-open-folder-btn").textContent = "📁 " + t("histOpenFolder");

    // Config tab
    if (panel.querySelector("#i18n-cfgSelectLang")) panel.querySelector("#i18n-cfgSelectLang").textContent = t("cfgSelectLang");
    if (panel.querySelector("#i18n-cfgDefVfmt")) panel.querySelector("#i18n-cfgDefVfmt").textContent = t("cfgDefVfmt");
    if (panel.querySelector("#i18n-cfgDefVq")) panel.querySelector("#i18n-cfgDefVq").textContent = t("cfgDefVq");
    if (panel.querySelector("#i18n-cfgDefAfmt")) panel.querySelector("#i18n-cfgDefAfmt").textContent = t("cfgDefAfmt");
    if (panel.querySelector("#i18n-cfgDefAq")) panel.querySelector("#i18n-cfgDefAq").textContent = t("cfgDefAq");
    if (panel.querySelector("#i18n-cfgDefCheckboxes")) panel.querySelector("#i18n-cfgDefCheckboxes").textContent = t("cfgDefCheckboxes");
    if (panel.querySelector("#i18n-cfgThumbCheck")) panel.querySelector("#i18n-cfgThumbCheck").textContent = t("cfgThumbCheck");
    if (panel.querySelector("#i18n-cfgSubCheck")) panel.querySelector("#i18n-cfgSubCheck").textContent = t("cfgSubCheck");
    if (panel.querySelector("#i18n-cfgAudioCheck")) panel.querySelector("#i18n-cfgAudioCheck").textContent = t("cfgAudioCheck");
    if (panel.querySelector("#i18n-cfgAdditionalTitle")) panel.querySelector("#i18n-cfgAdditionalTitle").textContent = t("cfgAdditionalTitle") || "Opciones adicionales";
    if (panel.querySelector("#ytdl-lbl-lufs")) panel.querySelector("#ytdl-lbl-lufs").textContent = t("cfgLufsNorm") || "Normalización de Volumen de Audio (LUFS)";
    if (panel.querySelector("#ytdl-lbl-gif")) panel.querySelector("#ytdl-lbl-gif").textContent = t("cfgGifExport") || "Activar exportación como GIF / WebP Animado";
    if (panel.querySelector("#ytdl-lbl-meta")) panel.querySelector("#ytdl-lbl-meta").textContent = t("cfgAudioMeta") || "Descarga automática de Metadata de Audio";
    if (panel.querySelector("#i18n-saveBtn")) panel.querySelector("#i18n-saveBtn").textContent = t("saveBtn") || "Guardar";
    if (panel.querySelector("#ytdl-txt-check-updates")) panel.querySelector("#ytdl-txt-check-updates").textContent = t("updateCheckBtn") || "Buscar actualizaciones";
    if (panel.querySelector("#ytdl-update-title")) panel.querySelector("#ytdl-update-title").textContent = t("updateTitle") || "¡Nueva actualización disponible!";
    if (panel.querySelector("#ytdl-update-install-txt")) panel.querySelector("#ytdl-update-install-txt").textContent = t("updateInstallBtn") || "View on GitHub";
    if (panel.querySelector("#ytdl-update-btn-later")) panel.querySelector("#ytdl-update-btn-later").textContent = t("updateLaterBtn") || "Recordarme más tarde";

    if (panel.querySelector("#ytdl-v-add-trim")) panel.querySelector("#ytdl-v-add-trim").setAttribute("title", t("optAddTrim") || "+");
    if (panel.querySelector("#ytdl-a-add-trim")) panel.querySelector("#ytdl-a-add-trim").setAttribute("title", t("optAddTrim") || "+");
    panel.querySelectorAll(".ytdl-chapters-header .ytdl-preview-label").forEach(s => { s.textContent = t("optChapters") || "Descargar por Capítulos"; });

    if (panel.querySelector("#ytdl-history-list") && window.YTDL?.history?.loadHistoryData) {
      window.YTDL.history.loadHistoryData(panel);
    }
  },

  // ─── Apply Option Visibilities ──────────────────────────────
  applyOptionVisibilities(panel) {
    if (!panel) return;
    const isThumbEnabled = panel.querySelector("#ytdl-def-thumb")?.checked || !!window.YTDL.state.defaultSettings.defThumb;
    const isSubEnabled = panel.querySelector("#ytdl-def-sub")?.checked || !!window.YTDL.state.defaultSettings.defSub;
    const isAudioEnabled = panel.querySelector("#ytdl-def-audio")?.checked || !!window.YTDL.state.defaultSettings.defAudio;
    const isGifEnabled = panel.querySelector("#ytdl-opt-gif-export")?.checked || !!window.YTDL.state.defaultSettings.gifExport;

    const gifChip = panel.querySelector('#ytdl-v-fmt .ytdl-chip[data-v="gif"]');
    const webpChip = panel.querySelector('#ytdl-v-fmt .ytdl-chip[data-v="webp"]');
    if (gifChip) gifChip.style.display = isGifEnabled ? "inline-flex" : "none";
    if (webpChip) webpChip.style.display = isGifEnabled ? "inline-flex" : "none";

    const thumbContainer = panel.querySelector("#ytdl-opt-thumb")?.closest(".ytdl-checkbox-label");
    if (thumbContainer) thumbContainer.style.display = isThumbEnabled ? "flex" : "none";

    const subContainer = panel.querySelector("#ytdl-opt-sub")?.closest(".ytdl-checkbox-label");
    const selSub = panel.querySelector("#ytdl-sel-sub");
    if (subContainer) subContainer.style.display = isSubEnabled ? "flex" : "none";
    if (!isSubEnabled && selSub) selSub.style.display = "none";
    else if (isSubEnabled && selSub && panel.querySelector("#ytdl-opt-sub")?.checked) selSub.style.display = "block";

    const vAudioContainer = panel.querySelector("#ytdl-opt-v-audio")?.closest(".ytdl-checkbox-label");
    const selVAudio = panel.querySelector("#ytdl-sel-v-audio");
    if (vAudioContainer) vAudioContainer.style.display = isAudioEnabled ? "flex" : "none";
    if (!isAudioEnabled && selVAudio) selVAudio.style.display = "none";
    else if (isAudioEnabled && selVAudio && panel.querySelector("#ytdl-opt-v-audio")?.checked) selVAudio.style.display = "block";

    const aAudioContainer = panel.querySelector("#ytdl-opt-a-audio")?.closest(".ytdl-checkbox-label");
    const selAAudio = panel.querySelector("#ytdl-sel-a-audio");
    if (aAudioContainer) aAudioContainer.style.display = isAudioEnabled ? "flex" : "none";
    if (!isAudioEnabled && selAAudio) selAAudio.style.display = "none";
    else if (isAudioEnabled && selAAudio && panel.querySelector("#ytdl-opt-a-audio")?.checked) selAAudio.style.display = "block";

    const vExtras = panel.querySelector('[data-content="video"] .ytdl-opt-extras');
    if (vExtras) {
      vExtras.style.display = (isThumbEnabled || isSubEnabled || isAudioEnabled) ? "block" : "none";
    }
    const aExtras = panel.querySelector('[data-content="audio"] .ytdl-opt-extras');
    if (aExtras) {
      aExtras.style.display = isAudioEnabled ? "block" : "none";
    }
  },

  // ─── Dynamic Download Button Text Updater ─────────────────────
  updateDownloadButtons(panel) {
    if (!panel) return;
    const lang = window.YTDL?.state?.currentLang || window.YTDL?.state?.defaultSettings?.defLang || (navigator.language && navigator.language.startsWith("es") ? "es" : "en");
    const t = (k) => typeof window.YTDL_I18N_get === "function" ? window.YTDL_I18N_get(lang, k) : k;

    // Video Tab
    const vPlaylist = window.YTDL?.state?.selectedPlaylistItems_v || [];
    const vChapters = window.YTDL?.state?.selectedChapters_v || [];
    const vTrims = window.YTDL?.state?.trims_video || [];
    const vBtn = panel.querySelector("#ytdl-dl-video");
    if (vBtn) {
      let label = t("dlVideoBtn");
      if (vPlaylist.length > 0) {
        label = (t("dlMultiPlaylist") || "Descargar Playlist ({n})").replace("{n}", vPlaylist.length);
        vBtn.setAttribute("title", (t("dlMultiPlaylistTooltip") || "Descargar los {n} videos seleccionados de la playlist").replace("{n}", vPlaylist.length));
      } else {
        vBtn.setAttribute("title", t("dlSingleVideoTooltip") || "Descargar el video actual");
        if (vChapters.length > 0) {
          if (vChapters.length === 1) {
            label = t("dlSingleChapter");
          } else {
            label = (t("dlMultiChapters") || "Descargar Capítulos ({n})").replace("{n}", vChapters.length);
          }
        } else if (vTrims.length > 0) {
          if (vTrims.length === 1) {
            label = t("dlSingleTrim");
          } else {
            label = (t("dlMultiTrims") || "Descargar Recortes ({n})").replace("{n}", vTrims.length);
          }
        }
        const audioToggle = panel.querySelector("#ytdl-v-include-audio");
        if (audioToggle && !audioToggle.checked && vChapters.length === 0 && vTrims.length === 0) {
          label += " " + (t("noAudioNotice") || "(Sin Audio)");
        }
      }
      const textNode = vBtn.lastChild;
      if (textNode) textNode.textContent = " " + label;
    }

    // Audio Tab
    const aPlaylist = window.YTDL?.state?.selectedPlaylistItems_a || [];
    const aChapters = window.YTDL?.state?.selectedChapters_a || [];
    const aTrims = window.YTDL?.state?.trims_audio || [];
    const aBtn = panel.querySelector("#ytdl-dl-audio");
    if (aBtn) {
      let label = t("dlAudioBtn");
      if (aPlaylist.length > 0) {
        label = (t("dlMultiPlaylist") || "Descargar Playlist ({n})").replace("{n}", aPlaylist.length);
        aBtn.setAttribute("title", (t("dlMultiPlaylistTooltip") || "Descargar los {n} audios seleccionados de la playlist").replace("{n}", aPlaylist.length));
      } else {
        aBtn.setAttribute("title", t("dlSingleAudioTooltip") || "Descargar el audio del video actual");
        if (aChapters.length > 0) {
          if (aChapters.length === 1) {
            label = t("dlSingleChapter");
          } else {
            label = (t("dlMultiChapters") || "Descargar Capítulos ({n})").replace("{n}", aChapters.length);
          }
        } else if (aTrims.length > 0) {
          if (aTrims.length === 1) {
            label = t("dlSingleTrim");
          } else {
            label = (t("dlMultiAudios") || "Descargar Audios ({n})").replace("{n}", aTrims.length);
          }
        }
      }
      const textNode = aBtn.lastChild;
      if (textNode) textNode.textContent = " " + label;
    }
    window.YTDL.download.syncCancelButtons(panel);
  }
};
