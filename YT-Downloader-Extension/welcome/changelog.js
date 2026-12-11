/*
 * Changelog Page Script - YT Media Downloader Extension v1.3.6
 * Multi-language support & language switcher
 */

document.addEventListener("DOMContentLoaded", () => {
  const storage = typeof chrome !== "undefined" ? chrome.storage : browser.storage;
  const langSelect = document.getElementById("langSelect");

  const translations = {
    en: {
      title: "YT Media Downloader — Release v1.3.6",
      subtitle: "Update the extension and Companion Server to v1.3.6 together.",
      extTitle: "Downloads and exports",
      srvTitle: "Companion Server",
      extItem1T: "Selected formats",
      extItem1D: "Single videos and playlists use the selected MP4, WebM, or MKV format.",
      extItem2T: "Audio tracks",
      extItem2D: "The original is preferred by default. You can select another track even if the video already has audio.",
      extItem3T: "Chapters, cuts, and extras",
      extItem3D: "Selected chapters and cuts are exported separately. Requested subtitles (.srt) and thumbnails are saved alongside the media.",
      extItem4T: "Queue and history",
      extItem4D: "Cancel an active download from the Video or Audio tab. Finished files are preserved and interrupted downloads appear in the history.",
      srvItem1T: "GIF and WebP",
      srvItem1D: "The download shows an error if conversion fails.",
      srvItem2T: "Updates and privacy",
      srvItem2D: "Update alerts open the official GitHub releases page. The companion works without reading browser sessions, so videos that require sign-in may be unavailable.",
      ctaTitle: "💖 Support the project or leave a review!",
      ctaDesc: "If you find this app helpful, a review on the Mozilla Add-ons store is immensely appreciated to gain visibility, or consider buying me a Ko-Fi!",
      ctaKofi: "☕ Buy me a Ko-Fi!",
      ctaGithub: "⭐ View on GitHub",
      ctaReview: "⭐ Rate on Firefox Add-ons"
    },
    es: {
      title: "YT Media Downloader — Versión v1.3.6",
      subtitle: "Actualiza la extensión y el Companion Server a la versión 1.3.6 al mismo tiempo.",
      extTitle: "Descargas y exportaciones",
      srvTitle: "Companion Server",
      extItem1T: "Formatos seleccionados",
      extItem1D: "Los videos individuales y los de listas usan el formato MP4, WebM o MKV seleccionado.",
      extItem2T: "Pistas de audio",
      extItem2D: "Se prioriza la pista original. Puedes elegir otra aunque el video ya tenga audio.",
      extItem3T: "Capítulos, recortes y archivos adjuntos",
      extItem3D: "Cada capítulo o recorte seleccionado se exporta por separado. Los subtítulos (.srt) y las miniaturas se guardan junto al archivo.",
      extItem4T: "Cola e historial",
      extItem4D: "Cancela una descarga activa desde la pestaña Video o Audio. Se conservan los archivos completos y el historial muestra las descargas interrumpidas.",
      srvItem1T: "GIF y WebP",
      srvItem1D: "Si falla la conversión, la descarga muestra un error.",
      srvItem2T: "Actualizaciones y privacidad",
      srvItem2D: "Los avisos de actualización abren la página oficial de versiones de GitHub. El companion funciona sin leer las sesiones del navegador. Algunos videos que requieren iniciar sesión pueden quedar fuera.",
      ctaTitle: "💖 ¡Apoya el proyecto o déjanos una reseña!",
      ctaDesc: "Si esta herramienta te es de utilidad, una valoración en la tienda de Firefox Add-ons ayuda enormemente a ganar visibilidad, ¡o invítame un café!",
      ctaKofi: "☕ ¡Invítame un Ko-Fi!",
      ctaGithub: "⭐ Ver en GitHub",
      ctaReview: "⭐ Calificar en Firefox Add-ons"
    },
    pt: {
      title: "YT Media Downloader — Versão v1.3.6",
      subtitle: "Atualize a extensão e o Companion Server para a versão 1.3.6 ao mesmo tempo.",
      extTitle: "Downloads e exportações",
      srvTitle: "Companion Server",
      extItem1T: "Formatos selecionados",
      extItem1D: "Vídeos individuais e de playlists usam o formato MP4, WebM ou MKV selecionado.",
      extItem2T: "Faixas de áudio",
      extItem2D: "A faixa original tem prioridade. Você pode escolher outra mesmo que o vídeo já tenha áudio.",
      extItem3T: "Capítulos, cortes e arquivos adicionais",
      extItem3D: "Os capítulos e cortes selecionados são exportados separadamente. As legendas (.srt) e miniaturas são salvas junto à mídia.",
      extItem4T: "Fila e histórico",
      extItem4D: "Cancele um download em andamento pela aba Vídeo ou Áudio. Os arquivos concluídos são preservados e os downloads interrompidos aparecem no histórico.",
      srvItem1T: "GIF e WebP",
      srvItem1D: "Se a conversão falhar, o download exibe um erro.",
      srvItem2T: "Atualizações e privacidade",
      srvItem2D: "Os avisos abrem a página oficial de versões no GitHub. O Companion não lê sessões do navegador. Vídeos que exigem login podem ficar indisponíveis.",
      ctaTitle: "💖 Apoie o projeto ou deixe uma avaliação!",
      ctaDesc: "Se este aplicativo foi útil para você, uma avaliação no Mozilla Add-ons nos ajuda imensamente!",
      ctaKofi: "☕ Compre um Ko-Fi!",
      ctaGithub: "⭐ Ver no GitHub",
      ctaReview: "⭐ Avaliar no Firefox Add-ons"
    },
    fr: {
      title: "YT Media Downloader — Version v1.3.6",
      subtitle: "Mettez à jour l’extension et le Companion Server vers la version 1.3.6 ensemble.",
      extTitle: "Téléchargements et exports",
      srvTitle: "Companion Server",
      extItem1T: "Formats sélectionnés",
      extItem1D: "Les vidéos seules ou issues de playlists utilisent le format MP4, WebM ou MKV choisi.",
      extItem2T: "Pistes audio",
      extItem2D: "La piste originale est privilégiée. Vous pouvez en choisir une autre même si la vidéo contient déjà du son.",
      extItem3T: "Chapitres, extraits et fichiers associés",
      extItem3D: "Les chapitres et extraits sélectionnés sont exportés séparément. Les sous-titres (.srt) et miniatures sont enregistrés avec le média.",
      extItem4T: "File d’attente et historique",
      extItem4D: "Annulez un téléchargement en cours depuis l’onglet Vidéo ou Audio. Les fichiers terminés sont conservés et les téléchargements interrompus figurent dans l’historique.",
      srvItem1T: "GIF et WebP",
      srvItem1D: "Si la conversion échoue, le téléchargement affiche une erreur.",
      srvItem2T: "Mises à jour et confidentialité",
      srvItem2D: "Les notifications ouvrent la page officielle des versions sur GitHub. Le Companion ne lit pas les sessions du navigateur. Les vidéos nécessitant une connexion peuvent être indisponibles.",
      ctaTitle: "💖 Soutenez le projet ou laissez un avis !",
      ctaDesc: "Si vous appréciez cette extension, un avis sur Mozilla Add-ons nous aide grandement !",
      ctaKofi: "☕ Offrez-moi un Ko-Fi !",
      ctaGithub: "⭐ Voir sur GitHub",
      ctaReview: "⭐ Noter sur Firefox Add-ons"
    },
    de: {
      title: "YT Media Downloader — Version v1.3.6",
      subtitle: "Aktualisieren Sie die Erweiterung und den Companion Server gemeinsam auf Version 1.3.6.",
      extTitle: "Downloads und Exporte",
      srvTitle: "Companion Server",
      extItem1T: "Gewählte Formate",
      extItem1D: "Einzelne Videos und Playlist-Videos verwenden das ausgewählte Format MP4, WebM oder MKV.",
      extItem2T: "Tonspuren",
      extItem2D: "Die Originaltonspur wird bevorzugt. Sie können auch bei Videos mit Ton eine andere Spur auswählen.",
      extItem3T: "Kapitel, Ausschnitte und Zusatzdateien",
      extItem3D: "Ausgewählte Kapitel und Ausschnitte werden separat exportiert. Untertitel (.srt) und Vorschaubilder werden neben der Mediendatei gespeichert.",
      extItem4T: "Warteschlange und Verlauf",
      extItem4D: "Brechen Sie einen laufenden Download im Tab Video oder Audio ab. Fertige Dateien bleiben erhalten und unterbrochene Downloads stehen im Verlauf.",
      srvItem1T: "GIF und WebP",
      srvItem1D: "Schlägt die Konvertierung fehl, zeigt der Download einen Fehler an.",
      srvItem2T: "Updates und Datenschutz",
      srvItem2D: "Update-Hinweise öffnen die offizielle Versionsseite auf GitHub. Der Companion liest keine Browser-Sitzungen. Videos mit Anmeldepflicht sind möglicherweise nicht verfügbar.",
      ctaTitle: "💖 Unterstützen Sie das Projekt oder hinterlassen Sie eine Bewertung!",
      ctaDesc: "Wenn Ihnen diese App gefällt, freuen wir uns riesig über eine Bewertung auf Mozilla Add-ons!",
      ctaKofi: "☕ Spendieren Sie mir einen Ko-Fi!",
      ctaGithub: "⭐ Auf GitHub ansehen",
      ctaReview: "⭐ Auf Firefox Add-ons bewerten"
    },
    it: {
      title: "YT Media Downloader — Versione v1.3.6",
      subtitle: "Aggiorna insieme l’estensione del browser e il Companion Server alla versione 1.3.6.",
      extTitle: "Download ed esportazioni",
      srvTitle: "Companion Server",
      extItem1T: "Formati selezionati",
      extItem1D: "I singoli video e quelli delle playlist usano il formato MP4, WebM o MKV selezionato.",
      extItem2T: "Tracce audio",
      extItem2D: "La traccia originale ha la precedenza. Puoi sceglierne un’altra anche se il video contiene già audio.",
      extItem3T: "Capitoli, ritagli e file aggiuntivi",
      extItem3D: "I capitoli e i ritagli selezionati vengono esportati separatamente. I sottotitoli (.srt) e le miniature vengono salvati con il file multimediale.",
      extItem4T: "Coda e cronologia",
      extItem4D: "Annulla un download in corso dalla scheda Video o Audio. I file completati vengono conservati e i download interrotti compaiono nella cronologia.",
      srvItem1T: "GIF e WebP",
      srvItem1D: "Se la conversione fallisce, il download mostra un errore.",
      srvItem2T: "Aggiornamenti e privacy",
      srvItem2D: "Le notifiche aprono la pagina ufficiale delle versioni su GitHub. Il Companion non legge le sessioni del browser. I video che richiedono l’accesso potrebbero non essere disponibili.",
      ctaTitle: "💖 Supporta il progetto o lascia una recensione!",
      ctaDesc: "Se trovi utile questa applicazione, una recensione su Mozilla Add-ons è immensamente apprezzata!",
      ctaKofi: "☕ Offrimi un Ko-Fi!",
      ctaGithub: "⭐ Visualizza su GitHub",
      ctaReview: "⭐ Valuta su Firefox Add-ons"
    },
    ru: {
      title: "YT Media Downloader — Релиз v1.3.6",
      subtitle: "Обновите расширение и Companion Server до версии 1.3.6 одновременно.",
      extTitle: "Загрузки и экспорт",
      srvTitle: "Companion Server",
      extItem1T: "Форматы видео",
      extItem1D: "Отдельные видео и видео из плейлистов сохраняются в выбранном формате MP4, WebM или MKV.",
      extItem2T: "Аудиодорожки",
      extItem2D: "По умолчанию используется оригинальная дорожка. Можно выбрать другую дорожку, даже если в видео уже есть звук.",
      extItem3T: "Главы, фрагменты и дополнительные файлы",
      extItem3D: "Выбранные главы и фрагменты сохраняются отдельно. Субтитры (.srt) и миниатюры сохраняются рядом с медиафайлом.",
      extItem4T: "Очередь и история",
      extItem4D: "Отменить текущую загрузку можно на вкладке «Видео» или «Аудио». Готовые файлы сохраняются, а прерванные загрузки видны в истории.",
      srvItem1T: "GIF и WebP",
      srvItem1D: "При сбое преобразования загрузка показывает ошибку.",
      srvItem2T: "Обновления и конфиденциальность",
      srvItem2D: "Уведомления открывают официальную страницу релизов на GitHub. Companion не читает сеансы браузера. Видео, требующие входа, могут быть недоступны.",
      ctaTitle: "💖 Поддержите проект или оставьте отзыв!",
      ctaDesc: "Если расширение вам полезно, отзыв в магазине Firefox Add-ons очень поможет проекту!",
      ctaKofi: "☕ Купите мне Ko-Fi!",
      ctaGithub: "⭐ Посмотреть на GitHub",
      ctaReview: "⭐ Оценить в Firefox Add-ons"
    },
    ja: {
      title: "YT Media Downloader — リリース v1.3.6",
      subtitle: "拡張機能と Companion Server を一緒に v1.3.6 に更新してください。",
      extTitle: "ダウンロードと書き出し",
      srvTitle: "Companion Server",
      extItem1T: "動画形式",
      extItem1D: "個別の動画と再生リストの動画は、選択した MP4、WebM、MKV の形式で保存されます。",
      extItem2T: "音声トラック",
      extItem2D: "既定ではオリジナル音声を優先します。動画に音声があっても、別のトラックを選択できます。",
      extItem3T: "チャプター、切り抜き、付属ファイル",
      extItem3D: "選択したチャプターや切り抜きは個別に書き出されます。字幕（.srt）とサムネイルはメディアと同じ場所に保存されます。",
      extItem4T: "キューと履歴",
      extItem4D: "動画または音声タブから進行中のダウンロードをキャンセルできます。完了したファイルは残り、中断したダウンロードは履歴に表示されます。",
      srvItem1T: "GIF と WebP",
      srvItem1D: "変換に失敗するとエラーが表示されます。",
      srvItem2T: "更新とプライバシー",
      srvItem2D: "更新通知から GitHub の公式リリースページを開けます。Companion はブラウザーのセッションを読み取らないため、ログインが必要な動画を取得できない場合があります。",
      ctaTitle: "💖 プロジェクトを応援またはレビューをお願いします！",
      ctaDesc: "このアプリが役立ちましたら、Firefox Add-ons ストアでのレビューやKo-Fiでのご支援をぜひお願いいたします！",
      ctaKofi: "☕ Ko-Fi で支援する",
      ctaGithub: "⭐ GitHub で見る",
      ctaReview: "⭐ Firefox Add-ons で評価"
    },
    zh: {
      title: "YT Media Downloader — 版本 v1.3.6",
      subtitle: "请同时将浏览器扩展和 Companion Server 更新到 1.3.6。",
      extTitle: "下载与导出",
      srvTitle: "Companion Server",
      extItem1T: "所选视频格式",
      extItem1D: "单个视频和播放列表中的视频会使用所选的 MP4、WebM 或 MKV 格式。",
      extItem2T: "音轨",
      extItem2D: "默认优先使用原始音轨。即使视频已包含音频，也能选择其他音轨。",
      extItem3T: "章节、片段和附加文件",
      extItem3D: "选中的章节和片段会分别导出。字幕（.srt）和缩略图会与媒体一起保存。",
      extItem4T: "队列和历史记录",
      extItem4D: "可以在视频或音频标签页取消进行中的下载。已完成的文件会保留，中断的下载会显示在历史记录中。",
      srvItem1T: "GIF 和 WebP",
      srvItem1D: "转换失败时，下载会显示错误。",
      srvItem2T: "更新与隐私",
      srvItem2D: "更新通知会打开 GitHub 上的官方版本页面。Companion 不读取浏览器会话，需要登录的视频可能无法下载。",
      ctaTitle: "💖 支持项目或留下好评！",
      ctaDesc: "如果您觉得本工具好用，在 Mozilla 附加组件商店留下好评将极大帮助项目推广，或请作者喝杯咖啡！",
      ctaKofi: "☕ 请我喝杯 Ko-Fi！",
      ctaGithub: "⭐ 在 GitHub 上查看",
      ctaReview: "⭐ 在 Firefox Add-ons 上评价"
    }
  };

  const setLanguage = (lang) => {
    const t = translations[lang] || translations.en;
    document.title = t.title;
    document.documentElement.lang = lang;

    const setTxt = (id, val) => {
      const el = document.getElementById(id);
      if (el && val) el.textContent = val;
    };

    setTxt("cl-title", t.title);
    setTxt("cl-subtitle", t.subtitle);
    setTxt("cl-ext-title", t.extTitle);
    setTxt("cl-srv-title", t.srvTitle);
    setTxt("cl-ext-item1-t", t.extItem1T);
    setTxt("cl-ext-item1-d", t.extItem1D);
    setTxt("cl-ext-item2-t", t.extItem2T);
    setTxt("cl-ext-item2-d", t.extItem2D);
    setTxt("cl-ext-item3-t", t.extItem3T);
    setTxt("cl-ext-item3-d", t.extItem3D);
    setTxt("cl-ext-item4-t", t.extItem4T);
    setTxt("cl-ext-item4-d", t.extItem4D);
    setTxt("cl-srv-item1-t", t.srvItem1T);
    setTxt("cl-srv-item1-d", t.srvItem1D);
    setTxt("cl-srv-item2-t", t.srvItem2T);
    setTxt("cl-srv-item2-d", t.srvItem2D);

    setTxt("cl-cta-title", t.ctaTitle);
    setTxt("cl-cta-desc", t.ctaDesc);
    const kofi = document.querySelector("#cl-cta-kofi span");
    if (kofi) kofi.textContent = t.ctaKofi;
    const gh = document.querySelector("#cl-cta-github span");
    if (gh) gh.textContent = t.ctaGithub;
    const rev = document.querySelector("#cl-cta-review span");
    if (rev) rev.textContent = t.ctaReview;
  };

  if (storage) {
    storage.local.get(["defLang", "settings"], (data) => {
      const savedLang = data?.defLang || data?.settings?.defLang || (navigator.language || "en").slice(0, 2);
      const initialLang = translations[savedLang] ? savedLang : "en";
      if (langSelect) langSelect.value = initialLang;
      setLanguage(initialLang);
    });
  } else {
    setLanguage("en");
  }

  if (langSelect) {
    langSelect.addEventListener("change", (e) => {
      const selected = e.target.value;
      setLanguage(selected);
      if (storage) storage.local.set({ defLang: selected });
    });
  }
});
