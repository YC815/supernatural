/**
 * Varāhamihira《Brihat Jataka》英譯原文摘錄，jyotish engine 的斷語來源。
 *
 * 出處：N. Chidambaram Iyer 英譯《The Brihat Jataka of Varaha Mihira》，Madras: Foster Press, 1885。
 * 版本：Internet Archive 掃描本 b2488442x（Wellcome Collection 藏本）之 djvu OCR 文字，
 *   https://archive.org/details/b2488442x；以同版另一掃描本 brihatjatakavar00iyergoog（Google 掃描）交叉核對。
 *   取得日期 2026-11-20。
 * 授權：公有領域。原書 1885 年出版，著作權早已屆滿；
 *   Internet Archive／Wellcome Collection 標示為 Creative Commons Public Domain Mark 1.0。
 *
 * 收錄：Chap. VIII st. 12–18（各星大運 dasa 斷語）、Chap. XVI（月亮所在星宿）、
 *   Chap. XVII（月亮所在星座；依 Chap. XVIII st. 20 亦適用於上升星座）、
 *   Chap. XVIII（日火水木金土所在星座）、Chap. XX（諸星所在宮位）。只收正文，不收譯者 Notes。
 * 處理：只修 OCR 掃描錯字（如 weallb→wealth、bis→his、miils→nails），以兩份掃描對照決定；
 *   兩份掃描一致的原書拼法與誤植原樣保留（如 valient、Sagittari、found of、influence if women、
 *   will of brown color、will de fond、occuppy、fiickleminded、indinstinct、porperty、witho）。
 *   Chap. XX 一節常含多宮斷語，依句（分號、句號）切出對應該宮的原文，不改字。
 * 未收：羅睺、計都。《Brihat Jataka》不論二交點的落座、落宮與大運；engine 端另有規則（見 school）。
 *
 * 白話譯文（zh 欄）：由 LLM 產生（translator: 'llm'），未經人工校訂，非原典。
 */

export const BJ_META = {
  title: 'The Brihat Jataka of Varaha Mihira',
  translator: 'N. Chidambaram Iyer',
  published: 'Madras: Foster Press, 1885',
  source: 'https://archive.org/details/b2488442x',
  license: 'Public domain (Creative Commons Public Domain Mark 1.0)',
  retrieved: '2026-11-20',
} as const

export const BJ_TRANSLATION_META = {
  translator: 'llm',
  model: 'claude-opus-5-5',
  date: '2026-11-20',
  note: '白話譯文由 LLM 產生，未經人工校訂；非原典。',
} as const

export interface BJText {
  /** 原文（英譯，原拼法） */
  en: string
  /** 白話中文，translator: 'llm' */
  zh: string
  /** 原書章節，例：'XVI.1' */
  ref: string
}

export type BJSign =
  | 'Aries'
  | 'Taurus'
  | 'Gemini'
  | 'Cancer'
  | 'Leo'
  | 'Virgo'
  | 'Libra'
  | 'Scorpio'
  | 'Sagittarius'
  | 'Capricorn'
  | 'Aquarius'
  | 'Pisces'

export const BJ_SIGNS: readonly BJSign[] = [
  'Aries',
  'Taurus',
  'Gemini',
  'Cancer',
  'Leo',
  'Virgo',
  'Libra',
  'Scorpio',
  'Sagittarius',
  'Capricorn',
  'Aquarius',
  'Pisces',
]

export type BJPlanet = 'Sun' | 'Moon' | 'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn'

export const BJ_PLANETS: readonly BJPlanet[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
]

export type NakshatraId =
  | 'Ashwini'
  | 'Bharani'
  | 'Krittika'
  | 'Rohini'
  | 'Mrigashira'
  | 'Ardra'
  | 'Punarvasu'
  | 'Pushya'
  | 'Ashlesha'
  | 'Magha'
  | 'PurvaPhalguni'
  | 'UttaraPhalguni'
  | 'Hasta'
  | 'Chitra'
  | 'Swati'
  | 'Vishakha'
  | 'Anuradha'
  | 'Jyeshtha'
  | 'Mula'
  | 'PurvaAshadha'
  | 'UttaraAshadha'
  | 'Shravana'
  | 'Dhanishta'
  | 'Shatabhisha'
  | 'PurvaBhadrapada'
  | 'UttaraBhadrapada'
  | 'Revati'

const MOON_IN = 'A person born when the Moon passes through the asterism of'

