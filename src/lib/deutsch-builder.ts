// ============================================================
// ДАНІ + ДВИГУН «МОВНОГО КОНСТРУКТОРА».
// Словникові групи — найчастотніші слова:
//   займенники (10), дієслова (16), іменники (18),
//   прикметники (16), обставини часу (11). З них двигун збирає граматично правильні речення
//   у трьох часах (Präsens, минуле, Futur I) у ствердженні
//   або запереченні й одразу дає переклад + пояснення граматики.
//
// Модель речень (4 схеми — усі без винятків на рівні A1):
//   P1  sein      → іменник-підмет + sein + прикметник
//                   (Der Kaffee ist gut. / war / wird … sein.)
//   P2  haben     → займенник + haben + (kein) + іменник
//                   (Wir haben keine Zeit. / hatten / werden … haben.)
//   P3  перехідні → займенник + дієслово + час + об'єкт (Akk)
//                   (Ich lese heute das Buch. / habe … gelesen.)
//   P4  руху      → займенник + gehen/kommen + час
//                   (Ich bin gestern gegangen.)
//   P3b brauchen  → займенник + brauchen + (kein) + об'єкт
//                   (Ich brauche Zeit. — переклад «Мені потрібен час»)
// Минулого sein/haben — Präteritum (war/hatte), решти — Perfekt.
//
// Форма речення (SentenceForm): ствердження / заперечення /
//   питання — Ja/Nein-Frage (дієслово на 1-му місці: Lese ich das Buch?)
//   або W-питання з питальним словом (Wohin gehst du? Wer liest das Buch?):
//   W-слово на 1-му місці, дієслово одразу за ним (V2); wer — питання до
//   підмета (3-тє лице однини, займенник зникає); заперечення в питанні
//   не комбінується, переклад uk/ru змінює лише знак «?».
// ============================================================

export type Tense = 'praesens' | 'vergangen' | 'zukunft'

/** Форма речення: ствердження / заперечення / питання (Ja/Nein або з W-словом) */
export type SentenceForm = 'pos' | 'neg' | 'quest'

/** Питальні слова (W-Wörter) — які схеми які приймають, див. wqFor() */
export type WWord = 'wer' | 'was' | 'wohin' | 'woher' | 'wann' | 'warum' | 'wie'

// ---------- ЗАЙМЕННИКИ ----------

export type CPron = {
  id: string
  /** як показувати у виборі: «sie (вона)» */
  de: string
  /** чиста німецька форма для речення: «sie» */
  deS: string
  uk: string
  ru: string
  /** малі літери — коли підмет не перший у перекладі: «Сьогодні я…» */
  ukL: string
  ruL: string
  /** граматична особа: 0 ich · 1 du · 2 er/sie/es · 3 wir · 4 ihr · 5 sie/Sie/man */
  idx: number
  /** індекс форми ПЕРЕКЛАДУ (uk6/ru6), якщо він інший за німецьку:
   *  man → німецька 3-тя особа однини (idx 2), переклад — множина (5);
   *  Sie → німецька «вони» (idx 5), переклад — «ви» (4) */
  idxTr?: number
  /** «у мене / у тебя …» — для схем з haben */
  ukHave: string
  ruHave: string
  /** «мені / тебе …» — для brauchen */
  ukNeed: string
  ruNeed: string
  /** рід для перекладу в минулому: ich/du → «(ла)», решта відома */
  pk: 'm/f' | 'm' | 'f' | 'n' | 'p'
}

export const PRONOUNS_C: CPron[] = [
  { id: 'ich', de: 'ich', deS: 'ich', uk: 'Я', ru: 'Я', ukL: 'я', ruL: 'я', idx: 0, ukHave: 'у мене', ruHave: 'у меня', ukNeed: 'мені', ruNeed: 'мне', pk: 'm/f' },
  { id: 'du', de: 'du', deS: 'du', uk: 'Ти', ru: 'Ты', ukL: 'ти', ruL: 'ты', idx: 1, ukHave: 'у тебе', ruHave: 'у тебя', ukNeed: 'тобі', ruNeed: 'тебе', pk: 'm/f' },
  { id: 'er', de: 'er', deS: 'er', uk: 'Він', ru: 'Он', ukL: 'він', ruL: 'он', idx: 2, ukHave: 'у нього', ruHave: 'у него', ukNeed: 'йому', ruNeed: 'ему', pk: 'm' },
  { id: 'sie3', de: 'sie (вона)', deS: 'sie', uk: 'Вона', ru: 'Она', ukL: 'вона', ruL: 'она', idx: 2, ukHave: 'у неї', ruHave: 'у неё', ukNeed: 'їй', ruNeed: 'ей', pk: 'f' },
  { id: 'es', de: 'es', deS: 'es', uk: 'Воно', ru: 'Оно', ukL: 'воно', ruL: 'оно', idx: 2, ukHave: 'у нього', ruHave: 'у него', ukNeed: 'йому', ruNeed: 'ему', pk: 'n' },
  { id: 'wir', de: 'wir', deS: 'wir', uk: 'Ми', ru: 'Мы', ukL: 'ми', ruL: 'мы', idx: 3, ukHave: 'у нас', ruHave: 'у нас', ukNeed: 'нам', ruNeed: 'нам', pk: 'p' },
  { id: 'ihr', de: 'ihr', deS: 'ihr', uk: 'Ви', ru: 'Вы', ukL: 'ви', ruL: 'вы', idx: 4, ukHave: 'у вас', ruHave: 'у вас', ukNeed: 'вам', ruNeed: 'вам', pk: 'p' },
  { id: 'sie6', de: 'sie (вони)', deS: 'sie', uk: 'Вони', ru: 'Они', ukL: 'вони', ruL: 'они', idx: 5, ukHave: 'у них', ruHave: 'у них', ukNeed: 'їм', ruNeed: 'им', pk: 'p' },
  { id: 'Sie', de: 'Sie', deS: 'Sie', uk: 'Ви', ru: 'Вы', ukL: 'ви', ruL: 'вы', idx: 5, idxTr: 4, ukHave: 'у Вас', ruHave: 'у Вас', ukNeed: 'Вам', ruNeed: 'Вам', pk: 'p' },
  { id: 'man', de: 'man', deS: 'man', uk: 'Тут', ru: 'Тут', ukL: 'тут', ruL: 'тут', idx: 2, idxTr: 5, ukHave: 'у людей', ruHave: 'у людей', ukNeed: 'тут', ruNeed: 'тут', pk: 'p' },
]

// ---------- ІМЕННИКИ ----------

export type GN = 'm' | 'f' | 'n' | 'p'

export type CNoun = {
  id: string
  art: 'der' | 'die' | 'das'
  de: string
  /** підмет: «der Tag» */
  deNp: string
  /** прямий об'єкт з означеним артиклем: «den Tag» */
  akk: string
  /** заперечення kein: «kein Tag» */
  kein: string
  /** іменник у схемі «мати»: 'Zeit' | 'ein Kind' | null — не поєднується */
  habNp: string | null
  uk: string
  ru: string
  ukAkk: string
  ruAkk: string
  /** родовий для заперечення існування: «часу / времени» */
  ukGen: string
  ruGen: string
  /** «був час / было время» — Präteritum від haben */
  ukBe: string
  ruBe: string
  /** рід ПЕРЕКЛАДУ — для узгодження прикметника й «був/буде» */
  g: GN
  /** рід російського перекладу, коли він відрізняється від g
   *  (zeit: час m → время n; kind, stadt, kaffee → m у російській) */
  gRu?: GN
  /** «потрібен час / нужна книга» — для brauchen */
  ukNeed: string
  ruNeed: string
}

