// ============================================================
// ГЕНЕРАТОРИ ВПРАВ ДОВІДКОВИХ ВКЛАДОК (напрямок D, таблиця 11):
//   • Займенники — вибрати форму за особою/відмінком (7 таблиць,
//     112 форм); для присвійних — справжні речення-фрейми
//   • Прийменники — вставити прийменник у приклад із підказкою
//     відмінка (5 груп, 38 прийменників, приклади)
//   • Граматика — мініпитання з таблиць карток (26 карток з
//     таблицями), по 3–5 питань на картку
// Чисті функції без DOM — імпортуються тестами (npm test) і
// компонентами вкладок. Прогрес — через record(key, ok, kind):
// 'pron' / 'prep' / 'grammar' (gamify.ts).
// ============================================================

import { PRON_TABLES } from './deutsch-pronouns'
import { PREP_GROUPS } from './deutsch-preps'
import { GRAMMAR, type GTable } from './deutsch-grammar'
import { getLang, type Bi } from './i18n'

export type DrillQ = {
  /** Стабільний ключ прогресу (words-сховище trainer'а) */
  key: string
  /** Текст питання: речення з пропуском або промпт «форма → відмінок» */
  prompt: string
  /** Двомовний рядок під питанням (переклад речення або пояснення) */
  promptBi?: { uk: string; ru: string }
  /** Варіанти відповіді (без перемішування — компонент перемішує) */
  options: string[]
  /** Правильна відповідь (завжди в options) */
  answer: string
  /** Чип-підказка над варіантами: відмінок тощо */
  hint?: string
}

/** Клітинка таблиці → текст поточною мовою (напрямок E) */
function S(v: string | Bi | null | undefined): string {
  if (v == null) return ''
  return typeof v === 'string' ? v : v[getLang()]
}

/** Німецька частина клітинки (для озвучки/відповіді): «mein — мій» → «mein» */
function dePart(v: string | Bi | null | undefined): string {
  return S(v).split(' — ')[0].trim()
}

// ---------- дрібне ----------

/** Перемішування з опційним детермінованим rng (для тестів) */
export function drillShuffle<T>(arr: T[], rng: () => number = Math.random): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function caseName(headCell: string): string {
  return headCell.split('·')[0].trim()
}

// ---------- ЗАЙМЕННИКИ ----------

/** Речення-фрейми для присвійних (таблиця mein-): рід → речення за відмінком.
 *  Пл. Dativ: іменник отримує -n (mit meinen Kindern). */
const POSSESSIVE_FRAMES: Record<string, Record<number, (noun: string) => string>> = {
  Nom: {
    0: (n) => `___ ${n} wohnt in Berlin.`,
    1: (n) => `___ ${n} arbeitet viel.`,
    2: (n) => `___ ${n} spielt im Park.`,
    3: (n) => `___ ${n} warten am Bahnhof.`,
  },
  Akk: {
    0: (n) => `Ich sehe ___ ${n}.`,
    1: (n) => `Ich besuche ___ ${n}.`,
    2: (n) => `Ich frage ___ ${n}.`,
    3: (n) => `Ich sehe ___ ${n}.`,
  },
  Dat: {
    0: (n) => `Ich helfe ___ ${n}.`,
    1: (n) => `Ich schenke ___ ${n} Blumen.`,
    2: (n) => `Ich gebe ___ ${n} Wasser.`,
    3: (n) => `Ich helfe ___ ${n}en.`,
  },
  Gen: {
    0: (n) => `Das ist das Auto ___ ${n}es.`,
    1: (n) => `Das ist das Auto ___ ${n}.`,
    2: (n) => `Das ist das Auto ___ ${n}es.`,
    3: (n) => `Das ist das Auto ___ ${n}.`,
  },
}

const POSSESSIVE_GEN_NOUN: Record<string, string> = {
  Mann: 'Mannes',
  Kind: 'Kindes',
  Frau: 'Frau',
  Leute: 'Leute',
}

/** Повна назва відмінка → короткий ключ фреймів */
const CASE_SHORT: Record<string, string> = {
  Nominativ: 'Nom',
  Akkusativ: 'Akk',
  Dativ: 'Dat',
  Genitiv: 'Gen',
}

/**
 * Одне питання «вибрати форму» з таблиці займенників.
 * ti/ri/ci — індекси таблиці/рядка/відмінка; для таблиці
 * відмінювання mein- речення-фрейм, для решти промпт
 * «особа → відмінок». null — клітинка порожня (форми немає).
 */
