import type { PortfolioWindowId } from '../scene/windowFocus';

export type LanguageCode = 'en' | 'es' | 'fr' | 'fa' | 'tr' | 'ja' | 'ru' | 'zh';

export interface LanguageMeta {
  code: LanguageCode;
  nativeName: string;
  englishName: string;
  countryLabel: string;
  dir: 'ltr' | 'rtl';
}

export const LANGUAGE_ORDER: readonly LanguageCode[] = [
  'en',
  'es',
  'fr',
  'fa',
  'tr',
  'ja',
  'ru',
  'zh',
] as const;

export const LANGUAGE_META: Record<LanguageCode, LanguageMeta> = {
  en: { code: 'en', nativeName: 'English', englishName: 'English', countryLabel: 'United Kingdom', dir: 'ltr' },
  es: { code: 'es', nativeName: 'Español', englishName: 'Spanish', countryLabel: 'Spain', dir: 'ltr' },
  fr: { code: 'fr', nativeName: 'Français', englishName: 'French', countryLabel: 'France', dir: 'ltr' },
  fa: { code: 'fa', nativeName: 'فارسی', englishName: 'Persian', countryLabel: 'Iran', dir: 'rtl' },
  tr: { code: 'tr', nativeName: 'Türkçe', englishName: 'Turkish', countryLabel: 'Turkey', dir: 'ltr' },
  ja: { code: 'ja', nativeName: '日本語', englishName: 'Japanese', countryLabel: 'Japan', dir: 'ltr' },
  ru: { code: 'ru', nativeName: 'Русский', englishName: 'Russian', countryLabel: 'Russia', dir: 'ltr' },
  zh: { code: 'zh', nativeName: '中文', englishName: 'Chinese', countryLabel: 'China', dir: 'ltr' },
};

export interface WindowCopy {
  navLabel: string;
  hoverDesc: string;
  focusSubtitle: string;
  clickToEnterHint?: string;
}

export interface UiTranslations {
  windows: Record<PortfolioWindowId, WindowCopy>;
  sanctuaryHoverDesc: string;
  cinemaMode: string;
  cinemaHoverDesc: string;
  exitCinemaMode: string;
  returnToHall: string;
  returnHoverDesc: string;
  clickWindowHint: string;
  bannerHint: string;
  introTipHeadline: string;
  introTipBody: string;
  mainWindowTitle: string;
  mainWindowDesc: string;
  mainWindowClickHint: string;
  gramophoneTitle: string;
  gramophonePlaying: string;
  gramophoneMuted: string;
  ascendToSanctuary: string;
  managePortfolio: string;
  corridorTitle: string;
  corridorHint: string;
  corridorTerminusNote: string;
  libraryTitle: string;
  libraryHint: string;
  mirrorTitle: string;
  mirrorHint: string;
  channels: {
    github: string;
    telegram: string;
    linkedin: string;
    email: string;
  };
  portfolio2d: {
    navCapabilities: string;
    navWorks: string;
    navProcess: string;
    navRequest: string;
    backTo3D: string;
    heroKicker: string;
    heroHeadline: string;
    heroLead: string;
    ctaStartProject: string;
    ctaViewWorks: string;
    capabilitiesTitle: string;
    capabilitiesSub: string;
    toolboxTitle: string;
    toolboxSubtitle: string;
    galleryTitle: string;
    gallerySubtitle: string;
    filterAll: string;
    processTitle: string;
    processSubtitle: string;
    testimonialsTitle: string;
    faqTitle: string;
    form: {
      heading: string;
      subtitle: string;
      stepDetails: string;
      stepProject: string;
      stepScope: string;
      stepPricing: string;
      namePlaceholder: string;
      contactPlaceholder: string;
      summaryPlaceholder: string;
      detailsPlaceholder: string;
      pricingConsent: string;
      submitLabel: string;
      successTitle: string;
      successBody: string;
      sendAnother: string;
      copyEmail: string;
      copiedEmail: string;
    };
  };
}