export const NOUNS_C: CNoun[] = [
  { id: 'tag', art: 'der', de: 'Tag', deNp: 'der Tag', akk: 'den Tag', kein: 'kein Tag', habNp: null,
    uk: 'день', ru: 'день', ukAkk: 'день', ruAkk: 'день', ukGen: 'дня', ruGen: 'дня',
    ukBe: 'був день', ruBe: 'был день', g: 'm', ukNeed: 'потрібен день', ruNeed: 'нужен день' },
  { id: 'zeit', art: 'die', de: 'Zeit', deNp: 'die Zeit', akk: 'die Zeit', kein: 'keine Zeit', habNp: 'Zeit',
    uk: 'час', ru: 'время', ukAkk: 'час', ruAkk: 'время', ukGen: 'часу', ruGen: 'времени',
    ukBe: 'був час', ruBe: 'было время', g: 'm', gRu: 'n', ukNeed: 'потрібен час', ruNeed: 'нужно время' },
  { id: 'haus', art: 'das', de: 'Haus', deNp: 'das Haus', akk: 'das Haus', kein: 'kein Haus', habNp: 'ein Haus',
    uk: 'дім', ru: 'дом', ukAkk: 'дім', ruAkk: 'дом', ukGen: 'дому', ruGen: 'дома',
    ukBe: 'був дім', ruBe: 'был дом', g: 'm', ukNeed: 'потрібен дім', ruNeed: 'нужен дом' },
  { id: 'buch', art: 'das', de: 'Buch', deNp: 'das Buch', akk: 'das Buch', kein: 'kein Buch', habNp: 'ein Buch',
    uk: 'книга', ru: 'книга', ukAkk: 'книгу', ruAkk: 'книгу', ukGen: 'книги', ruGen: 'книги',
    ukBe: 'була книга', ruBe: 'была книга', g: 'f', ukNeed: 'потрібна книга', ruNeed: 'нужна книга' },
  { id: 'kind', art: 'das', de: 'Kind', deNp: 'das Kind', akk: 'das Kind', kein: 'kein Kind', habNp: 'ein Kind',
    uk: 'дитина', ru: 'ребёнок', ukAkk: 'дитину', ruAkk: 'ребёнка', ukGen: 'дитини', ruGen: 'ребёнка',
    ukBe: 'була дитина', ruBe: 'был ребёнок', g: 'f', gRu: 'm', ukNeed: 'потрібна дитина', ruNeed: 'нужен ребёнок' },
  { id: 'arbeit', art: 'die', de: 'Arbeit', deNp: 'die Arbeit', akk: 'die Arbeit', kein: 'keine Arbeit', habNp: 'Arbeit',
    uk: 'робота', ru: 'работа', ukAkk: 'роботу', ruAkk: 'работу', ukGen: 'роботи', ruGen: 'работы',
    ukBe: 'була робота', ruBe: 'была работа', g: 'f', ukNeed: 'потрібна робота', ruNeed: 'нужна работа' },
  { id: 'geld', art: 'das', de: 'Geld', deNp: 'das Geld', akk: 'das Geld', kein: 'kein Geld', habNp: 'Geld',
    uk: 'гроші', ru: 'деньги', ukAkk: 'гроші', ruAkk: 'деньги', ukGen: 'грошей', ruGen: 'денег',
    ukBe: 'були гроші', ruBe: 'были деньги', g: 'p', ukNeed: 'потрібні гроші', ruNeed: 'нужны деньги' },
  { id: 'freund', art: 'der', de: 'Freund', deNp: 'der Freund', akk: 'den Freund', kein: 'kein Freund', habNp: 'ein Freund',
    uk: 'друг', ru: 'друг', ukAkk: 'друга', ruAkk: 'друга', ukGen: 'друга', ruGen: 'друга',
    ukBe: 'був друг', ruBe: 'был друг', g: 'm', ukNeed: 'потрібен друг', ruNeed: 'нужен друг' },
  { id: 'stadt', art: 'die', de: 'Stadt', deNp: 'die Stadt', akk: 'die Stadt', kein: 'keine Stadt', habNp: null,
    uk: 'місто', ru: 'город', ukAkk: 'місто', ruAkk: 'город', ukGen: 'міста', ruGen: 'города',
    ukBe: 'було місто', ruBe: 'был город', g: 'n', gRu: 'm', ukNeed: 'потрібне місто', ruNeed: 'нужен город' },
  { id: 'kaffee', art: 'der', de: 'Kaffee', deNp: 'der Kaffee', akk: 'den Kaffee', kein: 'kein Kaffee', habNp: 'Kaffee',
    uk: 'кава', ru: 'кофе', ukAkk: 'каву', ruAkk: 'кофе', ukGen: 'кави', ruGen: 'кофе',
    ukBe: 'була кава', ruBe: 'был кофе', g: 'f', gRu: 'm', ukNeed: 'потрібна кава', ruNeed: 'нужен кофе' },
  { id: 'wasser', art: 'das', de: 'Wasser', deNp: 'das Wasser', akk: 'das Wasser', kein: 'kein Wasser', habNp: 'Wasser',
    uk: 'вода', ru: 'вода', ukAkk: 'воду', ruAkk: 'воду', ukGen: 'води', ruGen: 'воды',
    ukBe: 'була вода', ruBe: 'была вода', g: 'f', ukNeed: 'потрібна вода', ruNeed: 'нужна вода' },
  { id: 'brot', art: 'das', de: 'Brot', deNp: 'das Brot', akk: 'das Brot', kein: 'kein Brot', habNp: 'Brot',
    uk: 'хліб', ru: 'хлеб', ukAkk: 'хліб', ruAkk: 'хлеб', ukGen: 'хліба', ruGen: 'хлеба',
    ukBe: 'був хліб', ruBe: 'был хлеб', g: 'm', ukNeed: 'потрібен хліб', ruNeed: 'нужен хлеб' },
  { id: 'auto', art: 'das', de: 'Auto', deNp: 'das Auto', akk: 'das Auto', kein: 'kein Auto', habNp: 'ein Auto',
    uk: 'автомобіль', ru: 'автомобиль', ukAkk: 'автомобіль', ruAkk: 'автомобиль', ukGen: 'автомобіля', ruGen: 'автомобиля',
    ukBe: 'був автомобіль', ruBe: 'был автомобиль', g: 'm', ukNeed: 'потрібен автомобіль', ruNeed: 'нужен автомобиль' },
  { id: 'wohnung', art: 'die', de: 'Wohnung', deNp: 'die Wohnung', akk: 'die Wohnung', kein: 'keine Wohnung', habNp: 'eine Wohnung',
    uk: 'квартира', ru: 'квартира', ukAkk: 'квартиру', ruAkk: 'квартиру', ukGen: 'квартири', ruGen: 'квартиры',
    ukBe: 'була квартира', ruBe: 'была квартира', g: 'f', ukNeed: 'потрібна квартира', ruNeed: 'нужна квартира' },
  { id: 'schule', art: 'die', de: 'Schule', deNp: 'die Schule', akk: 'die Schule', kein: 'keine Schule', habNp: 'eine Schule',
    uk: 'школа', ru: 'школа', ukAkk: 'школу', ruAkk: 'школу', ukGen: 'школи', ruGen: 'школы',
    ukBe: 'була школа', ruBe: 'была школа', g: 'f', ukNeed: 'потрібна школа', ruNeed: 'нужна школа' },
  { id: 'freundin', art: 'die', de: 'Freundin', deNp: 'die Freundin', akk: 'die Freundin', kein: 'keine Freundin', habNp: 'eine Freundin',
    uk: 'подруга', ru: 'подруга', ukAkk: 'подругу', ruAkk: 'подругу', ukGen: 'подруги', ruGen: 'подруги',
    ukBe: 'була подруга', ruBe: 'была подруга', g: 'f', ukNeed: 'потрібна подруга', ruNeed: 'нужна подруга' },
  { id: 'hund', art: 'der', de: 'Hund', deNp: 'der Hund', akk: 'den Hund', kein: 'kein Hund', habNp: 'ein Hund',
    uk: 'пес', ru: 'пёс', ukAkk: 'пса', ruAkk: 'пса', ukGen: 'пса', ruGen: 'пса',
    ukBe: 'був пес', ruBe: 'был пёс', g: 'm', ukNeed: 'потрібен пес', ruNeed: 'нужен пёс' },
  { id: 'katze', art: 'die', de: 'Katze', deNp: 'die Katze', akk: 'die Katze', kein: 'keine Katze', habNp: 'eine Katze',
    uk: 'кішка', ru: 'кошка', ukAkk: 'кішку', ruAkk: 'кошку', ukGen: 'кішки', ruGen: 'кошки',
    ukBe: 'була кішка', ruBe: 'была кошка', g: 'f', ukNeed: 'потрібна кішка', ruNeed: 'нужна кошка' },
]

// ---------- ПРИКМЕТНИКИ (предикативно — після sein) ----------

export type CAdj = {
  id: string
  de: string
  uk: Record<GN, string>
  ru: Record<GN, string>
}

export const ADJS_C: CAdj[] = [
  { id: 'gut', de: 'gut', uk: { m: 'добрий', f: 'добра', n: 'добре', p: 'добрі' }, ru: { m: 'хороший', f: 'хорошая', n: 'хорошее', p: 'хорошие' } },
  { id: 'neu', de: 'neu', uk: { m: 'новий', f: 'нова', n: 'нове', p: 'нові' }, ru: { m: 'новый', f: 'новая', n: 'новое', p: 'новые' } },
  { id: 'gross', de: 'groß', uk: { m: 'великий', f: 'велика', n: 'велике', p: 'великі' }, ru: { m: 'большой', f: 'большая', n: 'большое', p: 'большие' } },
  { id: 'klein', de: 'klein', uk: { m: 'малий', f: 'мала', n: 'мале', p: 'малі' }, ru: { m: 'маленький', f: 'маленькая', n: 'маленькое', p: 'маленькие' } },
  { id: 'schoen', de: 'schön', uk: { m: 'гарний', f: 'гарна', n: 'гарне', p: 'гарні' }, ru: { m: 'красивый', f: 'красивая', n: 'красивое', p: 'красивые' } },
  { id: 'schnell', de: 'schnell', uk: { m: 'швидкий', f: 'швидка', n: 'швидке', p: 'швидкі' }, ru: { m: 'быстрый', f: 'быстрая', n: 'быстрое', p: 'быстрые' } },
  { id: 'alt', de: 'alt', uk: { m: 'старий', f: 'стара', n: 'старе', p: 'старі' }, ru: { m: 'старый', f: 'старая', n: 'старое', p: 'старые' } },
  { id: 'einfach', de: 'einfach', uk: { m: 'простий', f: 'проста', n: 'просте', p: 'прості' }, ru: { m: 'простой', f: 'простая', n: 'простое', p: 'простые' } },
  { id: 'wichtig', de: 'wichtig', uk: { m: 'важливий', f: 'важлива', n: 'важливе', p: 'важливі' }, ru: { m: 'важный', f: 'важная', n: 'важное', p: 'важные' } },
  { id: 'richtig', de: 'richtig', uk: { m: 'правильний', f: 'правильна', n: 'правильне', p: 'правильні' }, ru: { m: 'правильный', f: 'правильная', n: 'правильное', p: 'правильные' } },
  { id: 'billig', de: 'billig', uk: { m: 'дешевий', f: 'дешева', n: 'дешеве', p: 'дешеві' }, ru: { m: 'дешёвый', f: 'дешёвая', n: 'дешёвое', p: 'дешёвые' } },
  { id: 'teuer', de: 'teuer', uk: { m: 'дорогий', f: 'дорога', n: 'дороге', p: 'дорогі' }, ru: { m: 'дорогой', f: 'дорогая', n: 'дорогое', p: 'дорогие' } },
  { id: 'langsam', de: 'langsam', uk: { m: 'повільний', f: 'повільна', n: 'повільне', p: 'повільні' }, ru: { m: 'медленный', f: 'медленная', n: 'медленное', p: 'медленные' } },
  { id: 'ruhig', de: 'ruhig', uk: { m: 'спокійний', f: 'спокійна', n: 'спокійне', p: 'спокійні' }, ru: { m: 'спокойный', f: 'спокойная', n: 'спокойное', p: 'спокойные' } },
  { id: 'sauber', de: 'sauber', uk: { m: 'чистий', f: 'чиста', n: 'чисте', p: 'чисті' }, ru: { m: 'чистый', f: 'чистая', n: 'чистое', p: 'чистые' } },
  { id: 'schwer', de: 'schwer', uk: { m: 'важкий', f: 'важка', n: 'важке', p: 'важкі' }, ru: { m: 'трудный', f: 'трудная', n: 'трудное', p: 'трудные' } },
]