export function buildPronQuestion(ti: number, ri: number, ci: number): DrillQ | null {
  const t = PRON_TABLES[ti]
  const row = t?.rows[ri]
  if (!t || !row) return null

  if (t.id === 'possessive-map') {
    // хто → чий: відповідь — німецька частина клітинки до « — »
    const answer = dePart(row.cells[0])
    if (!answer) return null
    const pool = t.rows
      .map((r) => dePart(r.cells[0]))
      .filter((v) => !!v && v !== answer)
    const opts = [...new Set(pool)].slice(0, 3)
    if (opts.length < 3) return null
    return {
      key: `pron:${t.id}/${ri}/0`,
      prompt: `${row.label.uk} → чий?`,
      promptBi: { uk: 'Присвійне слово власника', ru: 'Притяжательное слово владельца' },
      options: [answer, ...opts],
      answer,
      hint: 'possessiv',
    }
  }

  const correct = row.cells[ci]
  if (correct == null || typeof correct !== 'string' || !correct.trim()) return null

  if (t.id === 'possessive') {
    // відмінювання mein-: речення за родом іменника
    const m = /\((\w+)\)/.exec(row.label.uk)
    const noun = m?.[1] ?? 'Mann'
    const short = CASE_SHORT[caseName(S(t.head[ci + 1]))] ?? 'Nom'
    const frameRow = POSSESSIVE_FRAMES[short]
    if (!frameRow) return null
    const genNoun = POSSESSIVE_GEN_NOUN[noun] ?? noun
    const frame = ci === 3 ? frameRow[ci](genNoun) : frameRow[ci](noun)
    // дистрактори — всі форми mein- (набір плутанини: mein/meine/meinen/meinem/meines)
    const pool = [...new Set(t.rows.flatMap((r) => r.cells).filter((v): v is string => typeof v === 'string' && v !== correct))]
    const opts = drillShuffle(pool).slice(0, 3)
    if (opts.length < 3) return null
    return {
      key: `pron:${t.id}/${ri}/${ci}`,
      prompt: frame,
      promptBi: { uk: `Форма mein- · ${row.label.uk}`, ru: `Форма mein- · ${row.label.ru}` },
      options: [correct, ...opts],
      answer: correct,
      hint: caseName(S(t.head[ci + 1])),
    }
  }

  // решта таблиць: «особа → відмінок», відповідь — форма
  const caseHead = caseName(S(t.head[ci + 1]))
  // пул дистракторів: та сама колонка (того ж відмінка) → той самий
  // рядок → вся таблиця (парадигма форм займенників)
  const poolCol = t.rows.map((r) => r.cells[ci]).filter((v): v is string => typeof v === 'string' && v !== correct)
  const poolRow = row.cells.filter((v): v is string => typeof v === 'string' && v !== correct)
  const poolTable = t.rows.flatMap((r) => r.cells).filter((v): v is string => typeof v === 'string' && v !== correct)
  const opts: string[] = []
  for (const v of [...drillShuffle(poolCol), ...drillShuffle(poolRow), ...drillShuffle(poolTable)]) {
    if (!opts.includes(v) && opts.length < 3) opts.push(v)
  }
  if (opts.length < 3) return null
  return {
    key: `pron:${t.id}/${ri}/${ci}`,
    prompt: `„${row.label.uk}“ → ${caseName(caseHead)}`,
    promptBi: { uk: `Таблиця: ${t.title.uk}`, ru: `Таблиця: ${t.title.ru}` },
    options: [correct, ...opts],
    answer: correct,
      hint: caseHead,
    }
  }

/** Кількість питань, доступних у таблиці займенників */
export function pronQuestionCount(): number {
  let n = 0
  for (const [ti, t] of PRON_TABLES.entries()) {
    for (const [ri, row] of t.rows.entries()) {
      if (t.id === 'possessive-map') { if (row.cells[0]) n++; continue }
      for (let ci = 0; ci < row.cells.length; ci++) if (row.cells[ci]) n++
    }
  }
  return n
}

/** Раунд із N випадкових питань займенників */
export function buildPronRound(count: number, rng: () => number = Math.random): DrillQ[] {
  const combos: [number, number, number][] = []
  for (const [ti, t] of PRON_TABLES.entries()) {
    for (const [ri, row] of t.rows.entries()) {
      if (t.id === 'possessive-map') { combos.push([ti, ri, -1]); continue }
      for (let ci = 0; ci < row.cells.length; ci++) if (row.cells[ci]) combos.push([ti, ri, ci])
    }
  }
  const out: DrillQ[] = []
  for (const [ti, ri, ci] of drillShuffle(combos, rng).slice(0, count)) {
    const q = buildPronQuestion(ti, ri, ci)
    if (q) out.push(q)
  }
  return out
}

// ---------- ПРИЙМЕННИКИ ----------

const GROUP_CASE_MAP: Record<string, string> = { akk: 'Akk', dat: 'Dat', wechsel: 'Akk/Dat', gen: 'Gen' }

/** Останнє слово прийменника до позначки відмінка: «warten auf + Akk» → «auf» */
function prepTarget(de: string): string {
  return de.split('+')[0].trim().split(' ').pop()!.toLowerCase()
}

/** Скорочення zum/am/im… відповідають самому прийменнику (zu/an/in…) */
const CONTRACTION: Record<string, string> = {
  zum: 'zu', zur: 'zu', am: 'an', ans: 'an', ins: 'in', im: 'in', beim: 'bei', vom: 'von',
}