/** Chap. XVI：月亮所在星宿。每節兩宿，依句切開。 */
export const NAKSHATRA_TEXT: Record<NakshatraId, BJText> = {
  Ashwini: {
    ref: 'XVI.1',
    en: `${MOON_IN} Aswini will be fond of ornaments, will be of fine appearance, will be popular, skilled in work and intelligent.`,
    zh: '月亮在婁宿（Ashwini）出生的人，喜歡飾品，外貌好看，人緣佳，做事能幹又聰明。',
  },
  Bharani: {
    ref: 'XVI.1',
    en: `${MOON_IN} Bharani will be successful at work, truthful, free from diseases, able and free from grief.`,
    zh: '月亮在胃宿（Bharani）出生的人，工作有成，誠實，少病，有能力，也少煩憂。',
  },
  Krittika: {
    ref: 'XVI.2',
    en: `${MOON_IN} Krittika will be a glutton, fond of the wives of other men, of bright appearance and of wide-spread fame.`,
    zh: '月亮在昴宿（Krittika）出生的人，貪吃，喜歡別人的妻子，外表光鮮，名聲遠播。',
  },
  Rohini: {
    ref: 'XVI.2',
    en: `${MOON_IN} Rohini will be truthful, will not covet the property of other men, will be of cleanly habits, of sweet speech, of firm views, and of fine appearance.`,
    zh: '月亮在畢宿（Rohini）出生的人，誠實，不貪別人的財物，愛乾淨，說話甜，立場堅定，外貌好看。',
  },
  Mrigashira: {
    ref: 'XVI.3',
    en: `${MOON_IN} Mrigasirsha will be of no firm principles, will be able, timid, of good speech, of active habits, rich and will indulge in sexual pleasures.`,
    zh: '月亮在觜宿（Mrigashira）出生的人，原則不堅定，有能力但膽小，口才好，好動，富有，耽於性愛享樂。',
  },
  Ardra: {
    ref: 'XVI.3',
    en: `${MOON_IN} Ardra will be insincere, of irascible temper, ungrateful, troublesome and addicted to wicked deeds.`,
    zh: '月亮在參宿（Ardra）出生的人，不真誠，脾氣暴躁，不知感恩，愛惹麻煩，易沉迷於壞事。',
  },
  Punarvasu: {
    ref: 'XVI.4',
    en: `${MOON_IN} Punarvasu will be devout and of patient habits, will live in comfort, will be good-natured, quiet, of wrong views, sickly, thirsty and pleased with trifles.`,
    zh: '月亮在井宿（Punarvasu）出生的人，虔誠有耐心，生活安適，性情好、安靜，但見解偏差，體弱，常口渴，小事就能滿足。',
  },
  Pushya: {
    ref: 'XVI.5',
    en: `${MOON_IN} Pushya will have a control over his desires, will be generally liked, learned in the Sastras, rich and will be found of acts of charity.`,
    zh: '月亮在鬼宿（Pushya）出生的人，能節制慾望，普遍受人喜愛，通曉經典，富有，樂於布施。',
  },
  Ashlesha: {
    ref: 'XVI.5',
    en: `${MOON_IN} Aslesha will not be attentive to the work of other men, will be a promiscuous eater, will be sinful, ungrateful and skilled in cheating other men.`,
    zh: '月亮在柳宿（Ashlesha）出生的人，不把別人的事放在心上，吃東西不挑，行為有失，不知感恩，善於欺騙他人。',
  },
  Magha: {
    ref: 'XVI.6',
    en: `${MOON_IN} Magha will have numerous servants, will worship the Devas and Pitris and will be engaged in important works.`,
    zh: '月亮在星宿（Magha）出生的人，僕從眾多，敬拜神明與祖先，從事重要的工作。',
  },
  PurvaPhalguni: {
    ref: 'XVI.6',
    en: `${MOON_IN} P. Phalguni will be of sweet speech, will be liberal in his gifts, of wandering habits and will serve under kings.`,
    zh: '月亮在張宿（Purva Phalguni）出生的人，說話甜，出手大方，喜歡四處走，在君王（上位者）手下任事。',
  },
  UttaraPhalguni: {
    ref: 'XVI.7',
    en: `${MOON_IN} U. Phalguni will be generally liked, will earn money by his learning and will live in comfort.`,
    zh: '月亮在翼宿（Uttara Phalguni）出生的人，普遍受人喜愛，靠學問賺錢，生活安適。',
  },
  Hasta: {
    ref: 'XVI.7',
    en: `${MOON_IN} Hasta will be of active habits, full of resources, shameless, merciless and a thief and a drunkard.`,
    zh: '月亮在軫宿（Hasta）出生的人，好動，點子多、資源多，但不知羞恥、無情，有偷竊與酗酒之虞。',
  },
  Chitra: {
    ref: 'XVI.8',
    en: `${MOON_IN} Chittra will wear cloths and flowers of various colors and will have beautiful eyes and limbs.`,
    zh: '月亮在角宿（Chitra）出生的人，穿戴五顏六色的衣服與花飾，眼睛和四肢都好看。',
  },
  Swati: {
    ref: 'XVI.8',
    en: `${MOON_IN} Swati will be of a mild and quiet nature, will control his passion, will be skilled in trade, will be merciful, unable to bear thirst, of sweet speech and disposed to do acts of charity.`,
    zh: '月亮在亢宿（Swati）出生的人，溫和安靜，能克制情慾，擅長做生意，慈悲，耐不住渴，說話甜，樂於布施。',
  },
  Vishakha: {
    ref: 'XVI.9',
    en: `${MOON_IN} Visakha will be jealous of another's prosperity, will be a niggard, of bright appearance, of distinct speech, skilled in earning money and disposed to bring about quarrels among men.`,
    zh: '月亮在氐宿（Vishakha）出生的人，嫉妒別人發達，小氣，外表光鮮，口齒清楚，會賺錢，容易挑起人與人之間的爭吵。',
  },
  Anuradha: {
    ref: 'XVI.9',
    en: `${MOON_IN} Anuradha will be rich, will live in foreign lands, will be unable to bear hunger and disposed to wander from place to place.`,
    zh: '月亮在房宿（Anuradha）出生的人，富有，住在異鄉，耐不住餓，喜歡四處遷移。',
  },
  Jyeshtha: {
    ref: 'XVI.10',
    en: `${MOON_IN} Jyeshta will have few friends, will be very cheerful, virtuous, and of irascible temper.`,
    zh: '月亮在心宿（Jyeshtha）出生的人，朋友少，非常開朗，品行好，但脾氣急躁。',
  },
  Mula: {
    ref: 'XVI.10',
    en: `${MOON_IN} Moola will be haughty, rich, happy, not disposed to injure other men, of firm views and will live in luxury.`,
    zh: '月亮在尾宿（Mula）出生的人，高傲，富有，快樂，無意傷人，立場堅定，生活奢華。',
  },
  PurvaAshadha: {
    ref: 'XVI.11',
    en: `${MOON_IN} P. Ashadha will have an agreeable wife, will be proud and attached to friends.`,
    zh: '月亮在箕宿（Purva Ashadha）出生的人，有合意的妻子，自尊心強，重視朋友。',
  },
  UttaraAshadha: {
    ref: 'XVI.11',
    en: `${MOON_IN} U. Ashadha will be obedient, will be learned in the rules of virtue, will posses many friends, will be grateful and return favors received and will be generally liked.`,
    zh: '月亮在斗宿（Uttara Ashadha）出生的人，順從，懂得德行的規範，朋友多，知恩圖報，普遍受人喜愛。',
  },
  Shravana: {
    ref: 'XVI.12',
    en: `${MOON_IN} Sravana will be prosperous and learned, will have a liberal-minded wife, will be rich and of wide-spread fame.`,
    zh: '月亮在女宿（Shravana）出生的人，興旺且有學問，妻子心胸寬大，富有，名聲遠播。',
  },
  Dhanishta: {
    ref: 'XVI.12',
    en: `${MOON_IN} Dhanishta will be liberal in gifts, rich, valient, fond of music and will be a niggard.`,
    zh: '月亮在虛宿（Dhanishta）出生的人，出手大方，富有，勇敢，愛音樂，卻也小氣。',
  },
  Shatabhisha: {
    ref: 'XVI.13',
    en: `${MOON_IN} Satabhishak will be harsh in his speech, will be truthful will suffer grief will conquer his enemies, will thoughtlessly engage in work and will be of independent ways.`,
    zh: '月亮在危宿（Shatabhisha）出生的人，說話刻薄，誠實，會遭遇憂傷，能戰勝敵人，做事欠考慮，行事獨立。',
  },
  PurvaBhadrapada: {
    ref: 'XVI.13',
    en: `${MOON_IN} P. Bhadrapada will suffer from grief, will place his wealth at the disposal of his wife, will be of distinct speech, will be skilled in earning money and will be a niggard.`,
    zh: '月亮在室宿（Purva Bhadrapada）出生的人，多憂傷，錢財交給妻子支配，口齒清楚，會賺錢，但小氣。',
  },
  UttaraBhadrapada: {
    ref: 'XVI.14',
    en: `${MOON_IN} U. Bhadrapada will be an able speaker, will be happy, will possess children and grand-children will conquer his enemies and will be virtuous.`,
    zh: '月亮在壁宿（Uttara Bhadrapada）出生的人，能言善道，快樂，兒孫滿堂，能戰勝敵人，品行好。',
  },
  Revati: {
    ref: 'XVI.14',
    en: `${MOON_IN} Revati will possess perfect limbs, will be liked by all the people, will be deeply learned, will never covet the property of other men and will be rich.`,
    zh: '月亮在奎宿（Revati）出生的人，四肢健全，人人喜愛，學問深厚，從不貪圖別人財物，富有。',
  },
}