// ---------- ДІЄСЛОВА ----------

export type CVerbKind = 'sein' | 'haben' | 'trans' | 'move' | 'need'

export type CVerb = {
  id: string
  inf: string
  uk: string
  ru: string
  kind: CVerbKind
  /** Präsens: [ich, du, er/sie/es, wir, ihr, sie/Sie] */
  forms: string[]
  /** Partizip II — для Perfekt */
  part?: string
  aux?: 'haben' | 'sein'
  /** дозволені об'єкти: id іменника + конкретна NP цього дієслова */
  obj?: { id: string; np: string }[]
  ruInf?: string
  /** теперішній час перекладу: [я, ти, він, ми, ви, вони] */
  uk6?: string[]
  ru6?: string[]
  /** Perfekt-переклад, чоловіча форма: «зробив» → зробила/зробило/зробили */
  ukPastM?: string
  ruPastM?: string
  /** майбутній переклад: uk — синтетичний «зроблю…»; ru — «пойду…», решта «буду + інфінітив» */
  ukFut6?: string[]
  ruFut6?: string[]
}

export const WERDEN = ['werde', 'wirst', 'wird', 'werden', 'werdet', 'werden']

export const VERBS_C: CVerb[] = [
  {
    id: 'sein', inf: 'sein', uk: 'бути', ru: 'быть', kind: 'sein',
    forms: ['bin', 'bist', 'ist', 'sind', 'seid', 'sind'],
  },
  {
    id: 'haben', inf: 'haben', uk: 'мати', ru: 'иметь', kind: 'haben',
    forms: ['habe', 'hast', 'hat', 'haben', 'habt', 'haben'],
  },
  {
    id: 'machen', inf: 'machen', uk: 'робити', ru: 'делать', kind: 'trans',
    forms: ['mache', 'machst', 'macht', 'machen', 'macht', 'machen'],
    part: 'gemacht', aux: 'haben',
    obj: [{ id: 'arbeit', np: 'die Arbeit' }, { id: 'kaffee', np: 'Kaffee' }],
    ruInf: 'делать',
    uk6: ['роблю', 'робиш', 'робить', 'робимо', 'робите', 'роблять'],
    ru6: ['делаю', 'делаешь', 'делает', 'делаем', 'делаете', 'делают'],
    ukPastM: 'зробив', ruPastM: 'сделал',
    ukFut6: ['зроблю', 'зробиш', 'зробить', 'зробимо', 'зробите', 'зроблять'],
  },
  {
    id: 'sehen', inf: 'sehen', uk: 'бачити', ru: 'видеть', kind: 'trans',
    forms: ['sehe', 'siehst', 'sieht', 'sehen', 'seht', 'sehen'],
    part: 'gesehen', aux: 'haben',
    obj: [
      { id: 'haus', np: 'das Haus' }, { id: 'buch', np: 'das Buch' },
      { id: 'kind', np: 'das Kind' }, { id: 'freund', np: 'den Freund' },
      { id: 'stadt', np: 'die Stadt' }, { id: 'auto', np: 'das Auto' },
      { id: 'wohnung', np: 'die Wohnung' }, { id: 'schule', np: 'die Schule' },
      { id: 'freundin', np: 'die Freundin' }, { id: 'hund', np: 'den Hund' },
      { id: 'katze', np: 'die Katze' },
    ],
    ruInf: 'видеть',
    uk6: ['бачу', 'бачиш', 'бачить', 'бачимо', 'бачите', 'бачать'],
    ru6: ['вижу', 'видишь', 'видит', 'видим', 'видите', 'видят'],
    ukPastM: 'побачив', ruPastM: 'увидел',
    ukFut6: ['побачу', 'побачиш', 'побачить', 'побачимо', 'побачите', 'побачать'],
  },
  {
    id: 'lesen', inf: 'lesen', uk: 'читати', ru: 'читать', kind: 'trans',
    forms: ['lese', 'liest', 'liest', 'lesen', 'lest', 'lesen'],
    part: 'gelesen', aux: 'haben',
    obj: [{ id: 'buch', np: 'das Buch' }],
    ruInf: 'читать',
    uk6: ['читаю', 'читаєш', 'читає', 'читаємо', 'читаєте', 'читають'],
    ru6: ['читаю', 'читаешь', 'читает', 'читаем', 'читаете', 'читают'],
    ukPastM: 'прочитав', ruPastM: 'прочитал',
    ukFut6: ['прочитаю', 'прочитаєш', 'прочитає', 'прочитаємо', 'прочитаєте', 'прочитають'],
  },
  {
    id: 'trinken', inf: 'trinken', uk: 'пити', ru: 'пить', kind: 'trans',
    forms: ['trinke', 'trinkst', 'trinkt', 'trinken', 'trinkt', 'trinken'],
    part: 'getrunken', aux: 'haben',
    obj: [{ id: 'kaffee', np: 'Kaffee' }, { id: 'wasser', np: 'Wasser' }],
    ruInf: 'пить',
    uk6: ['пʼю', 'пʼєш', 'пʼє', 'пʼємо', 'пʼєте', 'пʼють'],
    ru6: ['пью', 'пьёшь', 'пьёт', 'пьём', 'пьёте', 'пьют'],
    ukPastM: 'випив', ruPastM: 'выпил',
    ukFut6: ['випʼю', 'випʼєш', 'випʼє', 'випʼємо', 'випʼєте', 'випʼють'],
  },
  {
    id: 'kaufen', inf: 'kaufen', uk: 'купувати', ru: 'покупать', kind: 'trans',
    forms: ['kaufe', 'kaufst', 'kauft', 'kaufen', 'kauft', 'kaufen'],
    part: 'gekauft', aux: 'haben',
    obj: [
      { id: 'buch', np: 'das Buch' }, { id: 'kaffee', np: 'Kaffee' },
      { id: 'brot', np: 'Brot' }, { id: 'wasser', np: 'Wasser' },
      { id: 'hund', np: 'einen Hund' }, { id: 'katze', np: 'eine Katze' },
    ],
    ruInf: 'покупать',
    uk6: ['купую', 'купуєш', 'купує', 'купуємо', 'купуєте', 'купують'],
    ru6: ['покупаю', 'покупаешь', 'покупает', 'покупаем', 'покупаете', 'покупают'],
    ukPastM: 'купив', ruPastM: 'купил',
    ukFut6: ['куплю', 'купиш', 'купить', 'купимо', 'купите', 'куплять'],
  },
  {
    id: 'brauchen', inf: 'brauchen', uk: 'потребувати', ru: 'нуждаться', kind: 'need',
    forms: ['brauche', 'brauchst', 'braucht', 'brauchen', 'braucht', 'brauchen'],
    part: 'gebraucht', aux: 'haben',
    obj: [
      { id: 'zeit', np: 'Zeit' }, { id: 'geld', np: 'Geld' }, { id: 'buch', np: 'das Buch' },
      { id: 'arbeit', np: 'Arbeit' }, { id: 'wohnung', np: 'eine Wohnung' }, { id: 'auto', np: 'ein Auto' },
    ],
  },
  {
    id: 'gehen', inf: 'gehen', uk: 'іти', ru: 'идти', kind: 'move',
    forms: ['gehe', 'gehst', 'geht', 'gehen', 'geht', 'gehen'],
    part: 'gegangen', aux: 'sein',
    ruInf: 'идти',
    uk6: ['іду', 'ідеш', 'іде', 'ідемо', 'ідете', 'ідуть'],
    ru6: ['иду', 'идёшь', 'идёт', 'идём', 'идёте', 'идут'],
    ukPastM: 'пішов', ruPastM: 'пошёл',
    ukFut6: ['піду', 'підеш', 'піде', 'підемо', 'підете', 'підуть'],
    ruFut6: ['пойду', 'пойдёшь', 'пойдёт', 'пойдём', 'пойдёте', 'пойдут'],
  },
  {
    id: 'kommen', inf: 'kommen', uk: 'приходити', ru: 'приходить', kind: 'move',
    forms: ['komme', 'kommst', 'kommt', 'kommen', 'kommt', 'kommen'],
    part: 'gekommen', aux: 'sein',
    ruInf: 'приходить',
    uk6: ['приходжу', 'приходиш', 'приходить', 'приходимо', 'приходите', 'приходять'],
    ru6: ['прихожу', 'приходишь', 'приходит', 'приходим', 'приходите', 'приходят'],
    ukPastM: 'прийшов', ruPastM: 'пришёл',
    ukFut6: ['прийду', 'прийдеш', 'прийде', 'прийдемо', 'прийдете', 'прийдуть'],
    ruFut6: ['приду', 'придёшь', 'придёт', 'придём', 'придёте', 'придут'],
  },
  {
    id: 'essen', inf: 'essen', uk: 'їсти', ru: 'есть', kind: 'trans',
    forms: ['esse', 'isst', 'isst', 'essen', 'esst', 'essen'],
    part: 'gegessen', aux: 'haben',
    obj: [{ id: 'brot', np: 'Brot' }],
    ruInf: 'есть',
    uk6: ['їм', 'їси', 'їсть', 'їмо', 'їсте', 'їдять'],
    ru6: ['ем', 'ешь', 'ест', 'едим', 'едите', 'едят'],
    ukPastM: 'з’їв', ruPastM: 'съел',
    ukFut6: ['з’їм', 'з’їси', 'з’їсть', 'з’їмо', 'з’їсте', 'з’їдять'],
    ruFut6: ['съем', 'съешь', 'съест', 'съедим', 'съедите', 'съедят'],
  },
  {
    id: 'kochen', inf: 'kochen', uk: 'варити', ru: 'варить', kind: 'trans',
    forms: ['koche', 'kochst', 'kocht', 'kochen', 'kocht', 'kochen'],
    part: 'gekocht', aux: 'haben',
    obj: [{ id: 'kaffee', np: 'Kaffee' }, { id: 'wasser', np: 'Wasser' }],
    ruInf: 'варить',
    uk6: ['варю', 'вариш', 'варить', 'варимо', 'варите', 'варять'],
    ru6: ['варю', 'варишь', 'варит', 'варим', 'варите', 'варят'],
    ukPastM: 'зварив', ruPastM: 'сварил',
    ukFut6: ['зварю', 'звариш', 'зварить', 'зваримо', 'зварите', 'зварять'],
    ruFut6: ['сварю', 'сваришь', 'сварит', 'сварим', 'сварите', 'сварят'],
  },
  {
    id: 'suchen', inf: 'suchen', uk: 'шукати', ru: 'искать', kind: 'trans',
    forms: ['suche', 'suchst', 'sucht', 'suchen', 'sucht', 'suchen'],
    part: 'gesucht', aux: 'haben',
    obj: [
      { id: 'arbeit', np: 'Arbeit' }, { id: 'freund', np: 'einen Freund' },
      { id: 'freundin', np: 'eine Freundin' }, { id: 'hund', np: 'einen Hund' },
      { id: 'katze', np: 'eine Katze' },
    ],
    ruInf: 'искать',
    uk6: ['шукаю', 'шукаєш', 'шукає', 'шукаємо', 'шукаєте', 'шукають'],
    ru6: ['ищу', 'ищешь', 'ищет', 'ищем', 'ищете', 'ищут'],
    ukPastM: 'шукав', ruPastM: 'искал',
    ukFut6: ['шукатиму', 'шукатимеш', 'шукатиме', 'шукатимемо', 'шукатимете', 'шукатимуть'],
  },
  {
    id: 'finden', inf: 'finden', uk: 'знаходити', ru: 'находить', kind: 'trans',
    forms: ['finde', 'findest', 'findet', 'finden', 'findet', 'finden'],
    part: 'gefunden', aux: 'haben',
    obj: [
      { id: 'buch', np: 'das Buch' }, { id: 'haus', np: 'das Haus' },
      { id: 'freund', np: 'den Freund' }, { id: 'freundin', np: 'die Freundin' },
      { id: 'hund', np: 'den Hund' }, { id: 'katze', np: 'die Katze' },
    ],
    ruInf: 'находить',
    uk6: ['знаходжу', 'знаходиш', 'знаходить', 'знаходимо', 'знаходите', 'знаходять'],
    ru6: ['нахожу', 'находишь', 'находит', 'находим', 'находите', 'находят'],
    ukPastM: 'знайшов', ruPastM: 'нашёл',
    ukFut6: ['знайду', 'знайдеш', 'знайде', 'знайдемо', 'знайдете', 'знайдуть'],
    ruFut6: ['найду', 'найдёшь', 'найдёт', 'найдём', 'найдёте', 'найдут'],
  },
  {
    id: 'schreiben', inf: 'schreiben', uk: 'писати', ru: 'писать', kind: 'trans',
    forms: ['schreibe', 'schreibst', 'schreibt', 'schreiben', 'schreibt', 'schreiben'],
    part: 'geschrieben', aux: 'haben',
    obj: [{ id: 'buch', np: 'das Buch' }],
    ruInf: 'писать',
    uk6: ['пишу', 'пишеш', 'пише', 'пишемо', 'пишете', 'пишуть'],
    ru6: ['пишу', 'пишешь', 'пишет', 'пишем', 'пишете', 'пишут'],
    ukPastM: 'написав', ruPastM: 'написал',
    ukFut6: ['напишу', 'напишеш', 'напише', 'напишемо', 'напишете', 'напишуть'],
  },
  {
    id: 'fahren', inf: 'fahren', uk: 'їхати', ru: 'ехать', kind: 'move',
    forms: ['fahre', 'fährst', 'fährt', 'fahren', 'fahrt', 'fahren'],
    part: 'gefahren', aux: 'sein',
    ruInf: 'ехать',
    uk6: ['їду', 'їдеш', 'їде', 'їдемо', 'їдете', 'їдуть'],
    ru6: ['еду', 'едешь', 'едет', 'едем', 'едете', 'едут'],
    ukPastM: 'поїхав', ruPastM: 'поехал',
    ukFut6: ['поїду', 'поїдеш', 'поїде', 'поїдемо', 'поїдете', 'поїдуть'],
    ruFut6: ['поеду', 'поедешь', 'поедет', 'поедем', 'поедете', 'поедут'],
  },
]