const DEFAULT_PORTFOLIO_2D_EN: UiTranslations['portfolio2d'] = {
  navCapabilities: 'Capabilities',
  navWorks: 'Selected Works',
  navProcess: 'Process',
  navRequest: 'Start a Project',
  backTo3D: '3D Sanctuary',
  heroKicker: 'Multidisciplinary Creative, 3D & Development Studio',
  heroHeadline: 'We craft iconic brand identities, interactive worlds, and cinema.',
  heroLead:
    'From luxury visual systems and full-stack web engineering to Blender, Unreal, Unity, and high-retention video editing — built for ambitious founders and studios.',
  ctaStartProject: 'Start a Project',
  ctaViewWorks: 'Explore Selected Works',
  capabilitiesTitle: 'Core Capabilities',
  capabilitiesSub: 'Click any discipline to filter featured works below.',
  toolboxTitle: "Everyday's Toolbox",
  toolboxSubtitle: 'Mastered for every project.',
  galleryTitle: 'Selected Works',
  gallerySubtitle: 'Curated identity, interactive development, 3D, and video direction case studies.',
  filterAll: 'All Works',
  processTitle: 'How We Work',
  processSubtitle: 'Clear milestones, fast iteration, and complete source-file ownership.',
  testimonialsTitle: 'What Clients Say',
  faqTitle: 'Frequently Asked Questions',
  form: {
    heading: 'Tell us what you have in mind.',
    subtitle:
      'Share your project scope, budget, and timeline — receive a tailored proposal and response within 24 hours.',
    stepDetails: '01. YOUR DETAILS',
    stepProject: '02. THE PROJECT',
    stepScope: '03. BUDGET & TIMELINE',
    stepPricing: '04. PRICING & DIRECT DISPATCH',
    namePlaceholder: 'Name*',
    contactPlaceholder: 'you@company.com or @telegram*',
    summaryPlaceholder: 'What are you looking for?*',
    detailsPlaceholder: 'Talk to us about your project, goals, and references*',
    pricingConsent: 'Send me the studio services & pricing guide along with my tailored quote.',
    submitLabel: 'Send Project Request',
    successTitle: 'Project Brief Received',
    successBody:
      'Thank you for reaching out. Your request has been logged and our studio lead will reply with a tailored plan and estimate within 24 hours.',
    sendAnother: 'Submit Another Request',
    copyEmail: 'Copy Studio Email',
    copiedEmail: 'Email Copied',
  },
};

const PORTFOLIO_2D_FA: UiTranslations['portfolio2d'] = {
  navCapabilities: 'تخصص‌ها',
  navWorks: 'نمونه‌کارها',
  navProcess: 'فرآیند کار',
  navRequest: 'ثبت سفارش',
  backTo3D: 'تالار سه‌بعدی',
  heroKicker: 'استودیو خلاق طراحی، برنامه‌نویسی سه‌بعدی و تدوین سینمایی',
  heroHeadline: 'طراحی هویت بصری ماندگار، وب‌سایت‌های تعاملی و تدوین سینمایی.',
  heroLead:
    'از برندینگ و گرافیک حرفه‌ای تا برنامه‌نویسی وب و بازی‌سازی (Blender، Unreal، Unity، Roblox) و تدوین ویدیو — آماده اجرای پروژه‌های خاص و جاه‌طلبانه.',
  ctaStartProject: 'ثبت سفارش پروژه',
  ctaViewWorks: 'مشاهده نمونه‌کارها',
  capabilitiesTitle: 'خدمات و تخصص‌های اصلی',
  capabilitiesSub: 'برای فیلتر کردن نمونه‌کارها، روی هر بخش کلیک کنید.',
  toolboxTitle: 'جعبه ابزار روزمره',
  toolboxSubtitle: 'تسلط کامل بر نرم‌افزارهای حرفه‌ای تولید.',
  galleryTitle: 'گالری نمونه‌کارهای منتخب',
  gallerySubtitle: 'مجموعه‌ای از پروژه‌های گرافیک، توسعه وب و نرم‌افزار، سه‌بعدی و تدوین ویدیو.',
  filterAll: 'همه آثار',
  processTitle: 'مراحل انجام پروژه',
  processSubtitle: 'شفافیت کامل در زمان‌بندی، بازبینی‌های منظم و تحویل فایل‌های اصلی.',
  testimonialsTitle: 'نظر کارفرمایان',
  faqTitle: 'سوالات متداول',
  form: {
    heading: 'پروژه خود را با ما در میان بگذارید.',
    subtitle:
      'جزئیات پروژه، بودجه تقریبی و زمان مدنظر را وارد کنید تا کمتر از ۲۴ ساعت پیشنهاد دقیق برایتان ارسال شود.',
    stepDetails: '۰۱. مشخصات شما',
    stepProject: '۰۲. جزئیات پروژه',
    stepScope: '۰۳. بودجه و زمان‌بندی',
    stepPricing: '۰۴. راهنمای تعرفه و ارسال',
    namePlaceholder: 'نام و نام خانوادگی*',
    contactPlaceholder: 'ایمیل یا آیدی تلگرام (@username)*',
    summaryPlaceholder: 'به دنبال چه خدمتی هستید؟*',
    detailsPlaceholder: 'درباره پروژه، اهداف و نمونه‌های مدنظرتان بنویسید*',
    pricingConsent: 'راهنمای خدمات و حدود تعرفه‌ها را هم همراه با پاسخ برایم ارسال کنید.',
    submitLabel: 'ارسال درخواست پروژه',
    successTitle: 'درخواست پروژه با موفقیت ثبت شد',
    successBody:
      'سپاس از پیام شما. اطلاعات پروژه ثبت شد و ظرف کمتر از ۲۴ ساعت با پیشنهاد زمان‌بندی و برآورد دقیق با شما تماس می‌گیریم.',
    sendAnother: 'ثبت درخواست جدید',
    copyEmail: 'کپی ایمیل استودیو',
    copiedEmail: 'ایمیل کپی شد',
  },
};