/** Chap. XVII：月亮所在星座。依 Chap. XVIII st. 20，同樣適用於上升星座。 */
export const MOON_SIGN_TEXT: Record<BJSign, BJText> = {
  Aries: {
    ref: 'XVII.1',
    en: 'A person born with the Moon in sign Aries will have round red-eyes, will be fond of vegetable food and will eat hot meals but in a moderate degree; will be of a quickly relenting nature, will be fond of travels and of sexual union; will be of strong knees; will possess no permanent wealth; will be fond of light and of women; will be skilled in befriending other men; will have disfigured nails and a wounded head; will be haughty, will be the eldest of his brothers; will have lines in his hand of the shape of the weapon known as Sakti; will be fickle-minded and will be afraid of water.',
    zh: '月亮在白羊座出生的人，眼睛圓而泛紅，愛吃蔬食、愛熱食但吃得節制；氣消得快，愛旅行也重性愛；膝蓋有力；沒有長久的財富；喜歡明亮與女性；善於結交朋友；指甲變形、頭部有傷；高傲，是兄弟中的老大；手上有矛形（Sakti）紋；心性不定，怕水。',
  },
  Taurus: {
    ref: 'XVII.2',
    en: 'A person born with the Moon in sign Taurus will be of fine appearance and of beautiful gait; will possess large thighs and face; will possess marks on his back, face and sides, will be liberal in his gifts; will bear misfortunes; will possess great influence and authority; will have a large hump on the neck; will have daughters; will suffer from phlegmatic affections, will be separated from his kinsmen, wealth and sons; will be of agreeable manners and of patient nature; will be a great eater; will be fond of women; will be attached to his friends and will be happy both when young and old.',
    zh: '月亮在金牛座出生的人，相貌好、步態優雅；大腿與臉寬大；背、臉、身側有痣記；出手大方；扛得住不幸；有很大的影響力與權威；頸後隆起；多生女兒；易有痰濕之症，會與親族、財富、兒子分離；舉止討喜、性情有耐心；食量大；喜歡女性；重視朋友，少年與晚年都快樂。',
  },
  Gemini: {
    ref: 'XVII.3',
    en: 'A person born with the Moon in sign Gemini will be fond of women, will be skilled in sexual union; will possess red eyes; will be learned in the Sastras; will carry messages; will possess curling hairs and a sharp intellect; will be skilled in wit, in discovering the thoughts of other men and in game; will possess beautiful features; will be of sweet speech; will be a great eater; will be fond of music, and skilled in the rules of dance; will join in sexual union with hermaphrodites; and will possess an elevated nose.',
    zh: '月亮在雙子座出生的人，喜歡女性，精於性愛；眼睛泛紅；通曉經典；擔任傳訊、使者；捲髮、頭腦敏銳；機智，善於看穿別人心思，也擅長遊戲；五官好看；說話甜；食量大；愛音樂、懂舞蹈規矩；也與陰陽人有性關係；鼻樑高挺。',
  },
  Cancer: {
    ref: 'XVII.4',
    en: 'A person born with the Moon in sign Cancer will possess a bent body; will walk fast; will have a high hip; will be subject to the influence if women; will have an excellent friend; will be learned in Astrology; will have numerous houses, will have a wealth which will increase and decrease as the Moon; will be short; will possess a thick neck; will be capable of being won over by kind words, will be attached to his friends and will be fond of water and forests.',
    zh: '月亮在巨蟹座出生的人，身形微彎；走路快；臀高；容易受女性影響；有好朋友；通曉占星；房產多，財富像月亮一樣有盈有虧；個子矮；脖子粗；好話就能打動他；重視朋友，喜歡水邊與森林。',
  },
  Leo: {
    ref: 'XVII.5',
    en: 'A person born with the Moon in sign Leo will be of irascible temper, of large cheeks, broad face and brown eyes; will have very few sons; will hate women; will be fond of animal food, forests and hills; will continue angry at trifles for a long time; will be afflicted with pains caused by hunger, thirst, belly-ache, tooth-ache as well as purely mental anxieties; will be liberal in his gifts; will be bold in fight; will be of fixed principles; will be haughty and attached to his mother.',
    zh: '月亮在獅子座出生的人，脾氣暴躁，臉頰大、臉寬、眼睛褐色；兒子很少；厭惡女性；喜歡肉食、森林與山；會為小事氣很久；受飢渴、腹痛、牙痛以及純粹心理上的焦慮所苦；出手大方；打鬥勇敢；原則堅定；高傲，依戀母親。',
  },
  Virgo: {
    ref: 'XVII.6',
    en: 'A person born with the Moon in sign Virgo will, out of modesty, be of mild and beautiful eyes and gait; will have his shoulders and arms sunk or depressed; will live in comfort, will be of soft body; will be truthful, will be skilled in dance, music and painting; will be learned in the Sastras; will be virtuous and intelligent, will be fond of sexual union; will enjoy the house and property of other men; will live in foreign lands; will be of sweet speech; and will have daughters and very few sons.',
    zh: '月亮在處女座出生的人，因為謙遜而眼神溫和、步態優美；肩膀與手臂下垂；生活安適，身體柔軟；誠實，擅長舞蹈、音樂和繪畫；通曉經典；有德行又聰明，喜好性愛；享用別人的房屋與財產；住在異鄉；說話甜；多女兒、兒子很少。',
  },
  Libra: {
    ref: 'XVII.7',
    en: 'A person born with the Moon in sign Libra will respect the Devas, Brahmins, and holy men; will be intelligent, will never covet the property of other men; will lead a religious life; will be subject to the influence of women; will be tall; will have a raised nose; will be of thin and defective limbs and fond of travels; will be rich; will be a trader; will bear the name of a Deva coupled with an excellent surname granted by a body of learned men; will be sickly; will protect his family and will be disgraced and rejected by his kinsmen.',
    zh: '月亮在天秤座出生的人，敬重神明、婆羅門與聖者；聰明，從不貪圖別人財物；過著虔敬的生活；容易受女性影響；個子高；鼻樑高；四肢細瘦有缺陷，喜歡旅行；富有；從商；名字帶神名，並得到學者群體授予的美稱；體弱多病；保護家人，卻被親族羞辱排斥。',
  },
  Scorpio: {
    ref: 'XVII.8',
    en: 'A person born with the Moon in sign Scorpio will have broad eyes, a broad breast and round shanks, thighs and knees; will be separated from his parents and preceptors; will be afflicted with diseases when young; will be respected by kings, will of brown color; will not be of a straight-forward nature; will have lines in his hand and feet of the shape of the fish, the Vajrayudha or a bird; and will endeavor to conceal his sins.',
    zh: '月亮在天蠍座出生的人，眼睛大、胸膛寬，小腿、大腿與膝蓋渾圓；與父母、師長分離；年少多病；受君王（上位者）敬重；膚色偏褐；性格不直率；手腳有魚形、金剛杵形或鳥形紋；會設法掩蓋自己的過錯。',
  },
  Sagittarius: {
    ref: 'XVII.9',
    en: "A person born with the Moon in sign Sagittari will have a long face and neck; will inherit his father's property; will be liberal in his gift; will be a literary author; will be powerful and skilled in speech; will have large teeth, ears, lips and nose, will engage in numerous works; will be skilled in sculpture; will have indistinct shoulders, disfigured nails and large hands; will be of a deep and inventive intellect, will be a man of right understanding; will hate his kinsmen; will never yield to compulsion but only to kind treatment.",
    zh: '月亮在射手座出生的人，臉與脖子長；繼承父親的財產；出手大方；能寫作；有力量、口才好；牙、耳、唇、鼻都大；同時做很多事；擅長雕刻；肩線不明顯、指甲變形、手大；思想深刻有創意，見解正確；厭惡親族；吃軟不吃硬。',
  },
  Capricorn: {
    ref: 'XVII.10',
    en: 'A person born with the Moon in sign Capricorn will be ever attached to his wife and children; will do deeds of virtue; will have thin lower limbs, good eyes and a thin waist; will be open to advice; will be of amiable manners and slow at work; will not bear cold; will be of a wandering nature, powerful and a literary author; will be a niggard and will be attached to old women of low caste; will be shameless and merciless.',
    zh: '月亮在摩羯座出生的人，始終眷顧妻兒；行善事；下肢細、眼睛好、腰細；聽得進勸告；態度和善但做事慢；怕冷；好四處走，有力量，能寫作；小氣，會與低種姓的年長女性來往；不知羞恥、無情。',
  },
  Aquarius: {
    ref: 'XVII.11',
    en: 'A person born with the Moon in sign Aquarius will have a neck like that of the Camel, a body covered with muscles, rough and covered with hair; will be tall; will have large legs, thighs, back, buttocks, face, and lower belly; will be deaf; will be attached to the wives of other men and interested in the wicked deeds of other people; will rise and fall by turns; will de fond of flowers and perfumes; and will be attached to friends and will walk without feeling tired.',
    zh: '月亮在水瓶座出生的人，脖子像駱駝，身體肌肉多、粗糙多毛；個子高；腿、大腿、背、臀、臉、下腹都大；耳背；與別人的妻子有染，對他人的壞事感興趣；人生起起落落；喜歡花與香氛；重視朋友，走路不覺得累。',
  },
  Pisces: {
    ref: 'XVII.12',
    en: 'A person born with the Moon in sign Pisces will be a dealer in the produce of the sea and a trader in general; will be fond of his wife and clothes; will have perfect limbs, a bright body, long nose and large head, will put his enemies into disgrace, will be subject to the influence of women, will have beautiful eyes, and will be fair, rich, happy and learned.',
    zh: '月亮在雙魚座出生的人，經營海產或一般買賣；喜愛妻子與衣著；四肢健全、身形光亮、鼻長頭大；能讓敵人蒙羞；容易受女性影響；眼睛美；膚色白、富有、快樂、有學問。',
  },
}

/** Chap. XVIII st. 20：月亮落座的斷語亦適用於上升星座。上升斷語引用時一併註明。 */
export const LAGNA_RULE: BJText = {
  ref: 'XVIII.20',
  en: 'The effects described for the several signs of the zodiac when the Moon occupies them or when they are aspected by planets also apply to the rising sign,- nay — more effects are due to the rising sign and to the 2nd, 3rd, and other bhavas (houses).',
  zh: '月亮落在各星座（或星座受行星相照）時所述的效應，也適用於上升星座；而且上升星座與第二、第三等各宮帶來的效應更多。',
}

type PlanetSignTable = Record<BJSign, BJText>