// ---------- ОБСТАВИНИ ЧАСУ ----------

export type CTime = {
  id: string
  de: string
  uk: string
  ru: string
  tenses: Tense[]
  /** у перекладі — на початку речення (інакше — після підмета) */
  first: boolean
}

export const TIMES_C: CTime[] = [
  { id: 'heute', de: 'heute', uk: 'сьогодні', ru: 'сегодня', tenses: ['praesens', 'vergangen', 'zukunft'], first: true },
  { id: 'jetzt', de: 'jetzt', uk: 'зараз', ru: 'сейчас', tenses: ['praesens'], first: true },
  { id: 'immer', de: 'immer', uk: 'завжди', ru: 'всегда', tenses: ['praesens'], first: false },
  { id: 'oft', de: 'oft', uk: 'часто', ru: 'часто', tenses: ['praesens'], first: false },
  { id: 'gestern', de: 'gestern', uk: 'учора', ru: 'вчера', tenses: ['vergangen'], first: true },
  { id: 'morgen', de: 'morgen', uk: 'завтра', ru: 'завтра', tenses: ['zukunft'], first: true },
  { id: 'spaeter', de: 'später', uk: 'пізніше', ru: 'позже', tenses: ['zukunft'], first: true },
  { id: 'bald', de: 'bald', uk: 'незабаром', ru: 'скоро', tenses: ['zukunft'], first: true },
  { id: 'selten', de: 'selten', uk: 'рідко', ru: 'редко', tenses: ['praesens'], first: false },
  { id: 'abends', de: 'abends', uk: 'вечорами', ru: 'вечерами', tenses: ['praesens'], first: false },
  { id: 'fruher', de: 'früher', uk: 'раніше', ru: 'раньше', tenses: ['vergangen'], first: false },
]

export const DEFAULT_TIME: Record<Tense, string> = {
  praesens: 'heute',
  vergangen: 'gestern',
  zukunft: 'morgen',
}

export const TENSE_LABEL: Record<Tense, { uk: string; ru: string }> = {
  praesens: { uk: 'Теперішнє · Präsens', ru: 'Настоящее · Präsens' },
  vergangen: { uk: 'Минуле · Perfekt / Präteritum', ru: 'Прошедшее · Perfekt / Präteritum' },
  zukunft: { uk: 'Майбутнє · Futur I', ru: 'Будущее · Futur I' },
}

// ---------- ДВИГУН ----------

export type Built = {
  de: string
  uk: string
  ru: string
  form: SentenceForm
  /** питальне слово, якщо це W-питання */
  wq?: WWord
  /** слова німецького речення без крапки — для вправи «збери» */
  tokens: string[]
  notes: { uk: string; ru: string }[]
  key: string
}

export type BuildInput = {
  pron?: string | null
  verb?: string | null
  noun?: string | null
  adj?: string | null
  time?: string | null
  tense: Tense
  form: SentenceForm
  /** питальне слово — лише разом із form: 'quest' (без нього — Ja/Nein-Frage) */
  wq?: WWord | null
}

const noun = (id: string) => NOUNS_C.find((n) => n.id === id)
const pron = (id: string) => PRONOUNS_C.find((p) => p.id === id)
const verb = (id: string) => VERBS_C.find((v) => v.id === id)
const adj = (id: string) => ADJS_C.find((a) => a.id === id)
const time = (id: string) => TIMES_C.find((t) => t.id === id)

const cap = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s)

/** токени для вправи «збери» — речення без кінцевого знака */
const tokensOf = (de: string) => de.replace(/[.?!]/g, '').split(' ')

/** спільне пояснення до Ja/Nein-Frage */
const Q_NOTE = {
  uk: 'Питання без питомого слова (Ja/Nein-Frage): дієслово стає на 1-ше місце, підмет — одразу після нього. В українській/російській порядок слів не змінюється — лише знак «?».',
  ru: 'Вопрос без вопросительного слова (Ja/Nein-Frage): глагол выходит на 1-е место, подлежащее — сразу после него. В русском/украинском порядок слов не меняется — только знак «?».',
}

/** спільне пояснення до W-питання */
const W_NOTE = {
  uk: 'W-питання: питальне слово на 1-му місці, дієслово одразу за ним — на 2-й (правило V2). В українській/російській порядок слів такий самий, як у розповідному реченні.',
  ru: 'W-вопрос: вопросительное слово на 1-м месте, глагол сразу за ним — на 2-м (правило V2). В русском/украинском порядок слов такой же, как в повествовательном предложении.',
}

/** wer — особливий випадок: питання до підмета */
const WER_NOTE = {
  uk: 'wer — питання до підмета: займенник-підмет зникає, дієслово стає у 3-тю особу однини: Wer liest? — Хто читає?',
  ru: 'wer — вопрос к подлежащему: местоимение-подлежащее исчезает, глагол встаёт в 3-е лицо единственного числа: Wer liest? — Кто читает?',
}

/** питальні слова з підписами — для чіпів UI */
export const W_WORDS: { id: WWord; de: string; uk: string; ru: string }[] = [
  { id: 'wer', de: 'Wer?', uk: 'хто', ru: 'кто' },
  { id: 'was', de: 'Was?', uk: 'що', ru: 'что' },
  { id: 'wohin', de: 'Wohin?', uk: 'куди', ru: 'куда' },
  { id: 'woher', de: 'Woher?', uk: 'звідки', ru: 'откуда' },
  { id: 'wann', de: 'Wann?', uk: 'коли', ru: 'когда' },
  { id: 'warum', de: 'Warum?', uk: 'чому', ru: 'почему' },
  { id: 'wie', de: 'Wie?', uk: 'як', ru: 'как' },
]

