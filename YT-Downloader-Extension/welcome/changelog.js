/*
 * Changelog Page Script - YT Media Downloader Extension v1.3.5
 * Multi-language support & language switcher
 */

document.addEventListener("DOMContentLoaded", () => {
  const storage = typeof browser !== "undefined" ? browser.storage : chrome.storage;
  const langSelect = document.getElementById("langSelect");

  const translations = {
    en: {
      title: "YT Media Downloader — Release v1.3.5",
      subtitle: "Fixed stalled quality loading in the extension and companion.",
      extTitle: "Compatibility, Speed & Audio Fixes (v1.3.5)",
      extItem1T: "Loading timeout and retry",
      extItem1D: "When quality loading fails, both tabs stop loading and offer Retry.",
      extItem2T: "Video navigation",
      extItem2D: "Late responses from a previous video are ignored.",
      srvTitle: "Companion Server & Engine (v1.3.5)",
      srvSubtitle: "Companion Server v1.3.5 Update Available!",
      srvItem1T: "One lookup per video",
      srvItem1D: "Video information and available formats share one extraction.",
      srvItem2T: "Shared timeout",
      srvItem2D: "Both endpoints report a timeout after 60 seconds.",
      srvItem3T: "Original audio in the track menu",
      srvItem3D: "The original and a dub in the same language remain selectable even when the dubbed track has a higher bitrate.",
      ctaTitle: "💖 Support the project or leave a review!",
      ctaDesc: "If you find this app helpful, a review on the Mozilla Add-ons store is immensely appreciated to gain visibility, or consider buying me a Ko-Fi!",
      ctaKofi: "☕ Buy me a Ko-Fi!",
      ctaGithub: "⭐ View on GitHub",
      ctaReview: "⭐ Rate on Firefox Add-ons"
    },
    es: {
      title: "YT Media Downloader — Versión v1.3.5",
      subtitle: "Se corrigió el bloqueo al cargar calidades en la extensión y el companion.",
      extTitle: "Compatibilidad, Velocidad y Audio (v1.3.5)",
      extItem1T: "Tiempo de espera y reintento",
      extItem1D: "Si falla la carga de calidades, Video y Audio muestran el error y permiten reintentar.",
      extItem2T: "Cambio de video",
      extItem2D: "Se descartan las respuestas tardías de un video anterior.",
      srvTitle: "Servidor Companion y Motor (v1.3.5)",
      srvSubtitle: "¡Companion Server v1.3.5 disponible para descarga!",
      srvItem1T: "Una consulta por video",
      srvItem1D: "Los datos del video y los formatos disponibles comparten una extracción.",
      srvItem2T: "Tiempo de espera compartido",
      srvItem2D: "Ambas rutas informan el error al superar los 60 segundos.",
      srvItem3T: "Pista original en el selector",
      srvItem3D: "El original y un doblaje del mismo idioma se pueden elegir aunque el doblaje tenga más bitrate.",
      ctaTitle: "💖 ¡Apoya el proyecto o déjanos una reseña!",
      ctaDesc: "Si esta herramienta te es de utilidad, una valoración en la tienda de Firefox Add-ons ayuda enormemente a ganar visibilidad, ¡o invítame un café!",
      ctaKofi: "☕ ¡Invítame un Ko-Fi!",
      ctaGithub: "⭐ Ver en GitHub",
      ctaReview: "⭐ Calificar en Firefox Add-ons"
    },
    pt: {
      title: "YT Media Downloader — Versão v1.3.5",
      subtitle: "Corrigido o travamento ao carregar qualidades na extensão e no servidor.",
      extTitle: "Compatibilidade, Velocidade e Áudio (v1.3.5)",
      extItem1T: "Tempo limite e nova tentativa",
      extItem1D: "Se o carregamento falhar, as duas abas exibem o erro e permitem tentar novamente.",
      extItem2T: "Troca de vídeo",
      extItem2D: "Respostas atrasadas de um vídeo anterior são ignoradas.",
      srvTitle: "Servidor Companion e Motor (v1.3.5)",
      srvSubtitle: "Companion Server v1.3.5 disponível!",
      srvItem1T: "Uma consulta por vídeo",
      srvItem1D: "Os dados do vídeo e os formatos compartilham uma extração.",
      srvItem2T: "Tempo limite compartilhado",
      srvItem2D: "As duas rotas informam o erro após 60 segundos.",
      srvItem3T: "Áudio original no seletor",
      srvItem3D: "O áudio original e a dublagem no mesmo idioma continuam disponíveis mesmo quando a faixa dublada tem uma taxa de bits maior.",
      ctaTitle: "💖 Apoie o projeto ou deixe uma avaliação!",
      ctaDesc: "Se este aplicativo foi útil para você, uma avaliação no Mozilla Add-ons nos ajuda imensamente!",
      ctaKofi: "☕ Compre um Ko-Fi!",
      ctaGithub: "⭐ Ver no GitHub",
      ctaReview: "⭐ Avaliar no Firefox Add-ons"
    },
    fr: {
      title: "YT Media Downloader — Version v1.3.5",
      subtitle: "Correction du blocage du chargement des qualités dans l’extension et le serveur.",
      extTitle: "Compatibilité, Vitesse & Audio (v1.3.5)",
      extItem1T: "Délai et nouvelle tentative",
      extItem1D: "En cas d’échec, les deux onglets affichent l’erreur et permettent de réessayer.",
      extItem2T: "Changement de vidéo",
      extItem2D: "Les réponses tardives d’une vidéo précédente sont ignorées.",
      srvTitle: "Serveur Companion & Moteur (v1.3.5)",
      srvSubtitle: "Companion Server v1.3.5 disponible !",
      srvItem1T: "Une recherche par vidéo",
      srvItem1D: "Les informations et les formats utilisent la même extraction.",
      srvItem2T: "Délai partagé",
      srvItem2D: "Les deux requêtes signalent un délai dépassé après 60 secondes.",
      srvItem3T: "Piste originale dans le sélecteur",
      srvItem3D: "La piste originale et le doublage dans la même langue restent disponibles même si le doublage a un débit plus élevé.",
      ctaTitle: "💖 Soutenez le projet ou laissez un avis !",
      ctaDesc: "Si vous appréciez cette extension, un avis sur Mozilla Add-ons nous aide grandement !",
      ctaKofi: "☕ Offrez-moi un Ko-Fi !",
      ctaGithub: "⭐ Voir sur GitHub",
      ctaReview: "⭐ Noter sur Firefox Add-ons"
    },
    de: {
      title: "YT Media Downloader — Version v1.3.5",
      subtitle: "Hängende Qualitätsabfragen in der Erweiterung und im Companion behoben.",
      extTitle: "Kompatibilität, Tempo & Audio (v1.3.5)",
      extItem1T: "Zeitlimit und erneuter Versuch",
      extItem1D: "Bei einem Fehler zeigen beide Tabs die Meldung und erlauben einen erneuten Versuch.",
      extItem2T: "Videowechsel",
      extItem2D: "Verspätete Antworten zu einem früheren Video werden ignoriert.",
      srvTitle: "Companion-Server & Engine (v1.3.5)",
      srvSubtitle: "Companion Server v1.3.5 verfügbar!",
      srvItem1T: "Eine Abfrage pro Video",
      srvItem1D: "Videodaten und Formate verwenden dieselbe Extraktion.",
      srvItem2T: "Gemeinsames Zeitlimit",
      srvItem2D: "Beide Anfragen melden nach 60 Sekunden eine Zeitüberschreitung.",
      srvItem3T: "Originalton in der Spurauswahl",
      srvItem3D: "Original und Synchronfassung in derselben Sprache bleiben auswählbar, auch wenn die Synchronfassung eine höhere Bitrate hat.",
      ctaTitle: "💖 Unterstützen Sie das Projekt oder hinterlassen Sie eine Bewertung!",
      ctaDesc: "Wenn Ihnen diese App gefällt, freuen wir uns riesig über eine Bewertung auf Mozilla Add-ons!",
      ctaKofi: "☕ Spendieren Sie mir einen Ko-Fi!",
      ctaGithub: "⭐ Auf GitHub ansehen",
      ctaReview: "⭐ Auf Firefox Add-ons bewerten"
    },
    it: {
      title: "YT Media Downloader — Versione v1.3.5",
      subtitle: "Risolto il blocco del caricamento delle qualità nell’estensione e nel server.",
      extTitle: "Compatibilità, Velocità e Audio (v1.3.5)",
      extItem1T: "Timeout e nuovo tentativo",
      extItem1D: "In caso di errore, entrambe le schede mostrano il messaggio e consentono di riprovare.",
      extItem2T: "Cambio di video",
      extItem2D: "Le risposte tardive di un video precedente vengono ignorate.",
      srvTitle: "Server Companion & Motore (v1.3.5)",
      srvSubtitle: "Companion Server v1.3.5 disponibile!",
      srvItem1T: "Una ricerca per video",
      srvItem1D: "Informazioni e formati condividono la stessa estrazione.",
      srvItem2T: "Timeout condiviso",
      srvItem2D: "Entrambe le richieste segnalano il timeout dopo 60 secondi.",
      srvItem3T: "Audio originale nel selettore",
      srvItem3D: "L’originale e il doppiaggio nella stessa lingua restano selezionabili anche se la traccia doppiata ha un bitrate maggiore.",
      ctaTitle: "💖 Supporta il progetto o lascia una recensione!",
      ctaDesc: "Se trovi utile questa applicazione, una recensione su Mozilla Add-ons è immensamente apprezzata!",
      ctaKofi: "☕ Offrimi un Ko-Fi!",
      ctaGithub: "⭐ Visualizza su GitHub",
      ctaReview: "⭐ Valuta su Firefox Add-ons"
    },
    ru: {
      title: "YT Media Downloader — Релиз v1.3.5",
      subtitle: "Исправлено зависание при загрузке вариантов качества в расширении и сервере.",
      extTitle: "Совместимость, Скорость и Аудио (v1.3.5)",
      extItem1T: "Ожидание и повторная попытка",
      extItem1D: "При ошибке обе вкладки показывают сообщение и предлагают повторить попытку.",
      extItem2T: "Переход к другому видео",
      extItem2D: "Запоздалые ответы для предыдущего видео игнорируются.",
      srvTitle: "Companion Server и Движок (v1.3.5)",
      srvSubtitle: "Доступен Companion Server v1.3.5!",
      srvItem1T: "Один запрос на видео",
      srvItem1D: "Метаданные и форматы используют один результат извлечения.",
      srvItem2T: "Общее время ожидания",
      srvItem2D: "Оба запроса сообщают об истечении времени через 60 секунд.",
      srvItem3T: "Оригинальная дорожка в списке",
      srvItem3D: "Оригинал и дубляж на одном языке остаются доступны, даже если у дубляжа выше битрейт.",
      ctaTitle: "💖 Поддержите проект или оставьте отзыв!",
      ctaDesc: "Если расширение вам полезно, отзыв в магазине Firefox Add-ons очень поможет проекту!",
      ctaKofi: "☕ Купите мне Ko-Fi!",
      ctaGithub: "⭐ Посмотреть на GitHub",
      ctaReview: "⭐ Оценить в Firefox Add-ons"
    },
    ja: {
      title: "YT Media Downloader — リリース v1.3.5",
      subtitle: "拡張機能と Companion の画質読み込みが止まる問題を修正しました。",
      extTitle: "互換性・速度・音声の修正 (v1.3.5)",
      extItem1T: "タイムアウトと再試行",
      extItem1D: "画質の読み込みに失敗した場合は、両方のタブにエラーと再試行ボタンが表示されます。",
      extItem2T: "動画の切り替え",
      extItem2D: "前の動画から遅れて届いた応答は無視されます。",
      srvTitle: "Companion サーバー＆エンジン (v1.3.5)",
      srvSubtitle: "Companion サーバー v1.3.5 が利用可能です！",
      srvItem1T: "動画ごとに一度だけ取得",
      srvItem1D: "動画情報と利用可能な形式を一度に取得します。",
      srvItem2T: "共通のタイムアウト",
      srvItem2D: "60 秒経過すると両方のリクエストにタイムアウトを返します。",
      srvItem3T: "音声トラック一覧のオリジナル音声",
      srvItem3D: "同じ言語の吹き替えのビットレートが高くても、オリジナルと吹き替えの両方を選択できます。",
      ctaTitle: "💖 プロジェクトを応援またはレビューをお願いします！",
      ctaDesc: "このアプリが役立ちましたら、Firefox Add-ons ストアでのレビューやKo-Fiでのご支援をぜひお願いいたします！",
      ctaKofi: "☕ Ko-Fi で支援する",
      ctaGithub: "⭐ GitHub で見る",
      ctaReview: "⭐ Firefox Add-ons で評価"
    },
    zh: {
      title: "YT Media Downloader — 版本 v1.3.5",
      subtitle: "修复了扩展和本地服务端卡在加载清晰度的问题。",
      extTitle: "兼容性、速度与音轨修复 (v1.3.5)",
      extItem1T: "超时与重试",
      extItem1D: "加载失败时，视频和音频标签页均会显示错误并提供重试。",
      extItem2T: "切换视频",
      extItem2D: "忽略上一个视频的延迟响应。",
      srvTitle: "Companion 服务端与引擎 (v1.3.5)",
      srvSubtitle: "Companion 本地服务端 v1.3.5 已就绪！",
      srvItem1T: "每个视频只查询一次",
      srvItem1D: "视频信息和可用格式共用一次提取。",
      srvItem2T: "共用超时",
      srvItem2D: "超过 60 秒后，两个请求都会报告超时。",
      srvItem3T: "音轨菜单保留原声",
      srvItem3D: "即使同一语言的配音比特率更高，原声和配音也都可以选择。",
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

    setTxt("cl-srv-title", t.srvTitle);
    setTxt("cl-srv-subtitle", t.srvSubtitle);
    setTxt("cl-srv-item1-t", t.srvItem1T);
    setTxt("cl-srv-item1-d", t.srvItem1D);
    setTxt("cl-srv-item2-t", t.srvItem2T);
    setTxt("cl-srv-item2-d", t.srvItem2D);
    setTxt("cl-srv-item3-t", t.srvItem3T);
    setTxt("cl-srv-item3-d", t.srvItem3D);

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