function bySigns(entries: [BJSign[], BJText][]): PlanetSignTable {
  const out = {} as PlanetSignTable
  for (const [signs, text] of entries) for (const s of signs) out[s] = text
  return out
}

/** Chap. XVIII：日、火、水、木、金、土所在星座（月亮見 Chap. XVII）。 */
export const PLANET_SIGN_TEXT: Record<Exclude<BJPlanet, 'Moon'>, PlanetSignTable> = {
  Sun: bySigns([
    [
      ['Aries'],
      {
        ref: 'XVIII.1',
        en: 'A person born with the Sun in Aries but not in its exaltation degree will be of wide-spread fame, able, of wandering habits, possessed of small wealth and will carry weapons.',
        zh: '太陽在白羊座（但不在入旺度數）出生的人，名聲遠播，有能力，好四處走，財富不多，會攜帶武器。',
      },
    ],
    [
      ['Taurus'],
      {
        ref: 'XVIII.1',
        en: 'A person born with the Sun in sign Taurus will deal in cloths, perfumes and other articles, will hate women and will be skilled in music.',
        zh: '太陽在金牛座出生的人，經營布料、香料等貨品，厭惡女性，擅長音樂。',
      },
    ],
    [
      ['Gemini'],
      {
        ref: 'XVIII.2',
        en: 'A person born with the Sun, in sign Gemini will be learned in grammar, will be an Astrologer and will be rich.',
        zh: '太陽在雙子座出生的人，精通文法，是占星家，富有。',
      },
    ],
    [
      ['Cancer'],
      {
        ref: 'XVIII.2',
        en: 'A person born with the Sun in Cancer will be independent, fierce, poor, will do the work of other people and will suffer from the fatigue of foot-journey.',
        zh: '太陽在巨蟹座出生的人，獨立、兇猛、貧窮，替別人做事，受奔波徒步之苦。',
      },
    ],
    [
      ['Leo'],
      {
        ref: 'XVIII.2',
        en: 'A person born with the Sun in sign Leo will be fond of living in forests, mountains and cow-sheds, will be powerful and will be a fool.',
        zh: '太陽在獅子座出生的人，喜歡住在森林、山上與牛棚，有力量，卻愚鈍。',
      },
    ],
    [
      ['Virgo'],
      {
        ref: 'XVIII.2',
        en: 'A person born with the Sun in sign Virgo will be skilled in writing, painting, in literary productions and in mathematics, and will possess a body resembling that of a woman.',
        zh: '太陽在處女座出生的人，擅長書寫、繪畫、文學創作與數學，體態像女性。',
      },
    ],
    [
      ['Libra'],
      {
        ref: 'XVIII.3',
        en: 'A person born with the Sun in sign Libra will be fond of liquor or will manufacture it, will be of a wandering nature, will be an alchemist and will do wicked deeds.',
        zh: '太陽在天秤座出生的人，嗜酒或釀酒，好四處走，從事煉金，會做壞事。',
      },
    ],
    [
      ['Scorpio'],
      {
        ref: 'XVIII.3',
        en: 'A person born with the Sun in sign Scorpio will be of a fierce nature, will thoughtlessly engage in work, will earn money by acts connected with poison and will be vastly learned in the use of arms.',
        zh: '太陽在天蠍座出生的人，性情兇猛，做事欠考慮，靠與毒物有關的事賺錢，精通兵器。',
      },
    ],
    [
      ['Sagittarius'],
      {
        ref: 'XVIII.4',
        en: 'A person born with the Sun in Sagittari will be respected by sages, will be rich and independent and will be learned in medicine and sculpture.',
        zh: '太陽在射手座出生的人，受賢者敬重，富有且獨立，通曉醫術與雕刻。',
      },
    ],
    [
      ['Capricorn'],
      {
        ref: 'XVIII.4',
        en: "A person born with the Sun in sign Capricorn will engage in deeds unsuited to his rank in life, will be ignorant, will deal in mean articles, will possess small wealth, will be avaricious and will enjoy the property of other men.",
        zh: '太陽在摩羯座出生的人，做與身分不相稱的事，無知，經營低賤貨品，財富少，貪婪，享用別人的財產。',
      },
    ],
    [
      ['Aquarius'],
      {
        ref: 'XVIII.4',
        en: 'A person born with the Sun in sign Aquarius will engage in deeds unsuited to his rank in life, will be poor and will have no sons.',
        zh: '太陽在水瓶座出生的人，做與身分不相稱的事，貧窮，沒有兒子。',
      },
    ],
    [
      ['Pisces'],
      {
        ref: 'XVIII.4',
        en: 'A persn born with the Sun in sign Pisces will become rich by dealing in the produce of water, will be respected by women, will possess a mole or other marks in the part of body corresponding to the sign occupied by the Sun and Moon together.',
        zh: '太陽在雙魚座出生的人，靠水產買賣致富，受女性敬重；日月同座時，該星座對應的身體部位有痣或記號。',
      },
    ],
  ]),
  Mars: bySigns([
    [
      ['Aries', 'Scorpio'],
      {
        ref: 'XVIII.5',
        en: 'A person born witho Mars in sign Aries or Scorpio will be respected by the king, will be of a wandering nature, will be a commander of armies or a trader, will be rich, will have a body marked with wounds, will be a thief and will be in the enjoyment of the pleasures of the senses.',
        zh: '火星在白羊或天蠍座出生的人，受君王敬重，好四處走，當軍隊統帥或商人，富有，身上有傷痕，有偷竊之虞，享受感官之樂。',
      },
    ],
    [
      ['Taurus', 'Libra'],
      {
        ref: 'XVIII.5',
        en: 'A person born with Mars in sign Taurus or Libra will be subject to the influence of women, will not be open to the advice of friends, will be fond of the wives of other men, will be learned in the games of magic, will adorn his person, will be of a timid nature and will have a rough body.',
        zh: '火星在金牛或天秤座出生的人，容易受女性影響，聽不進朋友的勸，喜歡別人的妻子，懂魔術把戲，愛打扮，膽小，身體粗糙。',
      },
    ],
    [
      ['Gemini', 'Virgo'],
      {
        ref: 'XVIII.6',
        en: 'A person born with Mars in sign Gemini or Virgo will be of bright appearance, will have sons and no friends, will help others, will be skilled in music and fight, will be a niggard, and will be fearless and of a begging nature.',
        zh: '火星在雙子或處女座出生的人，外表光鮮，有兒子但沒朋友，會幫助別人，擅長音樂與打鬥，小氣，無所畏懼，愛向人求取。',
      },
    ],
    [
      ['Cancer'],
      {
        ref: 'XVIII.6',
        en: 'A person born with Mars in sign Cancer will be rich, will cross seas and earn wealth, will be of defective limbs and will be wicked.',
        zh: '火星在巨蟹座出生的人，富有，渡海賺錢，肢體有缺陷，心術不正。',
      },
    ],
    [
      ['Leo'],
      {
        ref: 'XVIII.7',
        en: 'A person born with Mars in sign Leo will be poor, will patiently bear afflictions, will wander in the forests, will be fearless and will have few wives and children.',
        zh: '火星在獅子座出生的人，貧窮，能忍受苦難，在森林中遊走，無所畏懼，妻兒少。',
      },
    ],
    [
      ['Sagittarius', 'Pisces'],
      {
        ref: 'XVIII.7',
        en: "A person born with Mars in sign Sagittari or Pisces will have many enemies, will be the king's minister, will be of wide-spread fame, will be fearless and will have very few children.",
        zh: '火星在射手或雙魚座出生的人，敵人多，當君王的大臣，名聲遠播，無所畏懼，子女很少。',
      },
    ],
    [
      ['Aquarius'],
      {
        ref: 'XVIII.7',
        en: 'A person born with Mars in sign Aquarius will ever suffer grief, will be poor, will wander from place to place, will be a liar, will be independent and wicked.',
        zh: '火星在水瓶座出生的人，常受憂傷，貧窮，四處遷移，說謊，獨立而心術不正。',
      },
    ],
    [
      ['Capricorn'],
      {
        ref: 'XVIII.7',
        en: 'A person born with Mars in sign Capricorn will be very rich, will have many sons and will be a king or will resemble a king.',
        zh: '火星在摩羯座出生的人，非常富有，兒子多，是君王或地位如同君王。',
      },
    ],
  ]),
  Mercury: bySigns([
    [
      ['Aries', 'Scorpio'],
      {
        ref: 'XVIII.8',
        en: 'A person born with Mercury in sign Aries or Scorpio will be fond of gambling, of running into debt and of liquor; will be an atheist, will argue against the spirit of the Sastras, will be a thief, will be poor, will have a mean wife, will be deceitful, will be a liar and will swerve from the path of rectitude.',
        zh: '水星在白羊或天蠍座出生的人，好賭、愛借債、嗜酒；不信神，與經典精神唱反調，有偷竊之虞，貧窮，妻子品行差，狡詐，說謊，偏離正道。',
      },
    ],
    [
      ['Taurus', 'Libra'],
      {
        ref: 'XVIII.8',
        en: 'A person born with Mercury in sign Taurus or Libra will be a preacher, will have many sons and wives, will ever be engaged in earning money, will be liberal in gift and will respect his preceptor.',
        zh: '水星在金牛或天秤座出生的人，當講道者，妻兒多，始終忙於賺錢，出手大方，敬重師長。',
      },
    ],
    [
      ['Gemini'],
      {
        ref: 'XVIII.9',
        en: 'A person born with Mercury in sign Gemini will be talkative, will be a liar will be learned in the sciences, in music, in dance and in painting; will be of sweet speech and will live in comfort.',
        zh: '水星在雙子座出生的人，話多，會說謊，通曉學問、音樂、舞蹈與繪畫；說話甜，生活安適。',
      },
    ],
    [
      ['Cancer'],
      {
        ref: 'XVIII.9',
        en: 'A person born with Mercury in sign Cancer will earn money by works connected with water and will be disliked by his kinsmen.',
        zh: '水星在巨蟹座出生的人，靠與水有關的工作賺錢，不受親族喜愛。',
      },
    ],
    [
      ['Leo'],
      {
        ref: 'XVIII.10',
        en: 'A person born with Mercury in sign Leo will be disliked by women, will be poor, will have neither comfort nor sons, will wander from place to place, will be ignorant, will be fond of women and will suffer disgrace.',
        zh: '水星在獅子座出生的人，不受女性喜愛，貧窮，既無安適也無兒子，四處遷移，無知，好色，會蒙受羞辱。',
      },
    ],
    [
      ['Virgo'],
      {
        ref: 'XVIII.10',
        en: 'A person born with Mercury in sign Virgo will be liberal in gift, will be learned, will possess many virtues, will live in comfort, will be of a patient nature, will be ingenious and fearless.',
        zh: '水星在處女座出生的人，出手大方，有學問，美德多，生活安適，有耐心，聰明靈巧又無所畏懼。',
      },
    ],
    [
      ['Capricorn', 'Aquarius'],
      {
        ref: 'XVIII.11',
        en: 'A person born with Mercury in sign Capricorn or Aquarius will work for other men, will be poor, will be a sculptor, will run into debts and will work for no fees.',
        zh: '水星在摩羯或水瓶座出生的人，替別人工作，貧窮，當雕刻匠，負債，做事沒有報酬。',
      },
    ],
    [
      ['Sagittarius'],
      {
        ref: 'XVIII.11',
        en: 'A person born with Mercury in sign Sagittari will be respected by kings, will be learned in sciences and in laws.',
        zh: '水星在射手座出生的人，受君王敬重，通曉學問與法律。',
      },
    ],
    [
      ['Pisces'],
      {
        ref: 'XVIII.11',
        en: 'A person born with Mercury in sign Pisces will be skilled in befriending other men, will readily discover the views of other people, and will be learned in the handicraft of men of low castes.',
        zh: '水星在雙魚座出生的人，善於結交朋友，很快看穿別人的想法，熟悉低種姓的手藝。',
      },
    ],
  ]),
  Jupiter: bySigns([
    [
      ['Aries', 'Scorpio'],
      {
        ref: 'XVIII.12',
        en: 'A person born with Jupiter in sign Aries or Scorpio will be a commander of armies, will be very rich, will have many wives and children, will be liberal in gift, will have good servants, will be of a patient nature, and of bright appearance, will be happy with his wife and will be of great fame.',
        zh: '木星在白羊或天蠍座出生的人，當軍隊統帥，非常富有，妻兒多，出手大方，有好的僕從，有耐心，外表光鮮，夫妻和樂，聲名顯赫。',
      },
    ],
    [
      ['Taurus', 'Libra'],
      {
        ref: 'XVIII.12',
        en: 'A person born with Jupiter in sign Taurus or Libra will be free from diseases, will live in comfort, will be rich, will have friends and sons, will be liberal in gift and will be liked by all.',
        zh: '木星在金牛或天秤座出生的人，少病，生活安適，富有，有朋友和兒子，出手大方，人人喜愛。',
      },
    ],
    [
      ['Gemini', 'Virgo'],
      {
        ref: 'XVIII.12',
        en: 'A person born with Jupiter in sign Gemini or Virgo will have many clothes, houses, servants, sons and friends, will be a minister and will live in comfort.',
        zh: '木星在雙子或處女座出生的人，衣服、房屋、僕從、兒子和朋友都多，當大臣，生活安適。',
      },
    ],
    [
      ['Cancer'],
      {
        ref: 'XVIII.13',
        en: 'A person born with Jupiter in sign Cancer will be possessed of gems, sons, wealth, wives, influence, intelligence and comfort.',
        zh: '木星在巨蟹座出生的人，擁有珠寶、兒子、財富、妻子、影響力、智慧與安適。',
      },
    ],
    [
      ['Leo'],
      {
        ref: 'XVIII.13',
        en: 'A person born with Jupiter in sign Leo will be all that has been said in the case of a person born with Jupiter in Cancer and will besides be a commander of armies.',
        zh: '木星在獅子座出生的人，具備木星在巨蟹座的一切，此外還會當軍隊統帥。',
      },
    ],
    [
      ['Sagittarius', 'Pisces'],
      {
        ref: 'XVIII.13',
        en: 'A person born with Jupiter in sign Sagittari or Pisces will be the ruler of a province or a minister under a king or the commander of armies or will be very rich.',
        zh: '木星在射手或雙魚座出生的人，會是一省的統治者、君王手下的大臣、軍隊統帥，或非常富有。',
      },
    ],
    [
      ['Aquarius'],
      {
        ref: 'XVIII.13',
        en: 'A person born with Jupiter in sign Aquarius will be all that has been said in the case of a person born with the Moon in sign Cancer.',
        zh: '木星在水瓶座出生的人，具備「月亮在巨蟹座」所述的一切（原譯文如此；梵文本一般理解為「木星在巨蟹座」）。',
      },
    ],
    [
      ['Capricorn'],
      {
        ref: 'XVIII.13',
        en: 'A person born with Jupiter in sign Capricorn will do deeds disgraceful to his rank in life, will possess very little wealth and will be afflicted with grief.',
        zh: '木星在摩羯座出生的人，做有辱身分的事，財富很少，受憂傷所苦。',
      },
    ],
  ]),
  Venus: bySigns([
    [
      ['Aries', 'Scorpio'],
      {
        ref: 'XVIII.14',
        en: 'A person born with Venus in sign Aries or Scorpio will be fond of the wives of other men, will lose his property through their influence and will bring disgrace on his family.',
        zh: '金星在白羊或天蠍座出生的人，喜歡別人的妻子，因她們而失去財產，使家族蒙羞。',
      },
    ],
    [
      ['Taurus', 'Libra'],
      {
        ref: 'XVIII.14',
        en: 'A person born with Venus in sign Taurus or Libra will acquire wealth by his own powers, will be liked by the king, will be an important person among his kinsmen, will be a man of fame and will be fearless.',
        zh: '金星在金牛或天秤座出生的人，靠自己的能力致富，受君王喜愛，是親族中的重要人物，有名聲，無所畏懼。',
      },
    ],
    [
      ['Gemini'],
      {
        ref: 'XVIII.15',
        en: 'A person born with Venus in sign Gemini will do the work of a king, will be rich and learned in music.',
        zh: '金星在雙子座出生的人，替君王辦事，富有，通曉音樂。',
      },
    ],
    [
      ['Virgo'],
      {
        ref: 'XVIII.15',
        en: 'A person born with Venus in sign Virgo, will engage in hard work.',
        zh: '金星在處女座出生的人，從事辛苦的工作。',
      },
    ],
    [
      ['Capricorn', 'Aquarius'],
      {
        ref: 'XVIII.15',
        en: 'A person born with Venus in sign Capricorn or Aqurius will be liked by all, will be subject to the influence of women and will be fond of bad women.',
        zh: '金星在摩羯或水瓶座出生的人，人人喜愛，容易受女性影響，喜歡品行不好的女人。',
      },
    ],
    [
      ['Cancer'],
      {
        ref: 'XVIII.16',
        en: 'A person born with Venus in sign Cancer will have two wives, will be a beggar, will be timid and haughty and will suffer grief.',
        zh: '金星在巨蟹座出生的人，有兩個妻子，像乞討者般求取，膽小又高傲，受憂傷所苦。',
      },
    ],
    [
      ['Leo'],
      {
        ref: 'XVIII.16',
        en: 'A person born with Venus in sign Leo will acquire money through women, will have an excellent wife and very few sons.',
        zh: '金星在獅子座出生的人，透過女性得財，妻子很好，兒子很少。',
      },
    ],
    [
      ['Sagittarius'],
      {
        ref: 'XVIII.16',
        en: 'A person born with Venus in sign Sagittari will be possessed of excellent qualities and will be rich.',
        zh: '金星在射手座出生的人，品格優秀，富有。',
      },
    ],
    [
      ['Pisces'],
      {
        ref: 'XVIII.16',
        en: 'A person born with Venus in sign Pisces will be learned, will be a man of authority, will be rich, will be respected by the king and will be liked by all.',
        zh: '金星在雙魚座出生的人，有學問，有權威，富有，受君王敬重，人人喜愛。',
      },
    ],
  ]),
  Saturn: bySigns([
    [
      ['Aries'],
      {
        ref: 'XVIII.17',
        en: 'A person born with Saturn in sign Aries will be a fool, will wander from place to place, will be a fop and will be separated from his friends.',
        zh: '土星在白羊座出生的人，愚鈍，四處遷移，愛裝扮炫耀，與朋友分離。',
      },
    ],
    [
      ['Scorpio'],
      {
        ref: 'XVIII.17',
        en: 'A person born with Saturn in sign Scorpio will suffer imprisonment, will receive blows, will be indifferent to work and will be merciless.',
        zh: '土星在天蠍座出生的人，會遭監禁、挨打，對工作漠不關心，無情。',
      },
    ],
    [
      ['Gemini', 'Virgo'],
      {
        ref: 'XVIII.17',
        en: 'A person born with Saturn in sign Gemini or Virgo will be shameless, will suffer grief, will be poor, will have no sons, will be a bad painter, will be a constable and will be a chief officer.',
        zh: '土星在雙子或處女座出生的人，不知羞恥，受憂傷所苦，貧窮，沒有兒子，畫技拙劣，當差役，也會當主管官員。',
      },
    ],
    [
      ['Taurus'],
      {
        ref: 'XVIII.18',
        en: 'A person born with Saturn in sign Taurus will be fond of women of low caste, will possess small wealth and will have several wives.',
        zh: '土星在金牛座出生的人，喜歡低種姓的女性，財富少，有好幾個妻子。',
      },
    ],
    [
      ['Libra'],
      {
        ref: 'XVIII.18',
        en: 'A person born with Saturn in sign Libra, will be the chief of a party of men in a town or in an army or in a village and will be rich.',
        zh: '土星在天秤座出生的人，在城鎮、軍隊或村落中當一群人的首領，富有。',
      },
    ],
    [
      ['Cancer'],
      {
        ref: 'XVIII.18',
        en: 'A person born with Saturn in sign Cancer will be poor, will have very few teeth, will be separated from his mother and will have no sons.',
        zh: '土星在巨蟹座出生的人，貧窮，牙齒很少，與母親分離，沒有兒子。',
      },
    ],
    [
      ['Leo'],
      {
        ref: 'XVIII.18',
        en: 'A person born with Saturn in sign Leo will not be deserving of respect, will suffer grief, will have no sons and will carry burdens.',
        zh: '土星在獅子座出生的人，不受尊重，受憂傷所苦，沒有兒子，要扛重擔。',
      },
    ],
    [
      ['Sagittarius', 'Pisces'],
      {
        ref: 'XVIII.19',
        en: "A person born with Saturn in sign Sagittari or Pisces will die an excellent death, will be a faithful officer in the king's palace, will have good sons and a good wife, will be wealthy, will be the chief man in a town, in an army or in a village.",
        zh: '土星在射手或雙魚座出生的人，善終，是王宮中忠誠的官員，有好兒子和好妻子，富有，是城鎮、軍隊或村落的首領。',
      },
    ],
    [
      ['Capricorn', 'Aquarius'],
      {
        ref: 'XVIII.19',
        en: 'A person born with Saturn in sign Capricorn or Aquarius will enjoy the wives and property of other men, will be the head of a town, a village or an army, will have weak eyes, will be dirty, will be indifferent to bathing, will have a permanent wealth and authority and will enjoy the porperty acquired by him.',
        zh: '土星在摩羯或水瓶座出生的人，享用別人的妻子與財產，是城鎮、村落或軍隊的首長，視力弱，不愛乾淨、不在乎洗澡，財富與權威長久，享用自己掙得的財產。',
      },
    ],
  ]),
}