export const WQ_DE: Record<WWord, string> = { wer: 'Wer', was: 'Was', wohin: 'Wohin', woher: 'Woher', wann: 'Wann', warum: 'Warum', wie: 'Wie' }
const WQ_UK: Record<WWord, string> = { wer: 'хто', was: 'що', wohin: 'куди', woher: 'звідки', wann: 'коли', warum: 'чому', wie: 'як' }
const WQ_RU: Record<WWord, string> = { wer: 'кто', was: 'что', wohin: 'куда', woher: 'откуда', wann: 'когда', warum: 'почему', wie: 'как' }

/** зібрати речення з частин, пропустивши порожні (для W-гілок) */
const wJoin = (xs: (string | undefined | null)[]): string => xs.filter((x) => x !== undefined && x !== null && x !== '').join(' ')

/** «прочитав» → прочитала/прочитало/прочитали; «пішов» → пішла/пішло/пішли */
export function ukPastForm(pastM: string, kind: CPron['pk']): string {
  if (kind === 'm/f') return `${pastM}(ла)`
  if (kind === 'm') return pastM
  if (pastM.endsWith('ов')) {
    const base = pastM.slice(0, -2)
    return base + (kind === 'f' ? 'ла' : kind === 'n' ? 'ло' : 'ли')
  }
  const base = pastM.slice(0, -1)
  return base + (kind === 'f' ? 'ла' : kind === 'n' ? 'ло' : 'ли')
}

/** «читал» → читала/читало/читали; «пошёл» → пошла/пошло/пошли */
export function ruPastForm(pastM: string, kind: CPron['pk']): string {
  if (kind === 'm/f') return `${pastM}(а)`
  if (kind === 'm') return pastM
  if (pastM.endsWith('ёл')) {
    const base = pastM.slice(0, -2)
    return base + (kind === 'f' ? 'ла' : kind === 'n' ? 'ло' : 'ли')
  }
  const base = pastM.slice(0, -1)
  return base + (kind === 'f' ? 'ла' : kind === 'n' ? 'ло' : 'ли')
}

const WAS_UK: Record<GN, string> = { m: 'був', f: 'була', n: 'було', p: 'були' }
const WAS_RU: Record<GN, string> = { m: 'был', f: 'была', n: 'было', p: 'были' }
const BE_FUT_UK: Record<GN, string> = { m: 'буде', f: 'буде', n: 'буде', p: 'будуть' }
const BE_FUT_RU: Record<GN, string> = { m: 'будет', f: 'будет', n: 'будет', p: 'будут' }

/** російський орудний для майбутнього: большой → большим, большая → большой */
function ruInstr(a: string, g: GN): string {
  if (g === 'f') {
    if (a.endsWith('ая')) return a.slice(0, -2) + 'ой'
    if (a.endsWith('яя')) return a.slice(0, -2) + 'ей'
  }
  if (g === 'p') return a.endsWith('ые') ? a.slice(0, -2) + 'ыми' : a.slice(0, -2) + 'ими'
  if (a.endsWith('ой') || a.endsWith('ий')) return a.slice(0, -2) + 'им'
  return a.slice(0, -2) + 'ым'
}

/** kein у Akkusativ для прямого об'єкта: der → keinen, die → keine, das → kein */
function keinAkkFor(n: CNoun): string {
  return n.art === 'der' ? `keinen ${n.de}` : n.art === 'die' ? `keine ${n.de}` : `kein ${n.de}`
}

function ruFut(v: CVerb, idx: number): string {
  if (v.ruFut6) return v.ruFut6[idx]
  const be = ['буду', 'будешь', 'будет', 'будем', 'будете', 'будут'][idx]
  return `${be} ${v.ruInf ?? v.inf}`
}

/**_Helper_: підмет у перекладі (малі літери посеред речення) */
function subjUk(p: CPron): string {
  return p.ukL
}
function subjRu(p: CPron): string {
  return p.ruL
}

// --- P1: sein + прикметник (підмет — іменник) ---

function buildSein(nId: string, aId: string, tense: Tense, form: SentenceForm, wq?: WWord): Built {
  const n = noun(nId)
  const a = adj(aId)
  if (!n || !a) throw new Error('sein: потрібні іменник і прикметник')
  const gUk = n.g
  const gRu = n.gRu ?? n.g // рід російського перекладу (H3)
  const adjUk = a.uk[gUk]
  const adjRu = a.ru[gRu]
  const adjRuF = tense === 'zukunft' ? ruInstr(a.ru[gRu], gRu) : adjRu
  const neg = form === 'neg'
  const quest = form === 'quest'
  const end = quest ? '?' : '.'
  // W-питання: wie питає про якість (відповідь — прикметник), warum — про причину
  if (quest && wq === 'wie') {
    const de2 = tense === 'praesens' ? `Wie ist ${n.deNp}?` : tense === 'vergangen' ? `Wie war ${n.deNp}?` : `Wie wird ${n.deNp} sein?`
    const uk2 = tense === 'praesens' ? `Як ${n.uk}?` : tense === 'vergangen' ? `Як ${WAS_UK[gUk]} ${n.uk}?` : `Як ${BE_FUT_UK[gUk]} ${n.uk}?`
    const ru2 = tense === 'praesens' ? `Как ${n.ru}?` : tense === 'vergangen' ? `Как ${WAS_RU[gRu]} ${n.ru}?` : `Как ${BE_FUT_RU[gRu]} ${n.ru}?`
    return {
      de: de2, uk: uk2, ru: ru2, form, wq,
      tokens: tokensOf(de2),
      notes: [
        W_NOTE,
        { uk: 'wie — питання про ознаку/стан: відповідь — прикметник (Der Kaffee ist gut).', ru: 'wie — вопрос о признаке/состоянии: ответ — прилагательное (Der Kaffee ist gut).' },
      ],
      key: `build:${n.id}-sein-${a.id}-${tense}-quest-wie`,
    }
  }
  if (quest && wq === 'warum') {
    const auxW = tense === 'praesens' ? 'ist' : tense === 'vergangen' ? 'war' : 'wird'
    const beUkW = tense === 'praesens' ? '' : tense === 'vergangen' ? `${WAS_UK[gUk]} ` : `${BE_FUT_UK[gUk]} `
    const beRuW = tense === 'praesens' ? '' : tense === 'vergangen' ? `${WAS_RU[gRu]} ` : `${BE_FUT_RU[gRu]} `
    const de2 = `Warum ${auxW} ${n.deNp} ${a.de}${tense === 'zukunft' ? ' sein' : ''}?`
    return {
      de: de2,
      uk: `Чому ${n.uk} ${beUkW}${adjUk}?`,
      ru: `Почему ${n.ru} ${beRuW}${tense === 'zukunft' ? adjRuF : adjRu}?`,
      form, wq,
      tokens: tokensOf(de2),
      notes: [W_NOTE, { uk: 'warum питає про причину — відповідь починається з «weil …» (бо).', ru: 'warum спрашивает о причине — ответ начинается с «weil …» (потому что).' }],
      key: `build:${n.id}-sein-${a.id}-${tense}-quest-warum`,
    }
  }
  let de: string
  let uk: string
  let ru: string
  if (tense === 'praesens') {
    de = quest ? `Ist ${n.deNp} ${a.de}${end}` : `${cap(n.deNp)} ist ${neg ? 'nicht ' : ''}${a.de}${end}`
    uk = `${cap(n.uk)} ${neg ? 'не ' : ''}${adjUk}${end}`
    ru = `${cap(n.ru)} ${neg ? 'не ' : ''}${adjRu}${end}`
  } else if (tense === 'vergangen') {
    de = quest ? `War ${n.deNp} ${a.de}${end}` : `${cap(n.deNp)} war ${neg ? 'nicht ' : ''}${a.de}${end}`
    uk = `${cap(n.uk)} ${neg ? 'не ' : ''}${WAS_UK[gUk]} ${adjUk}${end}`
    ru = `${cap(n.ru)} ${neg ? 'не ' : ''}${WAS_RU[gRu]} ${adjRu}${end}`
  } else {
    de = quest ? `Wird ${n.deNp} ${a.de} sein${end}` : `${cap(n.deNp)} wird ${neg ? 'nicht ' : ''}${a.de} sein${end}`
    uk = `${cap(n.uk)} ${neg ? 'не ' : ''}${BE_FUT_UK[gUk]} ${adjUk}${end}`
    ru = `${cap(n.ru)} ${neg ? 'не ' : ''}${BE_FUT_RU[gRu]} ${adjRuF}${end}`
  }
  const notes: { uk: string; ru: string }[] = []
  if (quest) notes.push(Q_NOTE)
  notes.push({ uk: 'Прикметник після sein не відмінюється — просто «ist schön».', ru: 'Прилагательное после sein не склоняется — просто «ist schön».' })
  if (tense === 'vergangen')
    notes.push({ uk: 'Минуле від sein — Präteritum: ist → war.', ru: 'Прошедшее от sein — Präteritum: ist → war.' })
  if (tense === 'zukunft')
    notes.push({ uk: 'Futur I: wird … sein — «sein» йде в кінець.', ru: 'Futur I: wird … sein — «sein» уходит в конец.' })
  if (neg)
    notes.push({ uk: '«nicht» стоїть перед прикметником — заперечуємо ознаку.', ru: '«nicht» стоит перед прилагательным — отрицаем признак.' })
  return { de, uk, ru, form, tokens: tokensOf(de), notes, key: `build:${n.id}-sein-${a.id}-${tense}-${form}` }
}

// --- P2: haben + (kein) + іменник ---

const HABEN_AUX = ['habe', 'hast', 'hat', 'haben', 'habt', 'haben']
const HABEN_PRET = ['hatte', 'hattest', 'hatte', 'hatten', 'hattet', 'hatten']
const SEIN_AUX = ['bin', 'bist', 'ist', 'sind', 'seid', 'sind']

