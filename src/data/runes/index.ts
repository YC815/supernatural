/**
 * Elder Futhark 24 符文與《盎格魯-撒克遜符文詩》（Old English Rune Poem）。
 * 出處：Bruce Dickins, Runic and Heroic Poems of the Old Teutonic Peoples（Cambridge UP, 1915），
 *   古英語原文與 Dickins 英譯，取自 https://en.wikisource.org/wiki/Rune_poems
 *   （原書 https://archive.org/details/runicandheroicpo00dickuoft）。
 * 版本：1915 年版；僅取詩中與 Elder Futhark 24 符文對應的前 24 節（Ac、Æsc、Yr、Ior、Ear 為盎格魯-撒克遜新增，不收）。
 * 授權：公有領域（1915 年出版）。
 * 對應：OE 符文名 → Elder Futhark 名（Feoh=fehu、Ur=uruz、Thorn=thurisaz、Os=ansuz、Rad=raidho、Cen=kenaz、Gyfu=gebo、
 *   Wynn=wunjo、Haegl=hagalaz、Nyd=nauthiz、Is=isa、Ger=jera、Eoh=eihwaz、Peordh=perthro、Eolh=algiz、Sigel=sowilo、
 *   Tir=tiwaz、Beorc=berkano、Eh=ehwaz、Mann=mannaz、Lagu=laguz、Ing=ingwaz、Ethel=othala、Dæg=dagaz）。
 * 逆位（merkstave）無公有領域原典依據，本資料不含逆位條文。
 */
export interface RuneEntry {
  /** Elder Futhark 名（小寫），同時是 Fact id 的鍵 */
  id: string
  glyph: string
  /** 詩中的古英語符文名（Dickins 拼法） */
  oeName: string
  /** 古英語原文，逐行 */
  oe: readonly string[]
  /** Dickins 英譯，逐行 */
  en: readonly string[]
}

export const RUNES_META = {
  title: 'The Old English Rune Poem',
  source: 'Bruce Dickins, Runic and Heroic Poems of the Old Teutonic Peoples (1915); https://en.wikisource.org/wiki/Rune_poems',
  license: '公有領域',
} as const