// ── Chap. XX：諸星所在宮位（自上升起算）──────────────────────────────

function t(ref: string, en: string, zh: string): BJText {
  return { ref, en, zh }
}

const SUN_HOUSE: readonly BJText[] = [
  t(
    'XX.1',
    'If at the time of birth of a person, the sun occupy the ascendant, the person will be fond of fight, slow at work, without sight and without mercy; but if Aries be the rising sign and the Sun occupy it the person will be rich and afflicted with diseases of the eye; if Leo be the rising sign and the Sun occupy it, he will be blind at night; if Libra be the rising sign and the sun occupy it, the person will be blind and poor; if Cancer be the rising sign and the Sun occupy it, he will have a mote in his eye.',
    '太陽在第一宮（上升）的人，好鬥、做事慢、視力差、無情；若上升白羊，則富有但有眼疾；上升獅子，則夜盲；上升天秤，則失明且貧窮；上升巨蟹，則眼中有翳。',
  ),
  t(
    'XX.1',
    'If the Sun occupy the 2nd house from the ascendant, the person will be greatly rich, will have his wealth carried away by the king and will suffer from diseases in the face.',
    '太陽在第二宮的人，非常富有，但財富會被君王（官方）拿走，臉部易有疾病。',
  ),
  t(
    'XX.2',
    'If at the time of birth, the Sun occupy the 3rd house from the ascendant, the person will be intelligent and powerful',
    '太陽在第三宮的人，聰明有力量。',
  ),
  t(
    'XX.2',
    'if he occupy the 4th house, the person will be afflicted with grief and mental sufferings',
    '太陽在第四宮的人，受憂傷與心理痛苦所困。',
  ),
  t('XX.2', 'if he occupy the 5th house, he will have no sons and will be poor', '太陽在第五宮的人，沒有兒子，貧窮。'),
  t(
    'XX.2',
    'if he occupy the 6th house, the person will be powerful and be subjugated by his enemy',
    '太陽在第六宮的人，有力量，卻會被敵人壓制。',
  ),
  t(
    'XX.3',
    'If at the time of birth of a person the Sun occupy the 7th house from the ascendant, the person will suffer digrace at the hands of women',
    '太陽在第七宮的人，會因女性而蒙受羞辱。',
  ),
  t(
    'XX.3',
    'if he occupy the 8th house, the person will have very few sons and will become blind',
    '太陽在第八宮的人，兒子很少，視力會衰退以致失明。',
  ),
  t('XX.3', 'if he occupy the 9th house, the person will have sons wealth and comfort', '太陽在第九宮的人，有兒子、財富與安適。'),
  t(
    'XX.3',
    'if he occupy the 10th house, the person will live in comfort and will be powerful',
    '太陽在第十宮的人，生活安適且有權勢。',
  ),
  t('XX.3', 'if he occupy the 11th house the person will be very rich', '太陽在第十一宮的人，非常富有。'),
  t('XX.3', 'if he occupy the 12th house he will become an apostate.', '太陽在第十二宮的人，會背離信仰。'),
]