function buildHaben(pId: string, nId: string, tense: Tense, form: SentenceForm, wq?: WWord): Built {
  const p = pron(pId)
  const n = noun(nId)
  if (!p || !n || !n.habNp) throw new Error('haben: цей іменник не поєднується')
  const neg = form === 'neg'
  const quest = form === 'quest'
  const end = quest ? '?' : '.'
  const obj = neg ? n.kein : n.habNp
  // W-питання: wer — до підмета (3-тє лице), was — до додатка (без нього),
  // wann/warum — до всього речення; переклад у стилі «у кого є …»
  if (quest && wq) {
    const aux6 = tense === 'praesens' ? HABEN_AUX : HABEN_PRET
    const idx = wq === 'wer' ? 2 : p.idx
    const fut = tense === 'zukunft'
    const verbW = fut ? WERDEN[idx] : aux6[idx]
    const de2 = wJoin([
      WQ_DE[wq],
      verbW,
      wq === 'wer' ? '' : p.deS,
      wq === 'was' ? '' : obj,
      fut ? 'haben' : '',
    ]) + '?'
    const whoUk = wq === 'wer' ? 'У кого' : `${cap(WQ_UK[wq])} ${p.ukHave}`
    const whoRu = wq === 'wer' ? 'У кого' : `${cap(WQ_RU[wq])} ${p.ruHave}`
    const beUkW = tense === 'praesens' ? 'є' : tense === 'vergangen' ? '' : BE_FUT_UK[n.g]
    const beRuW = tense === 'praesens' ? 'есть' : tense === 'vergangen' ? '' : BE_FUT_RU[n.gRu ?? n.g]
    const npUk = tense === 'vergangen' ? n.ukBe : `${beUkW} ${n.uk}`
    const npRu = tense === 'vergangen' ? n.ruBe : `${beRuW} ${n.ru}`
    const uk2 = wq === 'was'
      ? `Що ${p.ukHave} ${tense === 'praesens' ? 'є' : tense === 'vergangen' ? 'було' : 'буде'}?`
      : `${whoUk} ${npUk}?`
    const ru2 = wq === 'was'
      ? `Что ${p.ruHave} ${tense === 'praesens' ? 'есть' : tense === 'vergangen' ? 'было' : 'будет'}?`
      : `${whoRu} ${npRu}?`
    return {
      de: de2, uk: uk2, ru: ru2, form, wq,
      tokens: tokensOf(de2),
      notes: wq === 'wer' ? [W_NOTE, WER_NOTE] : [W_NOTE],
      key: `build:${p.id}-haben-${n.id}-${tense}-quest-${wq}`,
    }
  }
  let de: string
  let uk: string
  let ru: string
  if (tense === 'praesens') {
    de = quest
      ? `${cap(HABEN_AUX[p.idx])} ${p.deS} ${obj}${end}`
      : `${cap(p.deS)} ${HABEN_AUX[p.idx]} ${obj}${end}`
    uk = neg
      ? `${cap(p.ukHave)} немає ${n.ukGen}${end}`
      : `${cap(p.ukHave)} є ${n.uk}${end}`
    ru = neg
      ? `${cap(p.ruHave)} нет ${n.ruGen}${end}`
      : `${cap(p.ruHave)} есть ${n.ru}${end}`
  } else if (tense === 'vergangen') {
    de = quest
      ? `${cap(HABEN_PRET[p.idx])} ${p.deS} ${obj}${end}`
      : `${cap(p.deS)} ${HABEN_PRET[p.idx]} ${obj}${end}`
    uk = neg ? `${cap(p.ukHave)} не було ${n.ukGen}${end}` : `${cap(p.ukHave)} ${n.ukBe}${end}`
    ru = neg ? `${cap(p.ruHave)} не было ${n.ruGen}${end}` : `${cap(p.ruHave)} ${n.ruBe}${end}`
  } else {
    de = quest
      ? `${cap(WERDEN[p.idx])} ${p.deS} ${obj} haben${end}`
      : `${cap(p.deS)} ${WERDEN[p.idx]} ${obj} haben${end}`
    uk = neg ? `${cap(p.ukHave)} не буде ${n.ukGen}${end}` : `${cap(p.ukHave)} ${BE_FUT_UK[n.g]} ${n.uk}${end}`
    ru = neg ? `${cap(p.ruHave)} не будет ${n.ruGen}${end}` : `${cap(p.ruHave)} ${BE_FUT_RU[n.gRu ?? n.g]} ${n.ru}${end}`
  }
  const notes: { uk: string; ru: string }[] = []
  if (quest) notes.push(Q_NOTE)
  notes.push({ uk: 'Кажуть «у мене є…», а в німецькій підмет — ich: ich habe …', ru: 'Говорят «у меня есть…», а в немецком подлежащее — ich: ich habe …' })
  if (neg)
    notes.push({ uk: 'Заперечення іменника — kein/keine (як артикль): keine Zeit.', ru: 'Отрицание существительного — kein/keine (как артикль): keine Zeit.' })
  if (tense === 'vergangen')
    notes.push({ uk: 'haben у минулому — Präteritum: hatte / hattest / hatte / hatten…', ru: 'haben в прошедшем — Präteritum: hatte / hattest / hatte / hatten…' })
  if (tense === 'zukunft')
    notes.push({ uk: 'Futur I: werde … haben — «haben» у кінці речення.', ru: 'Futur I: werde … haben — «haben» в конце предложения.' })
  return { de, uk, ru, form, tokens: tokensOf(de), notes, key: `build:${p.id}-haben-${n.id}-${tense}-${form}` }
}

// --- P3: перехідне дієслово + час + об'єкт ---

function buildTrans(pId: string, vId: string, nId: string, tId: string, tense: Tense, form: SentenceForm, wq?: WWord): Built {
  const p = pron(pId)
  const v = verb(vId)
  const n = noun(nId)
  const t = time(tId)
  if (!p || !v || !n || !t || !v.obj) throw new Error('trans: некоректні дані')
  const o = v.obj.find((x) => x.id === nId)
  if (!o) throw new Error('trans: цей іменник не поєднується з дієсловом')
  const neg = form === 'neg'
  const quest = form === 'quest'
  const end = quest ? '?' : '.'
  const ukObj = n.ukAkk
  const ruObj = n.ruAkk
  const ukT = t.first ? `${cap(t.uk)} ` : ''
  const ukTm = t.first ? '' : ` ${t.uk}`
  const ruT = t.first ? `${cap(t.ru)} ` : ''
  const ruTm = t.first ? '' : ` ${t.ru}`
  const su = subjUk(p)
  const sr = subjRu(p)
  // L2: коли речення починається часовою обставиною («Сьогодні …»),
  // займенник перекладу — з малої літери; cap лише на початку речення
  const suC = t.first ? su : cap(su)
  const srC = t.first ? sr : cap(sr)
  // переклад відмінюється за своїм індексом (man → множина, Sie → «ви»)
  const trIdx = p.idxTr ?? p.idx
  // W-питання: wer — до підмета (дієслово 3-тє лице, займенник зникає),
  // was — до додатка (додаток зникає), wann — без обставини часу, warum — усе речення
  if (quest && wq) {
    const wer = wq === 'wer'
    const idx = wer ? 2 : p.idx
    const dropT = wq === 'wann'
    const aux6 = v.aux === 'sein' ? SEIN_AUX : HABEN_AUX
    const verbW = tense === 'praesens' ? v.forms[idx] : tense === 'vergangen' ? aux6[idx] : WERDEN[idx]
    const tail = tense === 'vergangen' ? v.part : tense === 'zukunft' ? v.inf : ''
    const ukV = tense === 'praesens'
      ? v.uk6?.[wer ? 2 : trIdx] ?? ''
      : tense === 'vergangen'
        ? ukPastForm(v.ukPastM ?? '', wer ? 'm' : p.pk)
        : v.ukFut6?.[wer ? 2 : trIdx] ?? ''
    const ruV = tense === 'praesens'
      ? v.ru6?.[wer ? 2 : trIdx] ?? ''
      : tense === 'vergangen'
        ? ruPastForm(v.ruPastM ?? '', wer ? 'm' : p.pk)
        : ruFut(v, wer ? 2 : trIdx)
    const de2 = wJoin([
      WQ_DE[wq],
      verbW,
      wer ? '' : p.deS,
      dropT ? '' : t.de,
      wq === 'was' ? '' : o.np,
      tail,
    ]) + '?'
    const uk2 = wJoin([
      cap(WQ_UK[wq]),
      wer ? '' : p.ukL,
      dropT ? '' : t.uk,
      ukV,
      wq === 'was' ? '' : ukObj,
    ]) + '?'
    const ru2 = wJoin([
      cap(WQ_RU[wq]),
      wer ? '' : p.ruL,
      dropT ? '' : t.ru,
      ruV,
      wq === 'was' ? '' : ruObj,
    ]) + '?'
    return {
      de: de2, uk: uk2, ru: ru2, form, wq,
      tokens: tokensOf(de2),
      notes: wer ? [W_NOTE, WER_NOTE] : [W_NOTE],
      key: `build:${p.id}-${v.id}-${n.id}-${t.id}-${tense}-quest-${wq}`,
    }
  }
  let de: string
  let uk: string
  let ru: string
  // заперечення: неозначений об'єкт → kein (keinen Kaffee), з артиклем → nicht наприкінці
  const definite = /^(der|die|das|den) /.test(o.np)
  const objDe = neg && !definite ? keinAkkFor(n) : o.np
  const nichtEnd = neg && definite
  if (tense === 'praesens') {
    de = quest
      ? `${cap(v.forms[p.idx])} ${p.deS} ${t.de} ${objDe}${end}`
      : `${cap(p.deS)} ${v.forms[p.idx]} ${t.de} ${objDe}${nichtEnd ? ' nicht' : ''}${end}`
    uk = `${ukT}${suC}${ukTm} ${neg ? 'не ' : ''}${v.uk6?.[trIdx] ?? ''} ${ukObj}${end}`
    ru = `${ruT}${srC}${ruTm} ${neg ? 'не ' : ''}${v.ru6?.[trIdx] ?? ''} ${ruObj}${end}`
  } else if (tense === 'vergangen') {
    const aux = v.aux === 'sein' ? SEIN_AUX[p.idx] : HABEN_AUX[p.idx]
    de = quest
      ? `${cap(aux)} ${p.deS} ${t.de} ${objDe} ${v.part}${end}`
      : `${cap(p.deS)} ${aux} ${t.de} ${objDe} ${nichtEnd ? 'nicht ' : ''}${v.part}${end}`
    const ukV = ukPastForm(v.ukPastM ?? '', p.pk)
    const ruV = ruPastForm(v.ruPastM ?? '', p.pk)
    uk = `${ukT}${suC}${ukTm} ${neg ? 'не ' : ''}${ukV} ${ukObj}${end}`
    ru = `${ruT}${srC}${ruTm} ${neg ? 'не ' : ''}${ruV} ${ruObj}${end}`
  } else {
    de = quest
      ? `${cap(WERDEN[p.idx])} ${p.deS} ${t.de} ${objDe} ${v.inf}${end}`
      : `${cap(p.deS)} ${WERDEN[p.idx]} ${t.de} ${objDe} ${nichtEnd ? 'nicht ' : ''}${v.inf}${end}`
    uk = `${ukT}${suC}${ukTm} ${neg ? 'не ' : ''}${v.ukFut6?.[trIdx] ?? ''} ${ukObj}${end}`
    ru = `${ruT}${srC}${ruTm} ${neg ? 'не ' : ''}${ruFut(v, trIdx)} ${ruObj}${end}`
  }
  const notes: { uk: string; ru: string }[] = []
  if (quest) notes.push(Q_NOTE)
  if (tense === 'praesens')
    notes.push({ uk: 'Präsens: дієслово завжди на 2-й позиції (V2).', ru: 'Präsens: глагол всегда на 2-й позиции (V2).' })
  if (tense === 'vergangen' && v.aux === 'sein')
    notes.push({ uk: 'Рух у Perfekt іде з sein: bin … gegangen.', ru: 'Движение в Perfekt идёт с sein: bin … gegangen.' })
  if (tense === 'vergangen' && v.aux === 'haben')
    notes.push({ uk: 'Perfekt = habe/hast/… + … + Partizip II наприкінці (рамка).', ru: 'Perfekt = habe/hast/… + … + Partizip II в конце (рамка).' })
  if (tense === 'zukunft')
    notes.push({ uk: 'Futur I: werde/wirst/… + … + інфінітив наприкінці.', ru: 'Futur I: werde/wirst/… + … + инфинитив в конце.' })
  if (n.art === 'der' && o.np.startsWith('den'))
    notes.push({ uk: `Akkusativ: der → den — ${o.np}.`, ru: `Akkusativ: der → den — ${o.np}.` })
  if (neg && !definite)
    notes.push({ uk: `Заперечення об'єкта — kein (Akkusativ): ${keinAkkFor(n)}.`, ru: `Отрицание объекта — kein (Akkusativ): ${keinAkkFor(n)}.` })
  if (nichtEnd)
    notes.push({ uk: '«nicht» — в кінці речення: заперечуємо всю дію.', ru: '«nicht» — в конце предложения: отрицаем всё действие.' })
  return {
    de, uk, ru, form,
    tokens: tokensOf(de),
    notes,
    key: `build:${p.id}-${v.id}-${n.id}-${t.id}-${tense}-${form}`,
  }
}

