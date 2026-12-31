export type Locale = 'kk' | 'tr' | 'en';

export type SceneId =
  | 'prestart'
  | 'fireworks'
  | 'egg'
  | 'memories'
  | 'video'
  | 'finale';

export interface LocalizedText {
  kk: string;
  tr: string;
  en: string;
}

export interface MemoryItem {
  id: string;
  index: number;
  monthKey: string;
  image: string;
  month: LocalizedText;
  caption: LocalizedText;
  poeticNote: LocalizedText;
  dateLabel: string;
}

export interface AudioTrackConfig {
  src: string;
  volume: number;
  loop: boolean;
  fadeInMs: number;
  fadeOutMs: number;
}

export interface SceneDurations {
  fireworksSec: number;
  eggSec: number;
  memoriesSec: number;
  /** Default fallback duration if video metadata has not loaded yet or fails. */
  videoFallbackSec: number;
  /** Seconds spent in the character introduction before the letter unfolds automatically. */
  characterIntroSec: number;
}

export interface ExperienceConfig {
  /** Shared absolute UTC start timestamp used identically by all participants. */
  START_AT_UTC: string;
  /** Clock calibration settings. */
  sync: {
    samples: number;
    sampleDelayMs: number;
    recalibrateIntervalMs: number;
    endpoint: string;
    videoSoftDriftThresholdSec: number;
    videoHardSeekThresholdSec: number;
    videoMaxRateAdjustment: number;
  };
  /** Fixed global scene durations in seconds. */
  durations: SceneDurations;
  /** Time before the end of the memory phase to begin auto-revealing untouched cards. */
  memoryAutoRevealLeadSec: number;
  /** Media asset paths (all local under /public/media/). */
  media: {
    video: string;
    characterMain: string;
    characterAccent: string;
    audio: Record<'fireworks' | 'egg' | 'memories' | 'videoTheme' | 'character' | 'letter', AudioTrackConfig>;
  };
  /** Music mixer defaults. */
  music: {
    masterVolume: number;
    duckDuringVideoVolume: number;
  };
  /** Default UI locale. */
  defaultLocale: Locale;
  /** Twelve monthly memory cards in chronological order. */
  memories: MemoryItem[];
  /** Authentic Kazakh love letter and optional translations. */
  finalLetter: {
    salutation: LocalizedText;
    paragraphs: LocalizedText[];
    closing: LocalizedText;
    signature: LocalizedText;
    dateStamp: string;
  };
  /** General UI strings in Kazakh, Turkish, and English. */
  ui: {
    experienceTitle: LocalizedText;
    experienceSubtitle: LocalizedText;
    enterExperience: LocalizedText;
    soundOnHint: LocalizedText;
    countdownLabel: LocalizedText;
    waitingNote: LocalizedText;
    lateJoinNotice: LocalizedText;
    audioEnable: LocalizedText;
    audioMute: LocalizedText;
    audioUnmute: LocalizedText;
    syncLabel: LocalizedText;
    calibratedLabel: LocalizedText;
    calibratingLabel: LocalizedText;
    fallbackClockLabel: LocalizedText;
    eggPrompt: LocalizedText;
    eggTapsLeft: (remaining: number) => LocalizedText;
    eggCracked: LocalizedText;
    eggAutoNote: LocalizedText;
    memoriesHeading: LocalizedText;
    memoriesSubheading: LocalizedText;
    memoriesProgress: (opened: number, total: number) => LocalizedText;
    memoriesRevealing: LocalizedText;
    closeCard: LocalizedText;
    videoTitle: LocalizedText;
    videoLoading: LocalizedText;
    videoErrorTitle: LocalizedText;
    videoErrorBody: LocalizedText;
    videoRetry: LocalizedText;
    videoContinueFallback: LocalizedText;
    videoPlayPrompt: LocalizedText;
    characterTitle: LocalizedText;
    characterWhisper: LocalizedText;
    openLetter: LocalizedText;
    viewCharacter: LocalizedText;
    letterHeading: LocalizedText;
    sceneNames: Record<SceneId, LocalizedText>;
    syncDrawer: {
      title: LocalizedText;
      startTime: LocalizedText;
      elapsed: LocalizedText;
      offset: LocalizedText;
      rtt: LocalizedText;
      source: LocalizedText;
      samples: LocalizedText;
      recalibrate: LocalizedText;
      localOnlyNote: LocalizedText;
    };
  };
}