const MOON_HOUSE: readonly BJText[] = [
  t(
    'XX.4',
    'If at the time of birth of a person the Moon occupy the ascendant such person will become dumb or mad or an idiot or blind or deaf; he will do mean deeds or will become a slave; if the rising sign occupied by the Moon be Cancer, Aries or Taurus the person will be rich, will have many sons and will be wealthy respectively.',
    '月亮在第一宮（上升）的人，可能啞、瘋、癡、盲或聾；做低賤的事或為人奴僕；但若上升為巨蟹、白羊、金牛，則分別主富有、多子、多財。',
  ),
  t(
    'XX.4',
    'If the Moon occuppy the 2nd house from the ascendant, the person will be a man of a large family.',
    '月亮在第二宮的人，家族人口多。',
  ),
  t('XX.4', 'If she occupy the 3rd house, he will delight in torturing animals.', '月亮在第三宮的人，以折磨動物為樂。'),
  t(
    'XX.4',
    'If she occupy the 4th or the 5th house, he will be in the full enjoyment of what the houses signify.',
    '月亮在第四或第五宮的人，能充分享有該宮所主的事物。',
  ),
  t(
    'XX.4',
    'If she occupy the 4th or the 5th house, he will be in the full enjoyment of what the houses signify.',
    '月亮在第四或第五宮的人，能充分享有該宮所主的事物。',
  ),
  t(
    'XX.4',
    'If she occupy the 6th house, the person from will be of soft body, will have a dull appetite will be sparing in sexual union, will be cruel and will be slow at work.',
    '月亮在第六宮的人，身體柔弱，食慾差，性事節制，殘忍，做事慢。',
  ),
  t(
    'XX.5',
    'If at the time of birth the Moon occupy the 7th house from the ascendant, the person will be jealous of the prosperity of other men and will be lustful.',
    '月亮在第七宮的人，嫉妒別人發達，好色。',
  ),
  t(
    'XX.5',
    'If she occupy the 8th house, the person will be fiickleminded and will be afflicted with diseases.',
    '月亮在第八宮的人，心性不定，多病。',
  ),
  t(
    'XX.5',
    'If she occupy the 9th house the person will be liked by all and will have sons, kinsmen and wealth.',
    '月亮在第九宮的人，人人喜愛，有兒子、親族與財富。',
  ),
  t(
    'XX.5',
    'If she occupy the 10th house, he will be successful in all places, will be virtuous, wealthy, intelligent and valorous.',
    '月亮在第十宮的人，到哪裡都成功，有德行、富有、聰明又勇敢。',
  ),
  t(
    'XX.5',
    'If she occupy the 11th house, the person will be famous and will gain wealth and the like',
    '月亮在第十一宮的人，有名聲，會得到財富之類的收穫。',
  ),
  t(
    'XX.5',
    'and if she occupy the 12th house from the ascendant, the person will be wicked and of defective limbs.',
    '月亮在第十二宮的人，心術不正，肢體有缺陷。',
  ),
]