export const TRANSLATIONS: Record<LanguageCode, UiTranslations> = {
  en: {
    windows: {
      design: {
        navLabel: 'Graphic Design',
        hoverDesc: 'Visual identity, sacred geometry, typography & bespoke illustration.',
        focusSubtitle: 'Brand systems, composition & bespoke visual craft',
        clickToEnterHint: 'Click the window to open the Graphic Design Portfolio Gallery',
      },
      engineering: {
        navLabel: 'Developing',
        hoverDesc: 'Interactive web development, 3D WebGL, Unity, Unreal & Roblox systems.',
        focusSubtitle: 'Full-stack code, real-time 3D & interactive engineering',
        clickToEnterHint: 'Click the window to open the Developing Portfolio Gallery',
      },
      video: {
        navLabel: 'Video Editing',
        hoverDesc: 'Cinematic rhythm, color grading, motion design & visual storytelling.',
        focusSubtitle: 'Montage, atmospheric pacing & luminous post-production',
        clickToEnterHint: 'Click the window to open Video & Motion Showcases',
      },
      contact: {
        navLabel: 'Connections',
        hoverDesc: 'Direct project inquiry form, GitHub, Telegram, LinkedIn & email.',
        focusSubtitle: 'Direct creative channels & project request form',
        clickToEnterHint: 'Click the window to open the Direct Project Request Form',
      },
    },
    sanctuaryHoverDesc: 'Return to the full cathedral nave overview.',
    cinemaMode: 'Cinema Mode',
    cinemaHoverDesc: 'Hide the header for pure unobstructed 3D immersion.',
    exitCinemaMode: 'Exit Cinema Mode',
    returnToHall: 'Return to Hall',
    returnHoverDesc: 'Zoom smoothly back out to the full cathedral sanctuary.',
    clickWindowHint: 'Click window to focus',
    bannerHint: 'Click banner to switch language',
    introTipHeadline: 'Fully Interactive 3D Sanctuary',
    introTipBody: 'Click the central Gothic window for the full 2D portfolio · Click side windows, flag banner, or antique gramophone',
    mainWindowTitle: 'Full Studio Portfolio',
    mainWindowDesc: 'Explore all selected works, Everyday’s Toolbox, client metrics, and direct project inquiry form.',
    mainWindowClickHint: 'Click central window to descend',
    gramophoneTitle: 'Antique Gramophone',
    gramophonePlaying: 'Ambient nocturne playing · Click to mute',
    gramophoneMuted: 'Sound muted · Click to play ambient music',
    ascendToSanctuary: 'Ascend to Sanctuary',
    managePortfolio: 'Manage Works',
    corridorTitle: 'Underground Gallery Corridor',
    corridorHint: 'Scroll or walk forward · Click any gilded frame to inspect',
    corridorTerminusNote: 'Black mist seals the end of the gallery corridor',
    libraryTitle: 'Subterranean Codex Library',
    libraryHint: 'Click left or right parchment page to turn · Inspect media below',
    mirrorTitle: 'Magic Mirror Bedchamber',
    mirrorHint: 'Play reels directly inside the enchanted mirror or switch works below',
    channels: { github: 'GitHub', telegram: 'Telegram', linkedin: 'LinkedIn', email: 'Email' },
    portfolio2d: DEFAULT_PORTFOLIO_2D_EN,
  },
  es: {
    windows: {
      design: {
        navLabel: 'Diseño Gráfico',
        hoverDesc: 'Identidad visual, geometría sagrada, tipografía e ilustración a medida.',
        focusSubtitle: 'Sistemas visuales, composición y arte gráfico de precisión',
        clickToEnterHint: 'Haz clic en el vitral para bajar a la Galería Subterránea',
      },
      engineering: {
        navLabel: 'Desarrollo',
        hoverDesc: 'Desarrollo web interactivo, sistemas 3D WebGL y arquitectura limpia.',
        focusSubtitle: 'Código creativo, gráficos en tiempo real y desarrollo web',
        clickToEnterHint: 'Haz clic en el vitral para bajar a la Biblioteca Subterránea',
      },
      video: {
        navLabel: 'Edición de Video',
        hoverDesc: 'Ritmo cinematográfico, etalonaje, motion design y narrativa visual.',
        focusSubtitle: 'Montaje, corrección de color y dirección de movimiento',
        clickToEnterHint: 'Haz clic en el vitral para bajar a la Cámara del Espejo Mágico',
      },
      contact: {
        navLabel: 'Conexiones',
        hoverDesc: 'Canales directos en GitHub, Telegram, LinkedIn y correo del estudio.',
        focusSubtitle: 'Canales directos y enlaces de colaboración',
      },
    },
    sanctuaryHoverDesc: 'Volver a la vista general de la nave gótica.',
    cinemaMode: 'Modo Cine',
    cinemaHoverDesc: 'Oculta el encabezado para inmersión 3D completa.',
    exitCinemaMode: 'Salir del Modo Cine',
    returnToHall: 'Volver al Salón',
    returnHoverDesc: 'Alejar suavemente hacia la vista completa del santuario.',
    clickWindowHint: 'Haz clic en el vitral para enfocar',
    bannerHint: 'Haz clic en el estandarte para cambiar de idioma',
    introTipHeadline: 'Santuario 3D Totalmente Interactivo',
    introTipBody: 'Haz clic en el vitral central para ver el portafolio completo · Clic en bandera, vitrales o gramófono',
    mainWindowTitle: 'Portafolio Completo 2D',
    mainWindowDesc: 'Explora todos los proyectos, herramientas, métricas de clientes y formulario directo.',
    mainWindowClickHint: 'Clic en el vitral central para bajar',
    gramophoneTitle: 'Gramófono Antiguo',
    gramophonePlaying: 'Música ambiental sonando · Clic para silenciar',
    gramophoneMuted: 'Silenciado · Clic para reproducir música',
    ascendToSanctuary: 'Subir al Santuario',
    managePortfolio: 'Gestionar Obras',
    corridorTitle: 'Pasillo de la Galería',
    corridorHint: 'Desplázate para caminar · Haz clic en un marco dorado',
    corridorTerminusNote: 'Una niebla negra sella el final de la galería',
    libraryTitle: 'Biblioteca del Códice',
    libraryHint: 'Haz clic en cada página para pasar la hoja',
    mirrorTitle: 'Alcoba del Espejo Mágico',
    mirrorHint: 'Reproduce tus videos dentro del espejo encantado',
    channels: { github: 'GitHub', telegram: 'Telegram', linkedin: 'LinkedIn', email: 'Correo' },
    portfolio2d: DEFAULT_PORTFOLIO_2D_EN,
  },
  fr: {
    windows: {
      design: {
        navLabel: 'Design Graphique',
        hoverDesc: 'Identité visuelle, géométrie sacrée, typographie et illustration.',
        focusSubtitle: 'Direction artistique, composition et systèmes visuels',
        clickToEnterHint: 'Cliquez sur le vitrail pour descendre dans la Galerie',
      },
      engineering: {
        navLabel: 'Développement',
        hoverDesc: 'Développement web interactif, 3D WebGL et architecture logicielle.',
        focusSubtitle: 'Développement créatif, shaders temps réel et code précis',
        clickToEnterHint: 'Cliquez sur le vitrail pour descendre dans la Bibliothèque',
      },
      video: {
        navLabel: 'Montage Vidéo',
        hoverDesc: 'Rythme cinématographique, étalonnage, motion design et narration.',
        focusSubtitle: 'Montage narratif, lumière et post-production visuelle',
        clickToEnterHint: 'Cliquez sur le vitrail pour entrer dans la Chambre du Miroir',
      },
      contact: {
        navLabel: 'Connexions',
        hoverDesc: 'Accès direct vers GitHub, Telegram, LinkedIn et messagerie.',
        focusSubtitle: 'Réseaux directs et canaux de collaboration',
      },
    },
    sanctuaryHoverDesc: 'Revenir à la vue panoramique du sanctuaire.',
    cinemaMode: 'Mode Cinéma',
    cinemaHoverDesc: 'Masquer la barre supérieure pour une immersion totale.',
    exitCinemaMode: 'Quitter le Mode Cinéma',
    returnToHall: 'Retour au Hall',
    returnHoverDesc: 'Dézoomer doucement vers le sanctuaire complet.',
    clickWindowHint: 'Cliquez sur le vitrail pour zoomer',
    bannerHint: 'Cliquez la bannière pour changer de langue',
    introTipHeadline: 'Sanctuaire 3D Entièrement Interactif',
    introTipBody: 'Cliquez sur le vitrail central pour le portfolio complet · Cliquez sur la bannière ou le gramophone',
    mainWindowTitle: 'Portfolio Complet 2D',
    mainWindowDesc: 'Découvrez les projets sélectionnés, la boîte à outils et le formulaire de demande directe.',
    mainWindowClickHint: 'Cliquez pour descendre',
    gramophoneTitle: 'Gramophone Ancien',
    gramophonePlaying: 'Musique douce en cours · Cliquez pour couper',
    gramophoneMuted: 'Son coupé · Cliquez pour lancer la musique',
    ascendToSanctuary: 'Remonter au Sanctuaire',
    managePortfolio: 'Gérer le Portfolio',
    corridorTitle: 'Couloir de la Galerie',
    corridorHint: 'Faites défiler pour avancer · Cliquez sur un cadre doré',
    corridorTerminusNote: 'Une brume noire referme le fond de la galerie',
    libraryTitle: 'Bibliothèque Souterraine',
    libraryHint: 'Cliquez sur une page pour tourner le parchemin',
    mirrorTitle: 'Chambre du Miroir Magique',
    mirrorHint: 'Lisez vos montages vidéo directement dans le miroir',
    channels: { github: 'GitHub', telegram: 'Telegram', linkedin: 'LinkedIn', email: 'E-mail' },
    portfolio2d: DEFAULT_PORTFOLIO_2D_EN,
  },
  fa: {
    windows: {
      design: {
        navLabel: 'طراحی گرافیک',
        hoverDesc: 'هویت بصری، هندسه مقدس، تایپوگرافی و تصویرسازی هنری.',
        focusSubtitle: 'سیستم‌های بصری، ترکیب‌بندی و هنر گرافیک',
        clickToEnterHint: 'برای مشاهده گالری نمونه‌کارهای گرافیک روی پنجره کلیک کنید',
      },
      engineering: {
        navLabel: 'توسعه و برنامه‌نویسی',
        hoverDesc: 'توسعه وب تعاملی، گرافیک سه‌بعدی و بازی‌سازی حرفه‌ای.',
        focusSubtitle: 'کدنویسی خلاقانه، شیدرهای زنده و توسعه وب',
        clickToEnterHint: 'برای مشاهده نمونه‌کارهای برنامه‌نویسی روی پنجره کلیک کنید',
      },
      video: {
        navLabel: 'تدوین ویدیو',
        hoverDesc: 'ریتم سینمایی، اصلاح رنگ، موشن گرافیک و روایت تصویری.',
        focusSubtitle: 'تدوین حرفه‌ای، نورپردازی و پس‌تولید سینمایی',
        clickToEnterHint: 'برای مشاهده نمونه‌کارهای ویدیویی روی پنجره کلیک کنید',
      },
      contact: {
        navLabel: 'راه‌های ارتباطی',
        hoverDesc: 'فرم مستقیم ثبت سفارش پروژه، گیت‌هاب، تلگرام، لینکدین و ایمیل.',
        focusSubtitle: 'فرم سفارش مستقیم و کانال‌های ارتباطی',
        clickToEnterHint: 'برای ورود مستقیم به فرم سفارش پروژه روی پنجره کلیک کنید',
      },
    },
    sanctuaryHoverDesc: 'بازگشت به نمای کامل تالار گوتیک.',
    cinemaMode: 'نمای سینمایی',
    cinemaHoverDesc: 'مخفی کردن هدر برای تماشای تمام‌صفحه فضای سه‌بعدی.',
    exitCinemaMode: 'خروج از نمای سینمایی',
    returnToHall: 'بازگشت به تالار',
    returnHoverDesc: 'خروج از حالت زوم و بازگشت به نمای اصلی تالار.',
    clickWindowHint: 'برای زوم روی پنجره کلیک کنید',
    bannerHint: 'برای تغییر زبان روی پرچم کلیک کنید',
    introTipHeadline: 'فضای سه‌بعدی کاملاً تعاملی',
    introTipBody: 'برای مشاهده پورتفولیوی کامل روی پنجره اصلی وسط کلیک کنید · روی پرچم (تغییر زبان)، پنجره‌ها یا گرامافون کلیک کنید',
    mainWindowTitle: 'پورتفولیوی کامل و ثبت سفارش',
    mainWindowDesc: 'مشاهده کامل گالری آثار، جعبه ابزار تخصصی، آمار رضایت مشتریان و فرم ثبت سفارش مستقیم.',
    mainWindowClickHint: 'برای ورود روی پنجره اصلی کلیک کنید',
    gramophoneTitle: 'گرامافون قدیمی',
    gramophonePlaying: 'موسیقی آرامش‌بخش در حال پخش · برای بی‌صدا کردن کلیک کنید',
    gramophoneMuted: 'موسیقی بی‌صداست · برای پخش کلیک کنید',
    ascendToSanctuary: 'بازگشت به طبقه بالا',
    managePortfolio: 'مدیریت نمونه‌کارها',
    corridorTitle: 'راهروی زیرزمینی گالری',
    corridorHint: 'اسکرول کنید تا در راهرو حرکت کنید · روی هر قاب کلیک کنید',
    corridorTerminusNote: 'مه مشکی انتهای راهروی گالری را در بر گرفته است',
    libraryTitle: 'کتابخانه زیرزمینی پورتفولیو',
    libraryHint: 'برای ورق زدن کتاب روی صفحه چپ یا راست کلیک کنید',
    mirrorTitle: 'اتاق آینه جادویی',
    mirrorHint: 'نمونه‌کارهای ویدیویی را درون آینه جادویی تماشا و پخش کنید',
    channels: { github: 'گیت‌هاب', telegram: 'تلگرام', linkedin: 'لینکدین', email: 'ایمیل' },
    portfolio2d: PORTFOLIO_2D_FA,
  },
  tr: {
    windows: {
      design: {
        navLabel: 'Grafik Tasarım',
        hoverDesc: 'Görsel kimlik, kutsal geometri, tipografi ve özgün illüstrasyon.',
        focusSubtitle: 'Marka sistemleri, kompozisyon ve görsel sanat',
        clickToEnterHint: 'Yeraltı Galerisine inmek için vitraya tıklayın',
      },
      engineering: {
        navLabel: 'Geliştirme',
        hoverDesc: 'Etkileşimli web geliştirme, 3B WebGL sistemleri ve yazılım.',
        focusSubtitle: 'Yaratıcı kodlama, gerçek zamanlı grafik ve yazılım',
        clickToEnterHint: 'Yeraltı Kütüphanesine inmek için vitraya tıklayın',
      },
      video: {
        navLabel: 'Video Kurgu',
        hoverDesc: 'Sinematik ritim, renk düzenleme, hareket tasarımı ve görsel anlatı.',
        focusSubtitle: 'Kurgu, atmosferik tempo ve post-prodüksiyon',
        clickToEnterHint: 'Sihirli Ayna Odasına inmek için vitraya tıklayın',
      },
      contact: {
        navLabel: 'Bağlantılar',
        hoverDesc: 'GitHub, Telegram, LinkedIn ve doğrudan stüdyo iletişim kanalları.',
        focusSubtitle: 'Doğrudan iletişim ve iş birliği bağlantıları',
      },
    },
    sanctuaryHoverDesc: 'Tüm katedral salonu görünümüne dönün.',
    cinemaMode: 'Sinema Modu',
    cinemaHoverDesc: 'Saf 3B deneyim için üst çubuğu gizleyin.',
    exitCinemaMode: 'Sinema Modundan Çık',
    returnToHall: 'Salona Dön',
    returnHoverDesc: 'Tam mabet görünümüne yumuşakça uzaklaşın.',
    clickWindowHint: 'Yakınlaşmak için vitraya tıklayın',
    bannerHint: 'Dili değiştirmek için sancağa tıklayın',
    introTipHeadline: 'Tamamen Etkileşimli 3B Mabet',
    introTipBody: 'Tam 2B portföy için orta vitraya tıklayın · Dil için sancağa veya antika gramofona tıklayın',
    mainWindowTitle: 'Tam 2B Portföy',
    mainWindowDesc: 'Seçkin eserler, araç kutusu, müşteri istatistikleri ve doğrudan proje talep formu.',
    mainWindowClickHint: 'Aşağı inmek için orta vitraya tıklayın',
    gramophoneTitle: 'Antika Gramofon',
    gramophonePlaying: 'Ortam müziği çalıyor · Sessize almak için tıklayın',
    gramophoneMuted: 'Sessizde · Müziği başlatmak için tıklayın',
    ascendToSanctuary: 'Mabede Çık',
    managePortfolio: 'Eserleri Yönet',
    corridorTitle: 'Yeraltı Galeri Koridoru',
    corridorHint: 'Yürümek için kaydırın · İncelemek için çerçeveye tıklayın',
    corridorTerminusNote: 'Siyah sis galeri koridorunun sonunu örtüyor',
    libraryTitle: 'Yeraltı Kütüphanesi',
    libraryHint: 'Sayfa çevirmek için sol veya sağ sayfaya tıklayın',
    mirrorTitle: 'Sihirli Ayna Odası',
    mirrorHint: 'Videoları doğrudan sihirli aynanın içinde oynatın',
    channels: { github: 'GitHub', telegram: 'Telegram', linkedin: 'LinkedIn', email: 'E-posta' },
    portfolio2d: DEFAULT_PORTFOLIO_2D_EN,
  },
  ja: {
    windows: {
      design: {
        navLabel: 'グラフィック',
        hoverDesc: 'ビジュアルアイデンティティ、幾何学構成、タイポグラフィと表現。',
        focusSubtitle: 'ブランド設計、構成美、そして視覚表現の探求',
        clickToEnterHint: 'ステンドグラスをクリックして地下ギャラリーへ降りる',
      },
      engineering: {
        navLabel: '開発',
        hoverDesc: 'インタラクティブWeb開発、3D WebGL表現と堅牢な実装。',
        focusSubtitle: '創造的コーディング、リアルタイム描画とWeb開発',
        clickToEnterHint: 'ステンドグラスをクリックして地下書庫へ降りる',
      },
      video: {
        navLabel: '映像編集',
        hoverDesc: '映画的なリズム、カラーグレーディング、モーションと映像演出。',
        focusSubtitle: 'モンタージュ、色彩設計、緻密なポストプロダクション',
        clickToEnterHint: 'ステンドグラスをクリックして魔法の鏡の部屋へ降りる',
      },
      contact: {
        navLabel: 'コネクション',
        hoverDesc: 'GitHub、Telegram、LinkedIn、メールなど直接の連絡窓口。',
        focusSubtitle: '各種リンクとコラボレーション窓口',
      },
    },
    sanctuaryHoverDesc: '大聖堂の全体ビューに戻ります。',
    cinemaMode: 'シネマ表示',
    cinemaHoverDesc: 'ヘッダーを隠して3D空間に没入します。',
    exitCinemaMode: 'シネマ表示を終了',
    returnToHall: '聖堂へ戻る',
    returnHoverDesc: 'ズームを解除して聖堂の全景へ戻ります。',
    clickWindowHint: 'ステンドグラスをクリックして注目',
    bannerHint: '旗をクリックして言語を切り替え',
    introTipHeadline: 'フルインタラクティブ3D聖堂',
    introTipBody: '中央の大ステンドグラスをクリックで2Dポートフォリオへ · 吊り旗で言語切替・蓄音機で音楽操作',
    mainWindowTitle: 'フル2Dポートフォリオ',
    mainWindowDesc: '全作品ギャラリー、ツールボックス、実績データ、直接プロジェクト依頼フォームを見る。',
    mainWindowClickHint: '中央の窓をクリックして下へ降りる',
    gramophoneTitle: 'アンティーク蓄音機',
    gramophonePlaying: 'アンビエント音楽を再生中 · クリックでミュート',
    gramophoneMuted: 'ミュート中 · クリックで音楽を再生',
    ascendToSanctuary: '大聖堂へ戻る',
    managePortfolio: '作品を管理',
    corridorTitle: '地下ギャラリー回廊',
    corridorHint: 'スクロールで移動・額縁をクリックして詳細を見る',
    corridorTerminusNote: '漆黒の霧が回廊の終端を包んでいます',
    libraryTitle: '地下書庫の魔導書',
    libraryHint: 'ページをクリックして紙をめくる',
    mirrorTitle: '魔法の鏡の寝室',
    mirrorHint: '鏡の中で映像ポートフォリオを再生できます',
    channels: { github: 'GitHub', telegram: 'Telegram', linkedin: 'LinkedIn', email: 'メール' },
    portfolio2d: DEFAULT_PORTFOLIO_2D_EN,
  },
  ru: {
    windows: {
      design: {
        navLabel: 'Графдизайн',
        hoverDesc: 'Айдентика, сакральная геометрия, типографика и авторская графика.',
        focusSubtitle: 'Визуальные системы, композиция и художественный стиль',
        clickToEnterHint: 'Нажмите на витраж, чтобы спуститься в подземную галерею',
      },
      engineering: {
        navLabel: 'Разработка',
        hoverDesc: 'Интерактивная веб-разработка, 3D WebGL и архитектура систем.',
        focusSubtitle: 'Креативное программирование, шейдеры и веб-разработка',
        clickToEnterHint: 'Нажмите на витраж, чтобы спуститься в библиотеку',
      },
      video: {
        navLabel: 'Видеомонтаж',
        hoverDesc: 'Кинематографичный ритм, цветокоррекция, моушн и режиссура кадра.',
        focusSubtitle: 'Монтаж, атмосфера и визуальный постпродакшн',
        clickToEnterHint: 'Нажмите на витраж, чтобы спуститься к волшебному зеркалу',
      },
      contact: {
        navLabel: 'Контакты',
        hoverDesc: 'Прямые ссылки на GitHub, Telegram, LinkedIn и электронную почту.',
        focusSubtitle: 'Прямые каналы связи и сотрудничества',
      },
    },
    sanctuaryHoverDesc: 'Вернуться к общему виду готического зала.',
    cinemaMode: 'Кинорежим',
    cinemaHoverDesc: 'Скрыть верхнюю панель для полного погружения в 3D.',
    exitCinemaMode: 'Выйти из кинорежима',
    returnToHall: 'Вернуться в зал',
    returnHoverDesc: 'Плавно отдалить камеру к общему виду святилища.',
    clickWindowHint: 'Нажмите на витраж для приближения',
    bannerHint: 'Нажмите на знамя, чтобы сменить язык',
    introTipHeadline: 'Полностью интерактивный 3D-зал',
    introTipBody: 'Нажмите на центральный витраж для полного 2D-портфолио · Кликайте по знамени и граммофону',
    mainWindowTitle: 'Полное 2D-портфолио',
    mainWindowDesc: 'Галерея работ, набор инструментов, отзывы клиентов и прямая форма заказа проекта.',
    mainWindowClickHint: 'Нажмите на центральный витраж',
    gramophoneTitle: 'Старинный граммофон',
    gramophonePlaying: 'Играет спокойная музыка · Нажмите для выключения звука',
    gramophoneMuted: 'Звук выключен · Нажмите для воспроизведения',
    ascendToSanctuary: 'Подняться в зал',
    managePortfolio: 'Управление работами',
    corridorTitle: 'Подземная галерея',
    corridorHint: 'Прокрутите для шага вперёд · Нажмите на любую раму',
    corridorTerminusNote: 'Чёрный туман скрывает дальний край галереи',
    libraryTitle: 'Подземная библиотека',
    libraryHint: 'Нажмите на страницу, чтобы перелистнуть книгу',
    mirrorTitle: 'Комната волшебного зеркала',
    mirrorHint: 'Смотрите и запускайте видеоролики прямо в зеркале',
    channels: { github: 'GitHub', telegram: 'Telegram', linkedin: 'LinkedIn', email: 'Почта' },
    portfolio2d: DEFAULT_PORTFOLIO_2D_EN,
  },
  zh: {
    windows: {
      design: {
        navLabel: '平面设计',
        hoverDesc: '视觉识别、黄金几何构图、字体排印与艺术插画创作。',
        focusSubtitle: '视觉体系、比例构图与古典美学表达',
        clickToEnterHint: '点击彩窗，进入地下中世纪画廊走廊',
      },
      engineering: {
        navLabel: '程序开发',
        hoverDesc: '交互式前端开发、3D WebGL 实时渲染与严谨软件开发。',
        focusSubtitle: '全栈开发、实时着色器与创意编程实现',
        clickToEnterHint: '点击彩窗，进入地下图书馆翻阅作品典籍',
      },
      video: {
        navLabel: '视频剪辑',
        hoverDesc: '电影级剪辑节奏、调色美学、动态视觉与镜头叙事。',
        focusSubtitle: '光影剪辑、视听韵律与后期制作',
        clickToEnterHint: '点击彩窗，进入魔镜寝室观赏视频作品',
      },
      contact: {
        navLabel: '联系方式',
        hoverDesc: '直达 GitHub、Telegram、LinkedIn 与电子邮箱联络渠道。',
        focusSubtitle: '个人主页链接与项目合作通道',
      },
    },
    sanctuaryHoverDesc: '返回哥特圣殿全景视角。',
    cinemaMode: '影院模式',
    cinemaHoverDesc: '隐藏顶部导航栏，沉浸欣赏纯净三维空间。',
    exitCinemaMode: '退出影院模式',
    returnToHall: '返回圣殿',
    returnHoverDesc: '平滑退出聚焦视角，返回圣殿全景。',
    clickWindowHint: '点击彩窗即可正面聚焦',
    bannerHint: '点击旗帜切换语言',
    introTipHeadline: '全交互式 3D 圣殿空间',
    introTipBody: '点击中央主彩窗进入完整 2D 作品集 · 点击悬挂旗帜切换语言 · 点击复古留声机开关音乐',
    mainWindowTitle: '完整 2D 作品集与合作表单',
    mainWindowDesc: '浏览精选画廊、常用工具箱、客户口碑数据以及直接项目合作申请。',
    mainWindowClickHint: '点击中央彩窗向下进入',
    gramophoneTitle: '复古留声机',
    gramophonePlaying: '舒缓氛围音乐播放中 · 点击静音',
    gramophoneMuted: '已静音 · 点击开启音乐',
    ascendToSanctuary: '返回大殿',
    managePortfolio: '管理作品集',
    corridorTitle: '地下中世纪画廊',
    corridorHint: '滚动鼠标向前漫步 · 点击金色画框查看详情',
    corridorTerminusNote: '幽暗黑雾笼罩着画廊的尽头',
    libraryTitle: '地下典籍图书馆',
    libraryHint: '点击左右羊皮纸页面即可真实翻页',
    mirrorTitle: '魔镜寝室影厅',
    mirrorHint: '在魔法镜框中直接播放与切换剪辑作品',
    channels: { github: 'GitHub', telegram: 'Telegram', linkedin: 'LinkedIn', email: '邮箱' },
    portfolio2d: DEFAULT_PORTFOLIO_2D_EN,
  },
};

export function getNextLanguage(current: LanguageCode): LanguageCode {
  const idx = LANGUAGE_ORDER.indexOf(current);
  return LANGUAGE_ORDER[(idx + 1) % LANGUAGE_ORDER.length];
}