export const RUNES: readonly RuneEntry[] = [
  {
    id: "fehu",
    glyph: "ᚠ",
    oeName: "Feoh",
    oe: ["Feoh byþ frofur fira gehwylcum;", "sceal ðeah manna gehwylc miclun hyt dælan", "gif he wile for drihtne domes hleotan."],
    en: ["Wealth is a comfort to all men;", "yet must every man bestow it freely,", "if he wish to gain honour in the sight of the Lord."],
  },
  {
    id: "uruz",
    glyph: "ᚢ",
    oeName: "Ur",
    oe: ["Ur byþ anmod ond oferhyrned,", "felafrecne deor, feohteþ mid hornum", "mære morstapa; þæt is modig wuht."],
    en: ["The aurochs is proud and has great horns;", "it is a very savage beast and fights with its horns;", "a great ranger of the moors, it is a creature of mettle."],
  },
  {
    id: "thurisaz",
    glyph: "ᚦ",
    oeName: "Thorn",
    oe: ["Ðorn byþ ðearle scearp; ðegna gehwylcum", "anfeng ys yfyl, ungemetum reþe", "manna gehwelcum, ðe him mid resteð."],
    en: ["The thorn is exceedingly sharp,", "an evil thing for any knight to touch,", "uncommonly severe on all who sit among them."],
  },
  {
    id: "ansuz",
    glyph: "ᚨ",
    oeName: "Os",
    oe: ["Os byþ ordfruma ælere spræce,", "wisdomes wraþu ond witena frofur", "and eorla gehwam eadnys ond tohiht."],
    en: ["The mouth is the source of all language,", "a pillar of wisdom and a comfort to wise men,", "a blessing and a joy to every knight."],
  },
  {
    id: "raidho",
    glyph: "ᚱ",
    oeName: "Rad",
    oe: ["Rad byþ on recyde rinca gehwylcum", "sefte ond swiþhwæt, ðamðe sitteþ on ufan", "meare mægenheardum ofer milpaþas."],
    en: ["Riding seems easy to every warrior while he is indoors", "and very courageous to him who traverses the high-roads", "on the back of a stout horse."],
  },
  {
    id: "kenaz",
    glyph: "ᚲ",
    oeName: "Cen",
    oe: ["Cen byþ cwicera gehwam, cuþ on fyre", "blac ond beorhtlic, byrneþ oftust", "ðær hi æþelingas inne restaþ."],
    en: ["The torch is known to every living man by its pale, bright flame;", "it always burns where princes sit within."],
  },
  {
    id: "gebo",
    glyph: "ᚷ",
    oeName: "Gyfu",
    oe: ["Gyfu gumena byþ gleng and herenys,", "wraþu and wyrþscype and wræcna gehwam", "ar and ætwist, ðe byþ oþra leas."],
    en: ["Generosity brings credit and honour, which support one's dignity;", "it furnishes help and subsistence", "to all broken men who are devoid of aught else."],
  },
  {
    id: "wunjo",
    glyph: "ᚹ",
    oeName: "Wynn",
    oe: ["Wenne bruceþ, ðe can weana lyt", "sares and sorge and him sylfa hæfþ", "blæd and blysse and eac byrga geniht."],
    en: ["Bliss he enjoys who knows not suffering, sorrow nor anxiety,", "and has prosperity and happiness and a good enough house."],
  },
  {
    id: "hagalaz",
    glyph: "ᚺ",
    oeName: "Haegl",
    oe: ["Hægl byþ hwitust corna; hwyrft hit of heofones lyfte,", "wealcaþ hit windes scura; weorþeþ hit to wætere syððan."],
    en: ["Hail is the whitest of grain;", "it is whirled from the vault of heaven", "and is tossed about by gusts of wind", "and then it melts into water."],
  },
  {
    id: "nauthiz",
    glyph: "ᚾ",
    oeName: "Nyd",
    oe: ["Nyd byþ nearu on breostan; weorþeþ hi þeah oft niþa bearnum", "to helpe and to hæle gehwæþre, gif hi his hlystaþ æror."],
    en: ["Trouble is oppressive to the heart;", "yet often it proves a source of help and salvation", "to the children of men, to everyone who heeds it betimes."],
  },
  {
    id: "isa",
    glyph: "ᛁ",
    oeName: "Is",
    oe: ["Is byþ ofereald, ungemetum slidor,", "glisnaþ glæshluttur gimmum gelicust,", "flor forste geworuht, fæger ansyne."],
    en: ["Ice is very cold and immeasurably slippery;", "it glistens as clear as glass and most like to gems;", "it is a floor wrought by the frost, fair to look upon."],
  },
  {
    id: "jera",
    glyph: "ᛃ",
    oeName: "Ger",
    oe: ["Ger byþ gumena hiht, ðonne God læteþ,", "halig heofones cyning, hrusan syllan", "beorhte bleda beornum ond ðearfum."],
    en: ["Summer is a joy to men, when God, the holy King of Heaven,", "suffers the earth to bring forth shining fruits", "for rich and poor alike."],
  },
  {
    id: "eihwaz",
    glyph: "ᛇ",
    oeName: "Eoh",
    oe: ["Eoh byþ utan unsmeþe treow,", "heard hrusan fæst, hyrde fyres,", "wyrtrumun underwreþyd, wyn on eþle."],
    en: ["The yew is a tree with rough bark,", "hard and fast in the earth, supported by its roots,", "a guardian of flame and a joy upon an estate."],
  },
  {
    id: "perthro",
    glyph: "ᛈ",
    oeName: "Peordh",
    oe: ["Peorð byþ symble plega and hlehter", "wlancum [on middum], ðar wigan sittaþ", "on beorsele bliþe ætsomne."],
    en: ["Peorth is a source of recreation and amusement to the great,", "where warriors sit blithely together in the banqueting-hall."],
  },
  {
    id: "algiz",
    glyph: "ᛉ",
    oeName: "Eolh",
    oe: ["Eolh-secg eard hæfþ oftust on fenne", "wexeð on wature, wundaþ grimme,", "blode breneð beorna gehwylcne", "ðe him ænigne onfeng gedeþ."],
    en: ["The Eolh-sedge is mostly to be found in a marsh;", "it grows in the water and makes a ghastly wound,", "covering with blood every warrior who touches it."],
  },
  {
    id: "sowilo",
    glyph: "ᛊ",
    oeName: "Sigel",
    oe: ["Sigel semannum symble biþ on hihte,", "ðonne hi hine feriaþ ofer fisces beþ,", "oþ hi brimhengest bringeþ to lande."],
    en: ["The sun is ever a joy in the hopes of seafarers", "when they journey away over the fishes' bath,", "until the courser of the deep bears them to land."],
  },
  {
    id: "tiwaz",
    glyph: "ᛏ",
    oeName: "Tir",
    oe: ["Tir biþ tacna sum, healdeð trywa wel", "wiþ æþelingas; a biþ on færylde", "ofer nihta genipu, næfre swiceþ."],
    en: ["Tiw is a guiding star; well does it keep faith with princes;", "it is ever on its course over the mists of night and never fails."],
  },
  {
    id: "berkano",
    glyph: "ᛒ",
    oeName: "Beorc",
    oe: ["Beorc byþ bleda leas, bereþ efne swa ðeah", "tanas butan tudder, biþ on telgum wlitig,", "heah on helme hrysted fægere,", "geloden leafum, lyfte getenge."],
    en: ["The poplar bears no fruit; yet without seed it brings forth suckers,", "for it is generated from its leaves.", "Splendid are its branches and gloriously adorned", "its lofty crown which reaches to the skies."],
  },
  {
    id: "ehwaz",
    glyph: "ᛖ",
    oeName: "Eh",
    oe: ["Eh byþ for eorlum æþelinga wyn,", "hors hofum wlanc, ðær him hæleþ ymb[e]", "welege on wicgum wrixlaþ spræce", "and biþ unstyllum æfre frofur."],
    en: ["The horse is a joy to princes in the presence of warriors.", "A steed in the pride of its hoofs,", "when rich men on horseback bandy words about it;", "and it is ever a source of comfort to the restless."],
  },
  {
    id: "mannaz",
    glyph: "ᛗ",
    oeName: "Mann",
    oe: ["Man byþ on myrgþe his magan leof:", "sceal þeah anra gehwylc oðrum swican,", "forðum drihten wyle dome sine", "þæt earme flæsc eorþan betæcan."],
    en: ["The joyous man is dear to his kinsmen;", "yet every man is doomed to fail his fellow,", "since the Lord by his decree will commit the vile carrion to the earth."],
  },
  {
    id: "laguz",
    glyph: "ᛚ",
    oeName: "Lagu",
    oe: ["Lagu byþ leodum langsum geþuht,", "gif hi sculun neþan on nacan tealtum", "and hi sæyþa swyþe bregaþ", "and se brimhengest bridles ne gym[eð]."],
    en: ["The ocean seems interminable to men,", "if they venture on the rolling bark", "and the waves of the sea terrify them", "and the courser of the deep heed not its bridle."],
  },
  {
    id: "ingwaz",
    glyph: "ᛜ",
    oeName: "Ing",
    oe: ["Ing wæs ærest mid East-Denum", "gesewen secgun, oþ he siððan est", "ofer wæg gewat; wæn æfter ran;", "ðus Heardingas ðone hæle nemdun."],
    en: ["Ing was first seen by men among the East-Danes,", "till, followed by his chariot,", "he departed eastwards over the waves.", "So the Heardingas named the hero."],
  },
  {
    id: "othala",
    glyph: "ᛟ",
    oeName: "Ethel",
    oe: ["Eþel byþ oferleof æghwylcum men,", "gif he mot ðær rihtes and gerysena on", "brucan on bolde bleadum oftast."],
    en: ["An estate is very dear to every man,", "if he can enjoy there in his house", "whatever is right and proper in constant prosperity."],
  },
  {
    id: "dagaz",
    glyph: "ᛞ",
    oeName: "Dæg",
    oe: ["Dæg byþ drihtnes sond, deore mannum,", "mære metodes leoht, myrgþ and tohiht", "eadgum and earmum, eallum brice."],
    en: ["Day, the glorious light of the Creator, is sent by the Lord;", "it is beloved of men, a source of hope and happiness to rich and poor,", "and of service to all."],
  },
]

const byId = new Map(RUNES.map((r) => [r.id, r]))

export function runeById(id: string): RuneEntry {
  const r = byId.get(id)
  if (!r) throw new Error(`未知的符文 id：${id}`)
  return r
}