export const experienceConfig: ExperienceConfig = {
  /**
   * Shared absolute UTC start timestamp.
   * Update this value to the exact moment you want both devices to begin
   * the experience together, then rebuild and redeploy.
   */
  START_AT_UTC: '2026-12-31T20:59:30.000Z',

  sync: {
    samples: 7,
    sampleDelayMs: 190,
    recalibrateIntervalMs: 60_000,
    endpoint: window.location.pathname || '/',
    videoSoftDriftThresholdSec: 0.28,
    videoHardSeekThresholdSec: 1.5,
    videoMaxRateAdjustment: 0.04,
  },

  durations: {
    fireworksSec: 30,
    eggSec: 15,
    memoriesSec: 180,
    videoFallbackSec: 36,
    characterIntroSec: 12,
  },

  memoryAutoRevealLeadSec: 4.5,

  media: {
    video: '/media/video/our-story.mp4',
    characterMain: '/media/character/character-assets/character-main.webp',
    characterAccent: '/media/character/character-assets/character-accent.webp',
    audio: {
      fireworks: {
        src: '/media/audio/fireworks.mp3',
        volume: 0.72,
        loop: true,
        fadeInMs: 900,
        fadeOutMs: 1100,
      },
      egg: {
        src: '/media/audio/egg.mp3',
        volume: 0.65,
        loop: true,
        fadeInMs: 700,
        fadeOutMs: 900,
      },
      memories: {
        src: '/media/audio/memories.mp3',
        volume: 0.62,
        loop: true,
        fadeInMs: 1200,
        fadeOutMs: 1200,
      },
      videoTheme: {
        src: '/media/audio/video-theme.mp3',
        volume: 0.3,
        loop: true,
        fadeInMs: 1000,
        fadeOutMs: 1000,
      },
      character: {
        src: '/media/audio/character.mp3',
        volume: 0.68,
        loop: true,
        fadeInMs: 1200,
        fadeOutMs: 1000,
      },
      letter: {
        src: '/media/audio/letter.mp3',
        volume: 0.65,
        loop: true,
        fadeInMs: 1200,
        fadeOutMs: 1400,
      },
    },
  },

  music: {
    masterVolume: 0.85,
    duckDuringVideoVolume: 0.12,
  },

  defaultLocale: 'kk',

  memories: [
    {
      id: 'january',
      index: 0,
      monthKey: 'january',
      image: '/media/memories/january.webp',
      dateLabel: '01 · 2026',
      month: { kk: 'Қаңтар', tr: 'Ocak', en: 'January' },
      caption: {
        kk: 'Жылдың алғашқы таңы, терезеден түскен жылы сәуле',
        tr: 'Yılın ilk sabahı, pencereden süzülen sıcak ışık',
        en: 'The first morning of the year, warmth behind frosted glass',
      },
      poeticNote: {
        kk: 'Екі кесе ыстық шай мен тыныштықта басталған ең әдемі жыл.',
        tr: 'İki fincan sıcak içecek ve dinginlikle başlayan en güzel yıl.',
        en: 'A quiet beginning shared over two warm cups while the snow drifted.',
      },
    },
    {
      id: 'february',
      index: 1,
      monthKey: 'february',
      image: '/media/memories/february.webp',
      dateLabel: '02 · 2026',
      month: { kk: 'Ақпан', tr: 'Şubat', en: 'February' },
      caption: {
        kk: 'Жаңбырдан кейінгі шамдар мен бірге жүрілген көше',
        tr: 'Yağmur sonrası lambalar ve birlikte yürünen sokak',
        en: 'Golden streetlamps reflecting after an evening rain',
      },
      poeticNote: {
        kk: 'Әр қадамымыз бізге тек қуаныш пен сенім сыйлады.',
        tr: 'Her adımımız bize yalnızca huzur ve güven taşıdı.',
        en: 'Every unhurried step beneath one umbrella felt like home.',
      },
    },
    {
      id: 'march',
      index: 2,
      monthKey: 'march',
      image: '/media/memories/march.webp',
      dateLabel: '03 · 2026',
      month: { kk: 'Наурыз', tr: 'Mart', en: 'March' },
      caption: {
        kk: 'Көктемнің алғашқы гүлдері мен алтын күн сәулесі',
        tr: 'Baharın ilk çiçekleri ve altın güneş ışığı',
        en: 'First spring blossoms catching late afternoon light',
      },
      poeticNote: {
        kk: 'Табиғатпен бірге біздің де армандарымыз жайнай түсті.',
        tr: 'Doğayla birlikte bizim de hayallerimiz çiçek açtı.',
        en: 'As the courtyard softened into spring, every promise felt brighter.',
      },
    },
    {
      id: 'april',
      index: 3,
      monthKey: 'april',
      image: '/media/memories/april.webp',
      dateLabel: '04 · 2026',
      month: { kk: 'Сәуір', tr: 'Nisan', en: 'April' },
      caption: {
        kk: 'Балкондағы таңғы әңгіме және лентамен байланған хат',
        tr: 'Balkonda sabah sohbeti ve kurdeleli mektup',
        en: 'A sunlit balcony table and a ribbon-tied note',
      },
      poeticNote: {
        kk: 'Уақыт тоқтап қалғандай көрінген сол бір еркін таң.',
        tr: 'Zamanın durduğu hissini veren o sade sabah.',
        en: 'The unhurried morning where time politely slowed down.',
      },
    },
    {
      id: 'may',
      index: 4,
      monthKey: 'may',
      image: '/media/memories/may.webp',
      dateLabel: '05 · 2026',
      month: { kk: 'Мамыр', tr: 'Mayıs', en: 'May' },
      caption: {
        kk: 'Күн батардағы бақша мен жылы самал жел',
        tr: 'Gün batımında bahçe ve ılık akşam esintisi',
        en: 'Golden dusk drifting through open garden branches',
      },
      poeticNote: {
        kk: 'Әр кеш сайын өмірімізге жаңа нұр қосылғандай еді.',
        tr: 'Her akşam hayatımıza biraz daha ışık ekleniyordu.',
        en: 'Long golden evenings tinted with laughter and warmth.',
      },
    },
    {
      id: 'june',
      index: 5,
      monthKey: 'june',
      image: '/media/memories/june.webp',
      dateLabel: '06 · 2026',
      month: { kk: 'Маусым', tr: 'Haziran', en: 'June' },
      caption: {
        kk: 'Теңіз жағасындағы тыныш ымырт пен алтын толқындар',
        tr: 'Deniz kıyısında dingin alacakaranlık ve altın dalgalar',
        en: 'Quiet shoreline twilight and shimmering warm tide',
      },
      poeticNote: {
        kk: 'Көкжиекке қарап отырып, болашақты бірге елестеттік.',
        tr: 'Ufka bakarken geleceği birlikte hayal ettik.',
        en: 'Looking out toward the horizon, imagining every chapter ahead.',
      },
    },
    {
      id: 'july',
      index: 6,
      monthKey: 'july',
      image: '/media/memories/july.webp',
      dateLabel: '07 · 2026',
      month: { kk: 'Шілде', tr: 'Temmuz', en: 'July' },
      caption: {
        kk: 'Жұлдызды түндегі шырақтар мен жүректегі жылулық',
        tr: 'Yıldızlı gecede fenerler ve kalpteki sıcaklık',
        en: 'Lantern light lingering under a deep summer sky',
      },
      poeticNote: {
        kk: 'Жаздың ең ыстық кештеріндегі ең сүйікті естеліктеріміз.',
        tr: 'Yazın en sıcak gecelerinde sakladığımız en güzel anılar.',
        en: 'Warm midnight air glowing with quiet celebration.',
      },
    },
    {
      id: 'august',
      index: 7,
      monthKey: 'august',
      image: '/media/memories/august.webp',
      dateLabel: '08 · 2026',
      month: { kk: 'Тамыз', tr: 'Ağustos', en: 'August' },
      caption: {
        kk: 'Терезені бойлай өскен жүзім жапырағы мен алтын шапақ',
        tr: 'Terası saran sarmaşıklar ve kehribar gün batımı',
        en: 'Late summer amber light over a quiet terrace',
      },
      poeticNote: {
        kk: 'Алыста болсақ та, ойымыз бен жүрегіміз бір болды.',
        tr: 'Uzakta olsak da aklımız ve kalbimiz aynı yerdeydi.',
        en: 'Even across distance, our quiet thoughts stayed side by side.',
      },
    },
    {
      id: 'september',
      index: 8,
      monthKey: 'september',
      image: '/media/memories/september.webp',
      dateLabel: '09 · 2026',
      month: { kk: 'Қыркүйек', tr: 'Eylül', en: 'September' },
      caption: {
        kk: 'Күздің алғашқы самалы, ашық кітап пен кофе иісі',
        tr: 'Sonbaharın ilk esintisi, açık bir kitap ve kahve kokusu',
        en: 'Crisp September pages beside warm afternoon espresso',
      },
      poeticNote: {
        kk: 'Жаңа маусым, бұрынғыдан да терең түсіністік пен сабыр.',
        tr: 'Yeni mevsim, her zamankinden daha derin bir anlayış.',
        en: 'A calmer season carrying deeper closeness and grace.',
      },
    },
    {
      id: 'october',
      index: 9,
      monthKey: 'october',
      image: '/media/memories/october.webp',
      dateLabel: '10 · 2026',
      month: { kk: 'Қазан', tr: 'Ekim', en: 'October' },
      caption: {
        kk: 'Алтын жапырақтар төселген саябақ жолы',
        tr: 'Altın yapraklarla örtülü park yolu',
        en: 'Autumn avenue carpeted in burnished gold leaves',
      },
      poeticNote: {
        kk: 'Әр түскен жапырақ өткеннің әдемілігін еске салды.',
        tr: 'Her düşen yaprak geçen günlerin güzelliğini fısıldadı.',
        en: 'Amber foliage reminding us how beautifully a year unfolds.',
      },
    },
    {
      id: 'november',
      index: 10,
      monthKey: 'november',
      image: '/media/memories/november.webp',
      dateLabel: '11 · 2026',
      month: { kk: 'Қараша', tr: 'Kasım', en: 'November' },
      caption: {
        kk: 'Шам жарығындағы кешкі үстел мен баяу әуен',
        tr: 'Mum ışığında akşam sofrası ve yumuşak melodi',
        en: 'Candlelit shadows, linen, and a slow evening melody',
      },
      poeticNote: {
        kk: 'Суық кештердің ең жылы панасы — сенің күлкің.',
        tr: 'Serin akşamların en sıcak sığınağı senin gülüşündü.',
        en: 'Your warmth turned the coldest evening into shelter.',
      },
    },
    {
      id: 'december',
      index: 11,
      monthKey: 'december',
      image: '/media/memories/december.webp',
      dateLabel: '12 · 2026',
      month: { kk: 'Желтоқсан', tr: 'Aralık', en: 'December' },
      caption: {
        kk: 'Жаңа жыл қарсаңындағы шамдар мен бір арман',
        tr: 'Yeni yıl arifesinde ışıklar ve tek bir dilek',
        en: 'Midnight evergreens aglow with one shared wish',
      },
      poeticNote: {
        kk: 'Он екі айдың барлық сұлулығы осы сәтте тоғысты.',
        tr: 'On iki ayın bütün güzelliği tam bu anda buluştu.',
        en: 'All twelve chapters gathering into the hush before midnight.',
      },
    },
  ],

  finalLetter: {
    salutation: {
      kk: 'Жаным, қымбаттым...',
      tr: 'Canım, kıymetlim...',
      en: 'My dearest love...',
    },
    paragraphs: [
      {
        kk: 'Осы бір жылдың әр күні, әр сәті сенің арқаңда ерекше нұрға бөленді. Қаңтардың аязынан бастап желтоқсанның сиқырлы түніне дейін жүрегімдегі ең жылы орын — әрдайым сен.',
        tr: 'Bu yılın her günü, her anı senin sayende ayrı bir ışıkla doldu. Ocağın soğuğundan aralığın büyülü gecesine kadar kalbimdeki en sıcak yer hep sendin.',
        en: 'Every day of this year carried a quieter, brighter light because of you. From January frost to the hush of December midnight, you have been the warmest corner of my heart.',
      },
      {
        kk: 'Арада қашықтық болса да, дәл осы сәтте екі бөлек жерде отырып бір уақытта бір аспанға, бір отшашуға қарағанымыз — біздің хикаямыздың ең әдемі белгісі. Сен менің тыныштығым да, шабытым да, бақытым дасың.',
        tr: 'Aramızda mesafe olsa da tam şu anda iki ayrı yerde aynı zamana, aynı gökyüzüne ve aynı havai fişeklere bakıyor olmamız hikâyemizin en güzel işareti. Sen benim huzurum, ilhamım ve mutluluğumsun.',
        en: 'Even miles apart, knowing we are watching the same sky unfold at the very same second is the truest signature of our story. You are my calm, my inspiration, and my joy.',
      },
      {
        kk: 'Келе жатқан жаңа жыл саған тек денсаулық, күлкі, мол қуаныш пен орындалған армандар әкелсін. Қолыңнан ұстап, әлі талай он екі айды бірге қарсы алғым келеді.',
        tr: 'Gelen yeni yıl sana sağlık, gülüş, bolca neşe ve gerçek olan hayaller getirsin. Elinden tutup daha nice on iki ayı birlikte karşılamak istiyorum.',
        en: 'May the new year bring you health, laughter, gentle mornings, and dreams fulfilled. I want to hold your hand through countless twelve-month chapters still to come.',
      },
    ],
    closing: {
      kk: 'Жаңа жылыңмен, мәңгілік махаббатым!',
      tr: 'Yeni yılın kutlu olsun, sonsuz aşkım!',
      en: 'Happy New Year, my forever love!',
    },
    signature: {
      kk: 'Әрдайым сенің жаныңда — шын жүректен.',
      tr: 'Her zaman yanında — tüm kalbimle.',
      en: 'Always beside you — with all my heart.',
    },
    dateStamp: '01 · 01 · 2027',
  },

  ui: {
    experienceTitle: {
      kk: 'Бір уақыт, бір жүрек',
      tr: 'Tek Zaman, Tek Kalp',
      en: 'One Moment, Two Hearts',
    },
    experienceSubtitle: {
      kk: 'Екі бөлек экранда, дәл бір сәтте басталатын жаңа жылдық кино-хикая.',
      tr: 'İki ayrı ekranda, tam aynı saniyede başlayan yeni yıl sinematik hikâyesi.',
      en: 'A synchronized midnight cinema shared across two separate screens.',
    },
    enterExperience: {
      kk: 'Дыбыс пен хикаяны ашу',
      tr: 'Ses ve Hikâyeyi Başlat',
      en: 'Enable Sound & Enter',
    },
    soundOnHint: {
      kk: 'Браузер ережесіне сай музыка мен бейнені қосу үшін бір рет түртіңіз.',
      tr: 'Tarayıcı ses ve video izni için bir kez dokunmanız yeterlidir.',
      en: 'Tap once to unlock audio and synchronized video playback on this device.',
    },
    countdownLabel: {
      kk: 'Басталуына қалған уақыт',
      tr: 'Başlamasına kalan süre',
      en: 'Time until midnight opening',
    },
    waitingNote: {
      kk: 'Сілтемені ашқан екі құрылғы да бір UTC уақытымен үндестіріледі.',
      tr: 'Bağlantıyı açan her iki cihaz da aynı UTC zamanına göre eşitlenir.',
      en: 'Both devices align silently to the same absolute UTC start timestamp.',
    },
    lateJoinNotice: {
      kk: 'Көрсетілім басталып кетті — сіз дәл қазіргі сәтке қосыласыз.',
      tr: 'Gösterim başladı — doğrudan şu anki ortak sahneye katılıyorsunuz.',
      en: 'The screening is underway — joining seamlessly at the live scene.',
    },
    audioEnable: {
      kk: 'Дыбысты қосу',
      tr: 'Sesi Aç',
      en: 'Enable Audio',
    },
    audioMute: {
      kk: 'Дыбысты өшіру',
      tr: 'Sesi Kapat',
      en: 'Mute',
    },
    audioUnmute: {
      kk: 'Дыбысты қосу',
      tr: 'Sesi Aç',
      en: 'Unmute',
    },
    syncLabel: {
      kk: 'Уақыт үндесуі',
      tr: 'Zaman Eşitliği',
      en: 'Time Sync',
    },
    calibratedLabel: {
      kk: 'Үндестірілді',
      tr: 'Kalibre edildi',
      en: 'Calibrated',
    },
    calibratingLabel: {
      kk: 'Есептелуде…',
      tr: 'Ölçülüyor…',
      en: 'Calibrating…',
    },
    fallbackClockLabel: {
      kk: 'Жергілікті сағат',
      tr: 'Yerel saat',
      en: 'Device clock',
    },
    eggPrompt: {
      kk: 'Сырын ашу үшін жұмыртқаны үш рет түртіңіз',
      tr: 'Sırrı açmak için yumurtaya üç kez dokunun',
      en: 'Tap the golden egg three times to awaken what lies within',
    },
    eggTapsLeft: (remaining: number) => ({
      kk: `Тағы ${remaining} рет түртіңіз`,
      tr: `${remaining} dokunuş kaldı`,
      en: `${remaining} ${remaining === 1 ? 'tap' : 'taps'} remaining`,
    }),
    eggCracked: {
      kk: 'Ішіндегі он екі естелік ашылуда…',
      tr: 'İçindeki on iki anı uyanıyor…',
      en: 'Twelve memories are waking inside…',
    },
    eggAutoNote: {
      kk: 'Бөлім аяқталғанда өзі ашылады',
      tr: 'Sahne sonunda kendiliğinden açılır',
      en: 'Opens automatically as the scene completes',
    },
    memoriesHeading: {
      kk: 'Он екі ай, он екі естелік',
      tr: 'On İki Ay, On İki Anı',
      en: 'Twelve Months, Twelve Memories',
    },
    memoriesSubheading: {
      kk: 'Қалаған ретіңізбен ашыңыз — әр құрылғы өз қарқынымен ашады.',
      tr: 'İstediğiniz sırayla açın — her cihaz kendi seçimini özgürce yaşar.',
      en: 'Open cards in any order you like; each screen reveals independently.',
    },
    memoriesProgress: (opened: number, total: number) => ({
      kk: `${opened} / ${total} ашылды`,
      tr: `${opened} / ${total} açıldı`,
      en: `${opened} / ${total} revealed`,
    }),
    memoriesRevealing: {
      kk: 'Қалған естеліктер ашылуда…',
      tr: 'Kalan anılar açılıyor…',
      en: 'Revealing remaining memories…',
    },
    closeCard: {
      kk: 'Жабу',
      tr: 'Kapat',
      en: 'Close',
    },
    videoTitle: {
      kk: 'Біздің хикаямыз',
      tr: 'Bizim Hikâyemiz',
      en: 'Our Story',
    },
    videoLoading: {
      kk: 'Бейне дәл уақытына сәйкестендірілуде…',
      tr: 'Video ortak zaman çizgisine eşitleniyor…',
      en: 'Aligning video to the shared timeline…',
    },
    videoErrorTitle: {
      kk: 'Бейнені жүктеу мүмкін болмады',
      tr: 'Video yüklenemedi',
      en: 'Unable to load the film',
    },
    videoErrorBody: {
      kk: 'Желіні тексеріп қайталап көріңіз немесе келесі сахнаға дейін тыныш кадрды тамашалаңыз.',
      tr: 'Bağlantıyı kontrol edip yeniden deneyebilir veya sonraki sahneye kadar yedek görünümle devam edebilirsiniz.',
      en: 'Check your connection and retry, or continue gently with the fallback tribute until the finale.',
    },
    videoRetry: {
      kk: 'Қайта жүктеу',
      tr: 'Tekrar Dene',
      en: 'Retry Video',
    },
    videoContinueFallback: {
      kk: 'Үнсіз көрсетіліммен жалғастыру',
      tr: 'Yedek görünümle devam et',
      en: 'Continue with fallback view',
    },
    videoPlayPrompt: {
      kk: 'Бейнені ойнату үшін түртіңіз',
      tr: 'Videoyu oynatmak için dokunun',
      en: 'Tap to resume synced playback',
    },
    characterTitle: {
      kk: 'Сені күткен шамшырақ',
      tr: 'Seni Bekleyen Fener',
      en: 'The Lantern Keeper',
    },
    characterWhisper: {
      kk: 'Саған арналған соңғы хат дайын…',
      tr: 'Sana ayrılmış son mektup hazır…',
      en: 'A final letter written just for you is ready…',
    },
    openLetter: {
      kk: 'Хатты оқу',
      tr: 'Mektubu Oku',
      en: 'Open the Letter',
    },
    viewCharacter: {
      kk: 'Кейіпкерді көру',
      tr: 'Karakteri Gör',
      en: 'View Character',
    },
    letterHeading: {
      kk: 'Жаңа жылдық хат',
      tr: 'Yeni Yıl Mektubu',
      en: 'A New Year Letter',
    },
    sceneNames: {
      prestart: { kk: 'Күту сәті', tr: 'Bekleyiş', en: 'Waiting' },
      fireworks: { kk: 'Отшашу', tr: 'Havai Fişek', en: 'Fireworks' },
      egg: { kk: 'Жұмыртқа', tr: 'Yumurta', en: 'The Egg' },
      memories: { kk: 'Естеліктер', tr: 'Anılar', en: 'Memories' },
      video: { kk: 'Бейне', tr: 'Video', en: 'Film' },
      finale: { kk: 'Хат', tr: 'Mektup', en: 'Finale' },
    },
    syncDrawer: {
      title: { kk: 'Ғаламдық сағат калибрлеуі', tr: 'Global Saat Kalibrasyonu', en: 'Global Clock Calibration' },
      startTime: { kk: 'Басталу уақыты (UTC)', tr: 'Başlangıç (UTC)', en: 'Start Time (UTC)' },
      elapsed: { kk: 'Өткен уақыт', tr: 'Geçen süre', en: 'Elapsed time' },
      offset: { kk: 'Сервер айырмасы', tr: 'Saat farkı (offset)', en: 'Server offset' },
      rtt: { kk: 'Медиана RTT', tr: 'Medyan RTT', en: 'Median RTT' },
      source: { kk: 'Дереккөз', tr: 'Kaynak', en: 'Clock source' },
      samples: { kk: 'Өлшемдер', tr: 'Örnek sayısı', en: 'Samples' },
      recalibrate: { kk: 'Қайта өлшеу', tr: 'Yeniden Kalibre Et', en: 'Recalibrate' },
      localOnlyNote: {
        kk: 'Дерекқор, аккаунт немесе WebSocket қолданылмайды. Барлық есептеу статикалық сервердің Date тақырыбы арқылы орындалады.',
        tr: 'Veritabanı, hesap veya WebSocket yoktur. Eşitleme yalnızca statik sunucunun Date başlığı ve performance.now() ile yapılır.',
        en: 'Zero database, accounts, or WebSockets. Synchronized strictly via same-origin HTTP Date headers and performance.now().',
      },
    },
  },
};

/**
 * Resolves the effective UTC start timestamp.
 * In production, uses `experienceConfig.START_AT_UTC`.
 * An optional `?start=<ISO-8601>` query parameter allows QA/preview testing
 * without editing source code.
 */
export function resolveStartAtUtcMs(): { startMs: number; iso: string; isOverride: boolean } {
  try {
    const params = new URLSearchParams(window.location.search);
    const override = params.get('start');
    if (override) {
      const parsed = Date.parse(override);
      if (Number.isFinite(parsed)) {
        return { startMs: parsed, iso: new Date(parsed).toISOString(), isOverride: true };
      }
    }
  } catch {
    // Ignore malformed query string
  }
  const parsed = Date.parse(experienceConfig.START_AT_UTC);
  return {
    startMs: Number.isFinite(parsed) ? parsed : Date.now(),
    iso: experienceConfig.START_AT_UTC,
    isOverride: false,
  };
}