// --- P3b: brauchen — переклад «мені потрібен …» ---

const NEED_PRET = ['brauchte', 'brauchtest', 'brauchte', 'brauchten', 'brauchtet', 'brauchten']

function buildNeed(pId: string, vId: string, nId: string, tense: Tense, form: SentenceForm, wq?: WWord): Built {
  const p = pron(pId)
  const v = verb(vId)
  const n = noun(nId)
  if (!p || !v || !n) throw new Error('need: некоректні дані')
  const neg = form === 'neg'
  const quest = form === 'quest'
  const end = quest ? '?' : '.'
  const np = v.obj?.find((x) => x.id === nId)?.np ?? n.de
  const keinAkk = n.art === 'der' ? 'keinen' : n.art === 'die' ? 'keine' : 'kein'
  const g = n.g
  const gRu = n.gRu ?? n.g
  const beUk = WAS_UK[g]
  const beRu = WAS_RU[gRu]
  const futUk = BE_FUT_UK[g]
  const futRu = BE_FUT_RU[gRu]
  // W-питання: wer → «Кому потрібен …?», was → «Що потрібно?» (без іменника),
  // wann/warum — до всього речення
  if (quest && wq) {
    const idx = wq === 'wer' ? 2 : p.idx
    const verbW = tense === 'praesens' ? v.forms[idx] : tense === 'vergangen' ? NEED_PRET[idx] : WERDEN[idx]
    const de2 = wJoin([
      WQ_DE[wq],
      verbW,
      wq === 'wer' ? '' : p.deS,
      wq === 'was' ? '' : np,
      tense === 'zukunft' ? 'brauchen' : '',
    ]) + '?'
    const needUk = tense === 'praesens' ? n.ukNeed : tense === 'vergangen' ? `${beUk} ${n.ukNeed}` : n.ukNeed.replace(/^(потріб\S+)\s/, `$1 ${futUk} `)
    const needRu = tense === 'praesens' ? n.ruNeed : tense === 'vergangen' ? `${beRu} ${n.ruNeed}` : n.ruNeed.replace(/^(нуж\S+)\s/, `$1 ${futRu} `)
    const uk2 = wq === 'wer'
      ? `Кому ${needUk}?`
      : wq === 'was'
        ? `Що ${p.ukNeed} ${tense === 'praesens' ? 'потрібно' : tense === 'vergangen' ? 'було потрібно' : 'буде потрібно'}?`
        : `${cap(WQ_UK[wq])} ${p.ukNeed} ${needUk}?`
    const ru2 = wq === 'wer'
      ? `Кому ${needRu}?`
      : wq === 'was'
        ? `Что ${p.ruNeed} ${tense === 'praesens' ? 'нужно' : tense === 'vergangen' ? 'было нужно' : 'будет нужно'}?`
        : `${cap(WQ_RU[wq])} ${p.ruNeed} ${needRu}?`
    return {
      de: de2, uk: uk2, ru: ru2, form, wq,
      tokens: tokensOf(de2),
      notes: wq === 'wer' ? [W_NOTE, WER_NOTE] : [W_NOTE],
      key: `build:${p.id}-brauchen-${n.id}-${tense}-quest-${wq}`,
    }
  }
  let de: string
  let uk: string
  let ru: string
  if (tense === 'praesens') {
    de = quest
      ? `${cap(v.forms[p.idx])} ${p.deS} ${np}${end}`
      : `${cap(p.deS)} ${v.forms[p.idx]} ${neg ? `${keinAkk} ${n.de}` : np}${end}`
    uk = `${cap(p.ukNeed)} ${neg ? 'не ' : ''}${n.ukNeed}${end}`
    ru = `${cap(p.ruNeed)} ${neg ? 'не ' : ''}${n.ruNeed}${end}`
  } else if (tense === 'vergangen') {
    de = quest
      ? `${cap(NEED_PRET[p.idx])} ${p.deS} ${np}${end}`
      : `${cap(p.deS)} ${NEED_PRET[p.idx]} ${neg ? `${keinAkk} ${n.de}` : np}${end}`
    uk = `${cap(p.ukNeed)} ${neg ? 'не ' : ''}${beUk} ${n.ukNeed}${end}`
    ru = `${cap(p.ruNeed)} ${neg ? 'не ' : ''}${beRu} ${n.ruNeed}${end}`
  } else {
    de = quest
      ? `${cap(WERDEN[p.idx])} ${p.deS} ${np} brauchen${end}`
      : `${cap(p.deS)} ${WERDEN[p.idx]} ${np} ${neg ? 'nicht ' : ''}brauchen${end}`
    uk = `${cap(p.ukNeed)} ${neg ? 'не ' : ''}${n.ukNeed.replace(/^(потріб\S+)\s/, `$1 ${futUk} `)}${end}`
    ru = `${cap(p.ruNeed)} ${neg ? 'не ' : ''}${n.ruNeed.replace(/^(нуж\S+)\s/, `$1 ${futRu} `)}${end}`
  }
  const notes: { uk: string; ru: string }[] = []
  if (quest) notes.push(Q_NOTE)
  notes.push({ uk: 'brauchen перекладається як «мені потрібно»: Ich brauche Zeit.', ru: 'brauchen переводится как «мне нужно»: Ich brauche Zeit.' })
  if (neg)
    notes.push({ uk: 'Заперечення — kein/keine/keinen перед іменником (Akkusativ).', ru: 'Отрицание — kein/keine/keinen перед существительным (Akkusativ).' })
  if (tense === 'vergangen')
    notes.push({ uk: 'Präteritum: brauchte — brauchen у минулому правильний.', ru: 'Präteritum: brauchte — brauchen в прошедшем правильный.' })
  if (tense === 'zukunft')
    notes.push({ uk: 'Futur I: werde … brauchen — інфінітив наприкінці.', ru: 'Futur I: werde … brauchen — инфинитив в конце.' })
  return {
    de, uk, ru, form,
    tokens: tokensOf(de),
    notes,
    key: `build:${p.id}-brauchen-${n.id}-${tense}-${form}`,
  }
}

// --- P4: рух (gehen / kommen) + час ---