/**
 * Питання «вставити прийменник»: речення-приклад із пропуском,
 * переклад і підказка відмінка. Пошук цілі — по словах (без \b:
 * юнікод ü/ä не є «словесними» для JS-границі).
 */
export function buildPrepQuestion(gi: number, pi: number, ei: number): DrillQ | null {
  const g = PREP_GROUPS[gi]
  const p = g?.preps[pi]
  const ex = p?.ex[ei]
  if (!g || !p || !ex) return null
  const target = prepTarget(p.de)

  // пул однослівних цілей: спершу та сама група (схильні плутати)
  const allWords = PREP_GROUPS.flatMap((g2) => g2.preps.map((p2) => prepTarget(p2.de)))
  const sameGroup = allWords.filter((w) => g.preps.some((p2) => prepTarget(p2.de) === w) && w !== target)
  const others = allWords.filter((w) => w !== target && !sameGroup.includes(w))
  const opts: string[] = []
  for (const w of [...drillShuffle([...new Set(sameGroup)]), ...drillShuffle([...new Set(others)])]) {
    if (!opts.includes(w) && opts.length < 3) opts.push(w)
  }
  if (opts.length < 3) return null

  // знайти ціль у реченні: точне слово або скорочення (zum → zu)
  const words = ex.de.split(' ')
  const idx = words.findIndex((w) => {
    const clean = w.replace(/[.,!?;:…]/g, '').toLowerCase()
    return clean === target || CONTRACTION[clean] === target
  })
  if (idx < 0) return null
  words[idx] = '______'

  const hint = ex.tag ?? GROUP_CASE_MAP[g.id]
  return {
    key: `prep:${g.id}/${p.de}/${ei}`,
    prompt: words.join(' '),
    promptBi: { uk: ex.uk, ru: ex.ru },
    options: [target, ...opts],
    answer: target,
    hint,
  }
}

/** Раунд із N випадкових питань прийменників */
export function buildPrepRound(count: number, rng: () => number = Math.random): DrillQ[] {
  const combos: [number, number, number][] = []
  for (const [gi, g] of PREP_GROUPS.entries()) {
    for (const [pi, p] of g.preps.entries()) {
      for (const [ei] of p.ex.entries()) combos.push([gi, pi, ei])
    }
  }
  const out: DrillQ[] = []
  for (const [gi, pi, ei] of drillShuffle(combos, rng).slice(0, count)) {
    const q = buildPrepQuestion(gi, pi, ei)
    if (q) out.push(q)
  }
  return out
}

// ---------- ГРАМАТИКА ----------

/**
 * Мініпитання картки граматики з її таблиць: «„форма“ → колонка».
 * Спершу по одному питанню на рядок; якщо картка коротка —
 * додаємо інші колонки. max — стеля (аудит: 3–5 на картку).
 */
export function buildGrammarQuestions(cardId: string, max = 5, rng: () => number = Math.random): DrillQ[] {
  const card = GRAMMAR.find((c) => c.id === cardId)
  if (!card?.tables?.length) return []
  const qs: DrillQ[] = []
  const seen = new Set<string>()

  const pushFor = (ti: number, tbl: GTable, ri: number, ci: number): void => {
    const row = tbl.rows[ri]
    const correct = S(row[ci])
    if (!correct.trim()) return
    const key = `grammar:${card.id}:${ti}:${ri}:${ci}`
    if (seen.has(key)) return
    const head = S(tbl.head[ci] ?? tbl.head[0]).trim()
    // варіанти — текст поточної мови; клітинки колонки однакової природи
    const pool = [...new Set(tbl.rows.map((r) => S(r[ci])).filter((v) => v.trim() && v !== correct))]
    // мінімум 1 дистрактор: 3-рядкові таблиці дають 2 варіанти — це чесний бінарний/тринарний вибір
    if (pool.length < 1) return
    seen.add(key)
    qs.push({
      key,
      prompt: `„${S(row[0])}“ → ${head}`,
      options: [correct, ...drillShuffle(pool, rng).slice(0, 3)],
      answer: correct,
      promptBi: { uk: card.title.uk, ru: card.title.ru },
    })
  }

  // прохід 1: перший осмислений стовпець кожного рядка
  card.tables.forEach((tbl, ti) => {
    tbl.rows.forEach((row, ri) => {
      for (let ci = 1; ci < row.length; ci++) {
        if (S(row[ci]).trim()) { pushFor(ti, tbl, ri, ci); break }
      }
    })
  })
  // прохід 2: короткі картки добираємо іншими стовпцями
  if (qs.length < 3) {
    card.tables.forEach((tbl, ti) => {
      tbl.rows.forEach((row, ri) => {
        for (let ci = 1; ci < row.length; ci++) {
          if (S(row[ci]).trim()) pushFor(ti, tbl, ri, ci)
        }
      })
    })
  }
  return qs.length <= max ? qs : drillShuffle(qs, rng).slice(0, max)
}