const MARS_OWN: Partial<Record<number, BJText>> = {
  1: t('XX.6', 'If at the time of birth of a person Mars occupy the ascendant, such person will possess a wounded body', '火星在第一宮的人，身上有傷。'),
  2: t('XX.6', 'if he occupy the 2nd house, the person will eat low meals', '火星在第二宮的人，吃粗劣的飯食。'),
  9: t('XX.6', 'if he occupy the 9th house, the person will be a sinner', '火星在第九宮的人，會犯過失、行不義。'),
}
const MARS_REST = t(
  'XX.6',
  'and if he occupy the remaining houses he will produce the same effects as the Sun in those places.',
  '火星在其餘各宮，效應與太陽在該宮相同。',
)

const MERCURY_OWN: Partial<Record<number, BJText>> = {
  1: t('XX.6', 'Again, if at the time of birth of a person Mercury occupy the ascendant such person will be learned.', '水星在第一宮的人，有學問。'),
  2: t('XX.6', 'If he occupy the 2nd house, the person will be wealthy.', '水星在第二宮的人，富有。'),
  3: t('XX.6', 'If he occupy the 3rd house the person will be wicked.', '水星在第三宮的人，心術不正。'),
  4: t('XX.6', 'If he occupy the 4th house, the person will be learned.', '水星在第四宮的人，有學問。'),
  5: t('XX.6', 'If he occupy the 5th house, he will be a minister under a king', '水星在第五宮的人，在君王手下當大臣。'),
  6: t('XX.6', 'if he occupy the 6th house, he will have no enemies.', '水星在第六宮的人，沒有敵人。'),
  7: t('XX.6', 'If he occupy the 7th house, he will possess a knowledge of law.', '水星在第七宮的人，懂得法律。'),
  8: t('XX.6', 'If he occupy the 8th house, the person will be renowned for his virtues.', '水星在第八宮的人，以美德聞名。'),
}
const MERCURY_REST = t(
  'XX.6',
  'If he occupy the 9th, 10th, 11th and 12th houses he will produce the same effects as the Sun in those places.',
  '水星在第九至第十二宮，效應與太陽在該宮相同。',
)

const JUPITER_ALL = t(
  'XX.7',
  'If at the time of birth of a person Jupiter occupy the 12 signs from the ascendant, such person will respectively be learned, of good speech, a niggard, will live in comfort, will be intelligent, will have no enemies, will possess qualities superior to those of his father, will do deeds unsuited to his rank in life, will be a devotee, will be possessed of wealth, will be full of gain and will do fearful deeds.',
  '木星依序在第一至第十二宮的人，分別是：有學問、口才好、小氣、生活安適、聰明、沒有敵人、品格勝過父親、做與身分不相稱的事、虔誠修行、擁有財富、收穫豐盛、做可怕的事。',
)

const VENUS_OWN: Partial<Record<number, BJText>> = {
  1: t(
    'XX.8',
    'If at the time of birth of a person Venus occupy the ascendant, such person will be skilled in acts of love and will live in great comfort',
    '金星在第一宮的人，精於情愛，生活非常安適。',
  ),
  5: t('XX.8', 'if Venus occupy the 5th house the person will live in comfort', '金星在第五宮的人，生活安適。'),
  7: t('XX.8', 'if Venus occupy the 7th house, the person will be fond of quarrels and of sexual union', '金星在第七宮的人，愛爭吵，也好性愛。'),
}
const VENUS_REST = t(
  'XX.8',
  'and if he occupy the remaining houses the effects will be the same as those of Jupiter in those places; but if Venus occupy sign Pisces at the time of birth the person will become rich.',
  '金星在其餘各宮，效應與木星在該宮相同；但金星若落雙魚座，此人會致富。',
)

const SATURN_ASC = t(
  'XX.9',
  'If at the time of birth of a person Saturn occupy the ascendant, such person will be poor, will be afflicted with diseases and sexual passion, will be dirty, will suffer much from diseases while young, and will be of indinstinct speech. But if the ascendant, occupied by Saturn, be Libra, Sagittari, Capricorn, Aquarius or Pisces, the person will be as happy as a king, will rule over a village or a town, will be learned and will possess fine limbs.',
  '土星在第一宮的人，貧窮，受疾病與情慾所苦，不愛乾淨，年少多病，說話含糊。但若上升為天秤、射手、摩羯、水瓶或雙魚，則快樂如君王，治理村鎮，有學問，四肢健美。',
)
const SATURN_REST = t(
  'XX.9',
  'But if Saturn occupy any of the other houses (from the 2nd to the 12th) the effects will be the same as those of the Sun in the same places.',
  '土星在第二至第十二宮，效應與太陽在該宮相同。',
)

/** 第 n 宮（1–12）的斷語；「同太陽／同木星」者回傳 [轉引規則, 被轉引的原文]。 */
function viaRule(own: Partial<Record<number, BJText>>, rest: BJText, base: readonly BJText[], n: number): BJText[] {
  const o = own[n]
  return o ? [o] : [rest, base[n - 1]]
}

const HOUSES = Array.from({ length: 12 }, (_, i) => i + 1)