function buildMove(pId: string, vId: string, tId: string, tense: Tense, form: SentenceForm, wq?: WWord): Built {
  const p = pron(pId)
  const v = verb(vId)
  const t = time(tId)
  if (!p || !v || !t || v.kind !== 'move') throw new Error('move: потрібні займенник, gehen/kommen і час')
  const neg = form === 'neg'
  const quest = form === 'quest'
  const end = quest ? '?' : '.'
  const ukT = t.first ? `${cap(t.uk)} ` : ''
  const ukTm = t.first ? '' : ` ${t.uk}`
  const ruT = t.first ? `${cap(t.ru)} ` : ''
  const ruTm = t.first ? '' : ` ${t.ru}`
  const su = subjUk(p)
  const sr = subjRu(p)
  // L2: якщо часова обставина перша — займенник перекладу з малої
  const suC = t.first ? su : cap(su)
  const srC = t.first ? sr : cap(sr)
  // переклад відмінюється за своїм індексом (man → множина, Sie → «ви»)
  const trIdx = p.idxTr ?? p.idx
  // W-питання: wohin (gehen/fahren), woher (kommen), wann (без часу), warum
  if (quest && wq) {
    const dropT = wq === 'wann'
    const tDe = dropT ? '' : ` ${t.de}`
    const tUk = dropT ? '' : ` ${t.uk}`
    const tRu = dropT ? '' : ` ${t.ru}`
    let verbW: string
    let ukV: string
    let ruV: string
    let de2: string
    if (tense === 'praesens') {
      verbW = v.forms[p.idx]
      ukV = v.uk6?.[trIdx] ?? ''
      ruV = v.ru6?.[trIdx] ?? ''
      de2 = `${WQ_DE[wq]} ${verbW} ${p.deS}${tDe}?`
    } else if (tense === 'vergangen') {
      verbW = SEIN_AUX[p.idx]
      ukV = ukPastForm(v.ukPastM ?? '', p.pk)
      ruV = ruPastForm(v.ruPastM ?? '', p.pk)
      de2 = `${WQ_DE[wq]} ${verbW} ${p.deS}${tDe} ${v.part}?`
    } else {
      verbW = WERDEN[p.idx]
      ukV = v.ukFut6?.[trIdx] ?? ''
      ruV = ruFut(v, trIdx)
      de2 = `${WQ_DE[wq]} ${verbW} ${p.deS}${tDe} ${v.inf}?`
    }
    const notes: { uk: string; ru: string }[] = [W_NOTE]
    if (wq === 'wohin')
      notes.push({ uk: 'wohin — «куди?» (напрямок руху). Відповідь: nach/zu/in + місто чи місце.', ru: 'wohin — «куда?» (направление движения). Ответ: nach/zu/in + город или место.' })
    if (wq === 'woher')
      notes.push({ uk: 'woher — «звідки?» (початок руху). Відповідь: aus + місто/країна.', ru: 'woher — «откуда?» (начало движения). Ответ: aus + город/страна.' })
    if (wq === 'wann' || wq === 'warum')
      notes.push({ uk: 'wann — «коли?» (час), warum — «чому?» (причина).', ru: 'wann — «когда?» (время), warum — «почему?» (причина).' })
    return {
      de: de2,
      uk: `${cap(WQ_UK[wq])} ${p.ukL}${tUk} ${ukV}?`,
      ru: `${cap(WQ_RU[wq])} ${p.ruL}${tRu} ${ruV}?`,
      form, wq,
      tokens: tokensOf(de2),
      notes,
      key: `build:${p.id}-${v.id}-${t.id}-${tense}-quest-${wq}`,
    }
  }
  let de: string
  let uk: string
  let ru: string
  if (tense === 'praesens') {
    de = quest
      ? `${cap(v.forms[p.idx])} ${p.deS} ${t.de}${end}`
      : `${cap(p.deS)} ${v.forms[p.idx]} ${t.de}${neg ? ' nicht' : ''}${end}`
    uk = `${ukT}${suC}${ukTm} ${neg ? 'не ' : ''}${v.uk6?.[trIdx] ?? ''}${end}`
    ru = `${ruT}${srC}${ruTm} ${neg ? 'не ' : ''}${v.ru6?.[trIdx] ?? ''}${end}`
  } else if (tense === 'vergangen') {
    de = quest
      ? `${cap(SEIN_AUX[p.idx])} ${p.deS} ${t.de} ${v.part}${end}`
      : `${cap(p.deS)} ${SEIN_AUX[p.idx]} ${t.de} ${neg ? 'nicht ' : ''}${v.part}${end}`
    uk = `${ukT}${suC}${ukTm} ${neg ? 'не ' : ''}${ukPastForm(v.ukPastM ?? '', p.pk)}${end}`
    ru = `${ruT}${srC}${ruTm} ${neg ? 'не ' : ''}${ruPastForm(v.ruPastM ?? '', p.pk)}${end}`
  } else {
    de = quest
      ? `${cap(WERDEN[p.idx])} ${p.deS} ${t.de} ${v.inf}${end}`
      : `${cap(p.deS)} ${WERDEN[p.idx]} ${t.de} ${neg ? 'nicht ' : ''}${v.inf}${end}`
    uk = `${ukT}${suC}${ukTm} ${neg ? 'не ' : ''}${v.ukFut6?.[trIdx] ?? ''}${end}`
    ru = `${ruT}${srC}${ruTm} ${neg ? 'не ' : ''}${ruFut(v, trIdx)}${end}`
  }
  const notes: { uk: string; ru: string }[] = []
  if (quest) notes.push(Q_NOTE)
  if (tense === 'praesens')
    notes.push({ uk: 'Просто: підмет + дієслово + обставина часу.', ru: 'Просто: подлежащее + глагол + обстоятельство времени.' })
  if (tense === 'vergangen')
    notes.push({ uk: 'gehen/kommen у Perfekt — завжди з sein: bin … gegangen/gekommen.', ru: 'gehen/kommen в Perfekt — всегда с sein: bin … gegangen/gekommen.' })
  if (tense === 'zukunft')
    notes.push({ uk: 'Futur I: werde … gehen — інфінітив наприкінці.', ru: 'Futur I: werde … gehen — инфинитив в конце.' })
  if (neg)
    notes.push({ uk: '«nicht» наприкінці (перед Partizip II / інфінітивом).', ru: '«nicht» в конце (перед Partizip II / инфинитивом).' })
  return {
    de, uk, ru, form,
    tokens: tokensOf(de),
    notes,
    key: `build:${p.id}-${v.id}-${t.id}-${tense}-${form}`,
  }
}

/** Питальні слова, які пасують до схеми цього дієслова */
export function wqFor(v: CVerb): WWord[] {
  if (v.kind === 'sein') return ['wie', 'warum'] // підмет-іменник: питаємо про ознаку/причину
  if (v.kind === 'move') {
    // woher — лише kommen (звідки приходять), wohin — gehen/fahren (куди йдуть/їдуть)
    if (v.id === 'kommen') return ['woher', 'wann', 'warum']
    return ['wohin', 'wann', 'warum']
  }
  return ['wer', 'was', 'wann', 'warum'] // haben / перехідні / brauchen
}

/** Головна функція: зібрати речення за вибором користувача. */
export function buildSentence(input: BuildInput): Built {
  const v = verb(input.verb ?? '')
  if (!v) throw new Error('Оберіть дієслово')
  const wq = input.form === 'quest' ? input.wq ?? undefined : undefined
  if (wq && !wqFor(v).includes(wq))
    throw new Error(`Питальне слово «${WQ_DE[wq]}» не пасує до цієї схеми (${v.inf})`)
  if (v.kind === 'sein') return buildSein(input.noun ?? '', input.adj ?? '', input.tense, input.form, wq)
  if (v.kind === 'haben') return buildHaben(input.pron ?? '', input.noun ?? '', input.tense, input.form, wq)
  if (v.kind === 'need') return buildNeed(input.pron ?? '', v.id, input.noun ?? '', input.tense, input.form, wq)
  if (v.kind === 'move')
    return buildMove(input.pron ?? '', v.id, input.time ?? DEFAULT_TIME[input.tense], input.tense, input.form, wq)
  return buildTrans(input.pron ?? '', v.id, input.noun ?? '', input.time ?? DEFAULT_TIME[input.tense], input.tense, input.form, wq)
}

// --- допоміжне для UI ---

/** Що вибирає користувач для цього дієслова: 'adj' | 'noun' | 'none' */
export function slotFor(v: CVerb): 'adj' | 'noun' | 'none' {
  if (v.kind === 'sein') return 'adj'
  if (v.kind === 'move') return 'none'
  return 'noun' // haben / trans / need
}

/** Іменники, дозволені з цим дієсловом (порожньо = будь-який) */
export function allowedNouns(v: CVerb): string[] {
  if (v.kind === 'haben') return NOUNS_C.filter((n) => n.habNp).map((n) => n.id)
  if (!v.obj) return []
  return v.obj.map((o) => o.id)
}

const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)]

/** Випадкове граматично коректне речення (для режиму «Тренувати») */
export function randomBuilt(): Built {
  for (let i = 0; i < 60; i++) {
    try {
      const v = pick(VERBS_C)
      const tense = pick<Tense>(['praesens', 'vergangen', 'zukunft'])
      const r = Math.random()
      const form: SentenceForm = r < 0.3 ? 'quest' : r < 0.55 ? 'neg' : 'pos'
      // серед питальних ~40 % — W-питання з питальним словом
      const wq = form === 'quest' && Math.random() < 0.4 ? pick(wqFor(v)) : undefined
      if (v.kind === 'sein') {
        return buildSentence({ verb: v.id, noun: pick(NOUNS_C).id, adj: pick(ADJS_C).id, tense, form, wq })
      }
      if (v.kind === 'move') {
        const ts = TIMES_C.filter((t) => t.tenses.includes(tense))
        return buildSentence({ verb: v.id, pron: pick(PRONOUNS_C).id, time: pick(ts).id, tense, form, wq })
      }
      const allowed = allowedNouns(v)
      if (!allowed.length) continue
      const ts = TIMES_C.filter((t) => t.tenses.includes(tense))
      return buildSentence({
        verb: v.id,
        pron: pick(PRONOUNS_C).id,
        noun: pick(allowed),
        time: pick(ts).id,
        tense,
        form,
        wq,
      })
    } catch {
      /* спробувати ще раз */
    }
  }
  return buildSentence({ verb: 'lesen', pron: 'ich', noun: 'buch', time: 'heute', tense: 'praesens', form: 'pos' })
}
