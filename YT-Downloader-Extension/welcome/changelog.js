/*
 * Changelog Page Script - YT Media Downloader Extension v1.3.4
 * Multi-language support & language switcher
 */

document.addEventListener("DOMContentLoaded", () => {
  const storage = typeof browser !== "undefined" ? browser.storage : chrome.storage;
  const langSelect = document.getElementById("langSelect");

  const translations = {
    en: {
      title: "YT Media Downloader — Release v1.3.4",
      subtitle: "What's new in v1.3.4: Original audio track fix, Edge/Chromium local server fix, faster quality loading & modern folder picker.",
      extTitle: "Compatibility, Speed & Audio Fixes (v1.3.4)",
      extItem1T: "Original & Multi-Language Audio Fix:",
      extItem1D: "Respects your selected multi-language audio track in both Video and Audio downloads and stops overriding tracks with the first dubbed stream.",
      extItem2T: "Edge & Chromium Local Server Proxy:",
      extItem2D: "Routes companion requests through the extension background service worker to prevent false 'Local server not ready' errors caused by Private Network Access blocks.",
      extItem3T: "Faster Quality & Playlist Loading:",
      extItem3D: "Fires /info and /formats concurrently and loads playlist metadata in the background without blocking quality buttons.",
      extItem4T: "Accurate Error Diagnostics:",
      extItem4D: "Displays actual extraction error messages from the companion server instead of misreporting it as offline when /info fails.",
      srvTitle: "Companion Server & Engine (v1.3.4)",
      srvSubtitle: "Companion Server v1.3.4 Update Available!",
      srvItem1T: "YouTube JS / EJS Engine (yt-dlp 2026.11.23):",
      srvItem1D: "Resolves player JS challenge failures with automatic ejs:github remote fallback and cookieless multi-client recovery.",
      srvItem2T: "Original Audio Preferred by Default:",
      srvItem2D: "Prioritizes original audio tracks over AI auto-dubbed tracks across video and audio downloads, with sorted track lists.",
      srvItem3T: "In-Process Engine & Shared RAM Cache:",
      srvItem3D: "Runs yt_dlp in-process with shared caching and deduplication between /info and /formats for up to 5x faster quality loading.",
      srvItem4T: "Modern Folder Picker & PNA Headers:",
      srvItem4D: "Uses TopMost Windows Explorer IFileOpenDialog with clean cancellation and sends Access-Control-Allow-Private-Network: true.",
      ctaTitle: "💖 Support the project or leave a review!",
      ctaDesc: "If you find this app helpful, a review on the Mozilla Add-ons store is immensely appreciated to gain visibility, or consider buying me a Ko-Fi!",
      ctaKofi: "☕ Buy me a Ko-Fi!",
      ctaGithub: "⭐ View on GitHub",
      ctaReview: "⭐ Rate on Firefox Add-ons"
    },
    es: {
      title: "YT Media Downloader — Versión v1.3.4",
      subtitle: "Novedades de v1.3.4: Audio original por defecto, fix de conexión local en Edge/Chromium, carga rápida de calidades y selector moderno de carpetas.",
      extTitle: "Compatibilidad, Velocidad y Audio (v1.3.4)",
      extItem1T: "Audio Original y Selector Multi-idioma:",
      extItem1D: "Respeta la pista de audio elegida tanto en descargas de Video como de Audio y elimina la sobrescritura que seleccionaba pistas dobladas.",
      extItem2T: "Proxy para Edge y Chromium (Local Server):",
      extItem2D: "Enruta las peticiones al companion mediante el service worker en segundo plano para evitar bloqueos de Private Network Access en Edge/Chrome.",
      extItem3T: "Carga Más Rápida de Calidades y Listas:",
      extItem3D: "Ejecuta /info y /formats en paralelo y carga la información de playlists en segundo plano sin bloquear los botones de calidad.",
      extItem4T: "Diagnóstico Real de Errores:",
      extItem4D: "Muestra el mensaje real devuelto por el servidor si falla /info en lugar de marcar el servidor local como desconectado.",
      srvTitle: "Servidor Companion y Motor (v1.3.4)",
      srvSubtitle: "¡Companion Server v1.3.4 disponible para descarga!",
      srvItem1T: "Motor YouTube JS / EJS (yt-dlp 2026.11.23):",
      srvItem1D: "Soluciona errores de player JS con fallback automático a ejs:github y reintentos multi-cliente sin cookies.",
      srvItem2T: "Audio Original Prioritario por Defecto:",
      srvItem2D: "Prioriza siempre la pista de audio original frente a doblajes automáticos de IA en video y audio, con listas ordenadas por idioma.",
      srvItem3T: "Motor en Memoria y Caché Compartida:",
      srvItem3D: "Ejecuta yt_dlp integrado en proceso con caché compartida entre /info y /formats, acelerando hasta 5x la carga de calidades.",
      srvItem4T: "Selector Moderno de Carpetas y Cabeceras PNA:",
      srvItem4D: "Usa el Explorador completo (IFileOpenDialog) en primer plano (TopMost) con cancelación limpia y envía Access-Control-Allow-Private-Network: true.",
      ctaTitle: "💖 ¡Apoya el proyecto o déjanos una reseña!",
      ctaDesc: "Si esta herramienta te es de utilidad, una valoración en la tienda de Firefox Add-ons ayuda enormemente a ganar visibilidad, ¡o invítame un café!",
      ctaKofi: "☕ ¡Invítame un Ko-Fi!",
      ctaGithub: "⭐ Ver en GitHub",
      ctaReview: "⭐ Calificar en Firefox Add-ons"
    },
    pt: {
      title: "YT Media Downloader — Versão v1.3.4",
      subtitle: "Novidades da v1.3.4: Áudio original por padrão, correção do servidor local no Edge/Chromium, carregamento rápido e seletor moderno de pastas.",
      extTitle: "Compatibilidade, Velocidade e Áudio (v1.3.4)",
      extItem1T: "Correção de Áudio Original e Multi-idioma:",
      extItem1D: "Respeita a faixa de áudio escolhida em downloads de Vídeo e Áudio e remove a substituição que selecionava faixas dubladas.",
      extItem2T: "Proxy para Edge e Chromium:",
      extItem2D: "Encaminha requisições ao companion pelo service worker em segundo plano, evitando bloqueios de Private Network Access.",
      extItem3T: "Carregamento Mais Rápido de Qualidades:",
      extItem3D: "Dispara /info e /formats em paralelo e carrega dados da playlist em segundo plano sem travar os botões de qualidade.",
      extItem4T: "Diagnóstico Preciso de Erros:",
      extItem4D: "Exibe a mensagem real do servidor quando /info falha em vez de mostrar erro de servidor offline.",
      srvTitle: "Servidor Companion e Motor (v1.3.4)",
      srvSubtitle: "Companion Server v1.3.4 disponível!",
      srvItem1T: "Motor YouTube JS / EJS (yt-dlp 2026.11.23):",
      srvItem1D: "Corrige falhas de desafio JS com fallback automático para ejs:github e recuperação multi-cliente.",
      srvItem2T: "Áudio Original Priorizado por Padrão:",
      srvItem2D: "Prioriza faixas de áudio originais sobre dublagens automáticas por IA em vídeo e áudio, com lista ordenada.",
      srvItem3T: "Motor em Memória e Cache Compartilhado:",
      srvItem3D: "Executa yt_dlp integrado com cache em RAM entre /info e /formats para carregar qualidades até 5x mais rápido.",
      srvItem4T: "Seletor Moderno de Pastas e Cabeçalhos PNA:",
      srvItem4D: "Usa IFileOpenDialog moderno do Windows em primeiro plano (TopMost) e envia Access-Control-Allow-Private-Network: true.",
      ctaTitle: "💖 Apoie o projeto ou deixe uma avaliação!",
      ctaDesc: "Se este aplicativo foi útil para você, uma avaliação no Mozilla Add-ons nos ajuda imensamente!",
      ctaKofi: "☕ Compre um Ko-Fi!",
      ctaGithub: "⭐ Ver no GitHub",
      ctaReview: "⭐ Avaliar no Firefox Add-ons"
    },
    fr: {
      title: "YT Media Downloader — Version v1.3.4",
      subtitle: "Nouveautés v1.3.4 : Piste audio originale par défaut, correctif Edge/Chromium, chargement rapide des qualités et sélecteur moderne.",
      extTitle: "Compatibilité, Vitesse & Audio (v1.3.4)",
      extItem1T: "Audio Original & Sélecteur Multi-langues :",
      extItem1D: "Respecte la piste audio sélectionnée en Vidéo et en Audio et évite de sélectionner automatiquement les pistes doublées par IA.",
      extItem2T: "Proxy Serveur Local pour Edge/Chromium :",
      extItem2D: "Passe les requêtes par le service worker en arrière-plan afin de contourner les blocages Private Network Access sur Edge et Chrome.",
      extItem3T: "Chargement Accéléré des Qualités :",
      extItem3D: "Lance /info et /formats en parallèle et charge les playlists en arrière-plan sans bloquer l'interface.",
      extItem4T: "Diagnostic d'Erreur Précis :",
      extItem4D: "Affiche l'erreur réelle renvoyée par le serveur companion au lieu d'indiquer à tort qu'il est hors ligne.",
      srvTitle: "Serveur Companion & Moteur (v1.3.4)",
      srvSubtitle: "Companion Server v1.3.4 disponible !",
      srvItem1T: "Moteur YouTube JS / EJS (yt-dlp 2026.11.23) :",
      srvItem1D: "Résout les erreurs de player JS avec repli automatique sur ejs:github et clients sans cookies.",
      srvItem2T: "Audio Original Prioritaire par Défaut :",
      srvItem2D: "Privilégie les pistes originales face aux doublages IA pour les téléchargements vidéo et audio.",
      srvItem3T: "Moteur Intégré & Cache RAM Partagé :",
      srvItem3D: "Exécute yt_dlp en mémoire avec cache partagé entre /info et /formats pour charger jusqu'à 5x plus vite.",
      srvItem4T: "Sélecteur Moderne & En-têtes PNA :",
      srvItem4D: "Utilise IFileOpenDialog TopMost sous Windows avec annulation propre et ajoute Access-Control-Allow-Private-Network: true.",
      ctaTitle: "💖 Soutenez le projet ou laissez un avis !",
      ctaDesc: "Si vous appréciez cette extension, un avis sur Mozilla Add-ons nous aide grandement !",
      ctaKofi: "☕ Offrez-moi un Ko-Fi !",
      ctaGithub: "⭐ Voir sur GitHub",
      ctaReview: "⭐ Noter sur Firefox Add-ons"
    },
    de: {
      title: "YT Media Downloader — Version v1.3.4",
      subtitle: "Neu in v1.3.4: Original-Audiospur standardmäßig, Edge/Chromium-Fix, schnelleres Laden der Qualitäten & moderner Ordnerdialog.",
      extTitle: "Kompatibilität, Tempo & Audio (v1.3.4)",
      extItem1T: "Original- & Mehrsprachige Audiospuren:",
      extItem1D: "Respektiert die gewählte Audiospur bei Video- und Audio-Downloads und verhindert das automatische Überschreiben mit KI-Synchronisation.",
      extItem2T: "Edge & Chromium Background-Proxy:",
      extItem2D: "Leitet Anfragen über den Extension Service Worker weiter, um Private-Network-Access-Blockaden in Edge/Chrome zu umgehen.",
      extItem3T: "Schnelleres Laden von Qualitäten & Playlists:",
      extItem3D: "Sendet /info und /formats parallel und lädt Playlist-Daten im Hintergrund ohne die Qualitätsauswahl zu blockieren.",
      extItem4T: "Genaue Fehlerdiagnose:",
      extItem4D: "Zeigt echte Extraktionsfehler des Companion-Servers an statt fälschlich 'Server nicht bereit' zu melden.",
      srvTitle: "Companion-Server & Engine (v1.3.4)",
      srvSubtitle: "Companion Server v1.3.4 verfügbar!",
      srvItem1T: "YouTube JS / EJS Engine (yt-dlp 2026.11.23):",
      srvItem1D: "Behebt JS-Challenge-Fehler mit automatischem ejs:github-Fallback und Multi-Client-Wiederherstellung.",
      srvItem2T: "Original-Audiospur Standardmäßig Bevorzugt:",
      srvItem2D: "Bevorzugt originale Audiospuren vor automatisch synchronisierten KI-Spuren und sortiert die Spurliste klar.",
      srvItem3T: "In-Process-Engine & Gemeinsamer RAM-Cache:",
      srvItem3D: "Führt yt_dlp direkt im Prozess mit RAM-Cache zwischen /info und /formats aus — bis zu 5x schneller.",
      srvItem4T: "Moderner Ordnerwähler & PNA-Header:",
      srvItem4D: "Nutzt TopMost-Explorer IFileOpenDialog unter Windows und sendet Access-Control-Allow-Private-Network: true.",
      ctaTitle: "💖 Unterstützen Sie das Projekt oder hinterlassen Sie eine Bewertung!",
      ctaDesc: "Wenn Ihnen diese App gefällt, freuen wir uns riesig über eine Bewertung auf Mozilla Add-ons!",
      ctaKofi: "☕ Spendieren Sie mir einen Ko-Fi!",
      ctaGithub: "⭐ Auf GitHub ansehen",
      ctaReview: "⭐ Auf Firefox Add-ons bewerten"
    },
    it: {
      title: "YT Media Downloader — Versione v1.3.4",
      subtitle: "Novità v1.3.4: Traccia audio originale predefinita, fix Edge/Chromium, caricamento rapido delle qualità e selettore moderno.",
      extTitle: "Compatibilità, Velocità e Audio (v1.3.4)",
      extItem1T: "Fix Audio Originale e Multi-lingua:",
      extItem1D: "Rispetta la traccia audio selezionata nei download Video e Audio evitando la sovrascrittura con tracce doppiate automaticamente.",
      extItem2T: "Proxy Locale per Edge e Chromium:",
      extItem2D: "Instrada le richieste tramite il service worker dell'estensione evitando i blocchi Private Network Access.",
      extItem3T: "Caricamento Rapido di Qualità e Playlist:",
      extItem3D: "Esegue /info e /formats in parallelo e carica le playlist in background senza bloccare i pulsanti qualità.",
      extItem4T: "Diagnostica Errori Accurata:",
      extItem4D: "Mostra l'errore reale restituito dal server companion anziché segnalarlo come offline quando /info fallisce.",
      srvTitle: "Server Companion & Motore (v1.3.4)",
      srvSubtitle: "Companion Server v1.3.4 disponibile!",
      srvItem1T: "Motore YouTube JS / EJS (yt-dlp 2026.11.23):",
      srvItem1D: "Risolve i blocchi del player JS con fallback automatico ejs:github e ripristino multi-client senza cookie.",
      srvItem2T: "Audio Originale Preferito di Default:",
      srvItem2D: "Dà priorità alle tracce audio originali rispetto al doppiaggio automatico IA su video e audio.",
      srvItem3T: "Motore In-Process & Cache RAM Condivisa:",
      srvItem3D: "Esegue yt_dlp in memoria con cache condivisa tra /info e /formats per un caricamento fino a 5x più veloce.",
      srvItem4T: "Selettore Moderno & Header PNA:",
      srvItem4D: "Usa IFileOpenDialog TopMost su Windows con annullamento pulito e invia Access-Control-Allow-Private-Network: true.",
      ctaTitle: "💖 Supporta il progetto o lascia una recensione!",
      ctaDesc: "Se trovi utile questa applicazione, una recensione su Mozilla Add-ons è immensamente apprezzata!",
      ctaKofi: "☕ Offrimi un Ko-Fi!",
      ctaGithub: "⭐ Visualizza su GitHub",
      ctaReview: "⭐ Valuta su Firefox Add-ons"
    },
    ru: {
      title: "YT Media Downloader — Релиз v1.3.4",
      subtitle: "Новое в v1.3.4: Оригинальная аудиодорожка по умолчанию, фикс Edge/Chromium, быстрая загрузка форматов и современный выбор папок.",
      extTitle: "Совместимость, Скорость и Аудио (v1.3.4)",
      extItem1T: "Исправление Оригинальной Аудиодорожки:",
      extItem1D: "Учитывает выбранную дорожку как для видео, так и для аудио и больше не подменяет её автодубляжом.",
      extItem2T: "Прокси для Edge и Chromium:",
      extItem2D: "Проксирует запросы к серверу через service worker расширения, обходя блокировки Private Network Access.",
      extItem3T: "Ускоренная Загрузка Качества и Плейлистов:",
      extItem3D: "Отправляет /info и /formats параллельно и грузит плейлисты в фоне без блокировки интерфейса.",
      extItem4T: "Точная Диагностика Ошибок:",
      extItem4D: "Показывает реальное сообщение об ошибке от сервера вместо ложного 'Сервер недоступен'.",
      srvTitle: "Companion Server и Движок (v1.3.4)",
      srvSubtitle: "Доступен Companion Server v1.3.4!",
      srvItem1T: "Движок YouTube JS / EJS (yt-dlp 2026.11.23):",
      srvItem1D: "Решает ошибки JS-плеера с автопереключением на ejs:github и мультиклиентный режим без cookies.",
      srvItem2T: "Приоритет Оригинального Звука:",
      srvItem2D: "Выбирает оригинальную звуковую дорожку вместо ИИ-дубляжа по умолчанию и сортирует список дорожек.",
      srvItem3T: "Встроенный yt_dlp и Общий Кэш в RAM:",
      srvItem3D: "Выполняет извлечение в процессе с общим кэшем для /info и /formats — до 5 раз быстрее.",
      srvItem4T: "Современный Выбор Папок и PNA-Заголовки:",
      srvItem4D: "Использует окно Проводника IFileOpenDialog поверх всех окон (TopMost) и добавляет Access-Control-Allow-Private-Network: true.",
      ctaTitle: "💖 Поддержите проект или оставьте отзыв!",
      ctaDesc: "Если расширение вам полезно, отзыв в магазине Firefox Add-ons очень поможет проекту!",
      ctaKofi: "☕ Купите мне Ko-Fi!",
      ctaGithub: "⭐ Посмотреть на GitHub",
      ctaReview: "⭐ Оценить в Firefox Add-ons"
    },
    ja: {
      title: "YT Media Downloader — リリース v1.3.4",
      subtitle: "v1.3.4の新機能: オリジナル音声優先、Edge/Chromium接続修正、画質読み込み高速化、最新フォルダ選択。",
      extTitle: "互換性・速度・音声の修正 (v1.3.4)",
      extItem1T: "オリジナル音声＆多言語トラック修正:",
      extItem1D: "動画・音声両方のダウンロードで選択した音声トラックを反映し、AI吹き替えへの誤選択を解消。",
      extItem2T: "Edge / Chromium バックグラウンドプロキシ:",
      extItem2D: "拡張機能のService Worker経由でローカル通信を行い、Private Network Accessブロックによる接続エラーを防止。",
      extItem3T: "画質・プレイリスト読み込み高速化:",
      extItem3D: "/info と /formats を並列取得し、プレイリスト情報もバックグラウンドで非同期取得。",
      extItem4T: "正確なエラー表示:",
      extItem4D: "/info 失敗時に「サーバー未準備」と誤表示せず、実際の抽出エラーを表示。",
      srvTitle: "Companion サーバー＆エンジン (v1.3.4)",
      srvSubtitle: "Companion サーバー v1.3.4 が利用可能です！",
      srvItem1T: "YouTube JS / EJS エンジン (yt-dlp 2026.11.23):",
      srvItem1D: "ejs:github リモートフォールバックとマルチクライアント自動復旧でJSチャレンジエラーを解決。",
      srvItem2T: "オリジナル音声トラックをデフォルト優先:",
      srvItem2D: "AI自動吹き替えよりオリジナル音声を優先選択し、トラック一覧も言語別に整理。",
      srvItem3T: "インプロセス実行＆共有RAMキャッシュ:",
      srvItem3D: "yt_dlp をプロセス内実行し /info と /formats でキャッシュ共有、最大5倍高速化。",
      srvItem4T: "最新エクスプローラー選択＆PNAヘッダー:",
      srvItem4D: "TopMost対応の IFileOpenDialog で最前面表示とキャンセル処理を正常化し、Access-Control-Allow-Private-Network: true を付与。",
      ctaTitle: "💖 プロジェクトを応援またはレビューをお願いします！",
      ctaDesc: "このアプリが役立ちましたら、Firefox Add-ons ストアでのレビューやKo-Fiでのご支援をぜひお願いいたします！",
      ctaKofi: "☕ Ko-Fi で支援する",
      ctaGithub: "⭐ GitHub で見る",
      ctaReview: "⭐ Firefox Add-ons で評価"
    },
    zh: {
      title: "YT Media Downloader — 版本 v1.3.4",
      subtitle: "v1.3.4 更新：默认优先原声音轨、修复 Edge/Chromium 本地连接、大幅提速画质加载与现代文件夹选择器。",
      extTitle: "兼容性、速度与音轨修复 (v1.3.4)",
      extItem1T: "原声音轨与多语言选择修复：",
      extItem1D: "视频与音频下载均正确尊重所选音轨，不再错误覆盖为 AI 自动配音音轨。",
      extItem2T: "Edge / Chromium 后台代理通信：",
      extItem2D: "通过扩展 Service Worker 转发本地服务请求，彻底解决 Private Network Access 拦截导致的“本地服务器未就绪”问题。",
      extItem3T: "画质与播放列表并行加速：",
      extItem3D: "并行请求 /info 与 /formats，并在后台异步加载播放列表信息，不再阻塞画质按钮渲染。",
      extItem4T: "精准错误提示：",
      extItem4D: "当 /info 提取出错时直接显示真实错误原因，不再误报本地服务离线。",
      srvTitle: "Companion 服务端与引擎 (v1.3.4)",
      srvSubtitle: "Companion 本地服务端 v1.3.4 已就绪！",
      srvItem1T: "YouTube JS / EJS 引擎 (yt-dlp 2026.11.23)：",
      srvItem1D: "修复播放器 JS 挑战失败问题，支持 ejs:github 远程组件回退与无 Cookie 多客户端恢复。",
      srvItem2T: "默认优先原声音轨：",
      srvItem2D: "在视频和音频下载中均优先选择原声轨而非 AI 配音轨，并按原声与码率清晰排序音轨列表。",
      srvItem3T: "进程内引擎与共享内存缓存：",
      srvItem3D: "内置进程内 yt_dlp 提取并在 /info 与 /formats 间共享缓存，画质加载提速最高达 5 倍。",
      srvItem4T: "现代文件夹选择器与 PNA 响应头：",
      srvItem4D: "采用置顶 (TopMost) 的现代 IFileOpenDialog 资源管理器对话框并支持取消状态，同时返回 Access-Control-Allow-Private-Network: true。",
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

    const setTxt = (id, val) => {
      const el = document.getElementById(id);
      if (el && val) el.textContent = val;
    };

    setTxt("cl-title", t.title);
    setTxt("cl-subtitle", t.subtitle);
    setTxt("cl-ext-title", t.extTitle);
    setTxt("cl-ext-item1-t", t.extItem1T);
    setTxt("cl-ext-item1-d", t.extItem1D);
    setTxt("cl-ext-item2-t", t.extItem2T);
    setTxt("cl-ext-item2-d", t.extItem2D);
    setTxt("cl-ext-item3-t", t.extItem3T);
    setTxt("cl-ext-item3-d", t.extItem3D);
    setTxt("cl-ext-item4-t", t.extItem4T);
    setTxt("cl-ext-item4-d", t.extItem4D);

    setTxt("cl-srv-title", t.srvTitle);
    setTxt("cl-srv-subtitle", t.srvSubtitle);
    setTxt("cl-srv-item1-t", t.srvItem1T);
    setTxt("cl-srv-item1-d", t.srvItem1D);
    setTxt("cl-srv-item2-t", t.srvItem2T);
    setTxt("cl-srv-item2-d", t.srvItem2D);
    setTxt("cl-srv-item3-t", t.srvItem3T);
    setTxt("cl-srv-item3-d", t.srvItem3D);
    setTxt("cl-srv-item4-t", t.srvItem4T);
    setTxt("cl-srv-item4-d", t.srvItem4D);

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
    storage.local.get(["defLang"], (data) => {
      const savedLang = data && data.defLang ? data.defLang : (navigator.language || "en").slice(0, 2);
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