/** Chap. XX：HOUSE_TEXT[planet][n-1] 為該星在第 n 宮的斷語（一到兩段原文）。 */
export const HOUSE_TEXT: Record<BJPlanet, readonly (readonly BJText[])[]> = {
  Sun: SUN_HOUSE.map((x) => [x]),
  Moon: MOON_HOUSE.map((x) => [x]),
  Mars: HOUSES.map((n) => viaRule(MARS_OWN, MARS_REST, SUN_HOUSE, n)),
  Mercury: HOUSES.map((n) => viaRule(MERCURY_OWN, MERCURY_REST, SUN_HOUSE, n)),
  Jupiter: HOUSES.map(() => [JUPITER_ALL]),
  Venus: HOUSES.map((n) => (VENUS_OWN[n] ? [VENUS_OWN[n]] : [VENUS_REST, JUPITER_ALL])),
  Saturn: HOUSES.map((n) => (n === 1 ? [SATURN_ASC] : [SATURN_REST, SUN_HOUSE[n - 1]])),
}

/** Chap. VIII st. 12–18：各星大運（dasa）期間的吉凶事項；每節含 benefic 與 malefic 兩段。 */
export const DASA_TEXT: Record<BJPlanet, BJText> = {
  Sun: t(
    'VIII.12',
    'In the benefic dasa period of the Sun, a person will acquire wealth by dealing in perfumes, nails, tusks of elephants and the like animals, in tiger skin and the like, in gold, by means of roads, by the king and by battle. He will become cruel, courageous, persevering, renowned and valorous. In the malefic dasa period of the Sun, he will get into trouble through his wife, son, money, enemy, weapons, fire or the king, and he will become liberal in gifts and addicted to sinful deeds; he will quarrel with his servants and will become afflicted in mind and suffer from chest pain and the like diseases.',
    '太陽大運若為吉：靠香料、指甲、象牙之類、虎皮之類、黃金、道路、君王（官方）與戰事得財；變得剛硬、勇敢、堅毅、有名聲、英勇。若為凶：因妻、子、錢財、敵人、兵器、火或君王（官方）惹上麻煩；花錢大方卻沉迷不當之事；與部屬爭吵，心中苦悶，有胸痛之類的病。',
  ),
  Moon: t(
    'VIII.13',
    'In the benefic dasa period of the Moon, the person will derive benefits by dealing in or by means of the mantras, the Brahmins, the productions of sugar-cane, milk, ghee, and the like, cloth, flower, play, sesamum seed, and food; he will respect virtuous Brahmins and the Devas; he will get daughters and will acquire an increase of wisdom, wealth and renown. In the malefic dasa period of the Moon, the person will indulge in sleep and idleness, will lose his wisdom, wealth and renown and will quarrel with powerful men and with kinsmen.',
    '月亮大運若為吉：透過咒語、婆羅門、甘蔗製品、牛奶、酥油之類、布、花、娛樂、芝麻與食物得益；敬重有德之人與神明；得女兒，智慧、財富、名聲都增加。若為凶：貪睡懶散，智慧、財富、名聲減損，與有權勢的人和親族爭吵。',
  ),
  Mars: t(
    'VIII.14',
    'In the benefic dasa period of Mars the person will fight with his enemies, will acquire wealth through his brother, the king, lands, woollen goods and goats. In the malefic dasa period of Mars, the person will hate his sons, friends, wife, brothers, learned men and preceptors; he will suffer from diseases caused by or connected with thirst, blood, fever, bile, loss of limbs or sexual intercourse with other women. He will associate with men doing wicked deeds; he will become vicious, harsh in speech and cruel.',
    '火星大運若為吉：與敵人交鋒，透過兄弟、君王（官方）、土地、羊毛製品與羊得財。若為凶：厭惡兒子、朋友、妻子、兄弟、學者與師長；受與口渴、血、發燒、膽汁、肢體損傷或婚外性行為相關的疾病所苦；與做壞事的人往來，變得惡劣、說話刻薄、殘忍。',
  ),
  Mercury: t(
    'VIII.15',
    'In the benefic dasa period of Mercury the person will acquire wealth by doing acts of message and through friends, preceptors and Brahmins. He will attain renown among learned men. He will become famous and will get brass and the like mixed metals, gold, horns, lands, popularity, comfort and ease. He will ridicule others and will serve under other men. He will get an increase of wisdom and successfully do deeds of virtue. In the malefic dasa period of Mercury the person will become harsh in his speech and will suffer from grief, imprisonment, pain of mind and diseases arising from an affection of the three dhatus — vata (the air), pitta (bile), and sleshma (phlegm.)',
    '水星大運若為吉：靠傳訊、使者之事，以及朋友、師長、婆羅門得財；在學者間得名聲，出名，得到黃銅等合金、黃金、角製品、土地、人望、安適與輕鬆；會嘲諷別人，也會在他人手下任事；智慧增長，順利行善。若為凶：說話刻薄，受憂傷、監禁、心痛，以及風、膽、痰三種體質失調引起的疾病所苦。',
  ),
  Jupiter: t(
    'VIII.16',
    'In the benefic dasa period of Jupiter, the person will acquire wealth by acts of worship, by his learning, valor, ingenuity, bright personal appearance, military fame, mantras, the king and the Vedas. He will have an increase of gold, horses, precious stones and elephants and will acquire the friendship of good kings. In the malefic dasa period of Jupiter, the person will learn things requiring much ingenuity, will suffer from foot journey and pain in the ear and will quarrel with wicked men.',
    '木星大運若為吉：靠祭祀、學問、勇氣、巧思、好儀表、軍功、咒語、君王（官方）與吠陀經典得財；黃金、馬匹、寶石、大象增加，結交賢明的君王。若為凶：要學需要大量巧思的東西，受奔波徒步與耳痛之苦，與壞人爭吵。',
  ),
  Venus: t(
    'VIII.17',
    'In the benefic dasa period of Venus, the person will enjoy sweet music, various pleasures, perfumes, sumptuous meals, alcohol, fine cloths, women and precious stones. He will be of fine appearance, valorous, and will enjoy every substance, provoking sexual passion, will become learned in the Sastras, will obtain the object of his desire, will acquire friends, will become skilled in trade and in agriculture, and will get hidden treasures and wealth. In the malefic dasa period of Venus, the person will quarrel with crowds of people, with the king, hunters and wicked men and he will suffer much from his own friends.',
    '金星大運若為吉：享受美妙音樂、各種樂趣、香氛、豐盛飯食、酒、華服、女性與寶石；儀表出眾、英勇，享用一切催情之物；通曉經典，得償所願，結交朋友，擅長買賣與農事，得到隱藏的寶藏與財富。若為凶：與群眾、君王（官方）、獵人和壞人爭吵，深受自己朋友之害。',
  ),
  Saturn: t(
    'VIII.18',
    'In the benefic dasa period of Saturn the person will get asses, camels, birds, buffaloes and old women, will rule over hamlets, villages or towns, and will thereby become renowned and will get grain of inferior quality. In the malefic dasa period of Saturn the person will suffer from phlegmatic and windy complaints; will be jealous, angry, distracted in mind, dirty, exposed to danger, idle, suffer from grief, and be much troubled. His servants, sons, daughters and wife will exercise authority over him and he will suffer from defective organs.',
    '土星大運若為吉：得到驢、駱駝、禽鳥、水牛與年長女性（僕役），治理小村、村莊或城鎮，因此有名聲，得到次等穀物。若為凶：受痰濕與風症所苦；嫉妒、易怒、心神渙散、不潔、身陷險境、懶散、憂傷、諸事煩擾；僕人、子女與妻子反過來支配他，器官有缺損。',
  ),
}

/** Chap. VIII st. 5（節錄）：大運主星入旺為 Poorna（主興旺），落陷為 Rikta（主空乏）。 */
export const DASA_STRENGTH_RULE: BJText = t(
  'VIII.5',
  'The dasa period of the most powerful planet occupying the exaltation degree of its exaltation sign is known as Sampoorna. The dasa period of a weak planet occupying the depression degree of its depression sign is known as Rikta.',
  '最有力的行星位於入旺星座的入旺度數，其大運稱為 Sampoorna（圓滿）；虛弱的行星位於落陷星座的落陷度數，其大運稱為 Rikta（空乏）。',
)
