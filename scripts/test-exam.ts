// ============================================================
// Тест симулятора екзамену: генеруємо варіанти для трьох
// рівнів і перевіряємо структуру (25 питань, 5 частин),
// унікальність, валідність відповідей і гігієну мов uk/ru.
// Запуск: bun scripts/test-exam.ts
// ============================================================

import { buildExam, PART_META, EXAM_SIZE, GRAM_BANK, READINGS, READING_QS, type ExamQ } from '../src/lib/deutsch-exam'
import { ALL_WORDS, displayDe, isPhraseTopic, type Word } from '../src/lib/deutsch-data'

const ukBad = /[ЭэЫыЁё]/
const ruBad = /[ЇїІіЄєҐґ]/

const trUk = (w: Word) => w.uk
const trRu = (w: Word) => w.ru
const tUk = (b: { uk: string; ru: string }) => b.uk
const tRu = (b: { uk: string; ru: string }) => b.ru

let failures = 0
function fail(msg: string) {
  failures++
  console.error(`✗ ${msg}`)
}

function checkPaper(level: 'A1' | 'A2' | 'B1', tr: (w: Word) => string, t: (b: { uk: string; ru: string }) => string, lang: 'uk' | 'ru') {
  for (let run = 1; run <= 5; run++) {
    const paper = buildExam(level, tr, t)
    const qs = paper.questions

    if (qs.length !== EXAM_SIZE) fail(`${level} #${run}: питань ${qs.length}, очікували ${EXAM_SIZE}`)

    const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
    for (const q of qs) counts[q.part]++
    const expect = { 1: 8, 2: 5, 3: 6, 4: 3, 5: 3 }
    for (const p of [1, 2, 3, 4, 5]) {
      if (counts[p] !== expect[p as keyof typeof expect]) fail(`${level} #${run}: частина ${p} — ${counts[p]} питань, очікували ${expect[p as keyof typeof expect]}`)
    }

    const prompts = new Set<string>()
    for (const q of qs) {
      if (!q.options.length) fail(`${level} #${run}: порожні варіанти: ${q.prompt}`)
      if (q.correct < 0 || q.correct >= q.options.length) fail(`${level} #${run}: некоректний індекс відповіді: ${q.prompt}`)
      if (new Set(q.options).size !== q.options.length) fail(`${level} #${run}: дублікати варіантів: ${q.options.join(' | ')}`)
      if (q.part === 2 && q.options.length === 3 && !['der', 'die', 'das'].every((a) => q.options.includes(a)))
        fail(`${level} #${run}: артиклеві варіанти неповні: ${q.options.join(' | ')}`)
      if (lang === 'uk' && ukBad.test(q.prompt)) fail(`${level} #${run}: рос. літери в uk-промпті: "${q.prompt}"`)
      if (lang === 'ru' && ruBad.test(q.prompt)) fail(`${level} #${run}: укр. літери в ru-промпті: "${q.prompt}"`)
      prompts.add(q.prompt)
    }
    if (prompts.size !== qs.length) fail(`${level} #${run}: повтори промптів (${prompts.size}/${qs.length})`)

    // читання: 3 питання мають посилатися на той самий текст
    const readings = new Set(qs.filter((q) => q.part === 5).map((q) => q.reading?.id))
    if (readings.size !== 1) fail(`${level} #${run}: у частині 5 різні тексти: ${[...readings].join(',')}`)

    // прогрес: у wordRef-питань валідний ключ
    for (const q of qs) {
      if (q.wordRef && !q.recKind) fail(`${level} #${run}: wordRef без recKind: ${q.prompt}`)
    }
  }
}

// метадані частин — гігієна мов
for (const p of [1, 2, 3, 4, 5] as const) {
  const m = PART_META[p]
  if (ukBad.test(m.name.uk) || ukBad.test(m.hint.uk)) fail(`PART_META ${p}: рос. літери в uk`)
  if (ruBad.test(m.name.ru) || ruBad.test(m.hint.ru)) fail(`PART_META ${p}: укр. літери в ru`)
}

checkPaper('A1', trUk, tUk, 'uk')
checkPaper('A1', trRu, tRu, 'ru')
checkPaper('A2', trUk, tUk, 'uk')
checkPaper('A2', trRu, tRu, 'ru')
checkPaper('B1', trUk, tUk, 'uk')
checkPaper('B1', trRu, tRu, 'ru')

// ---------- банки даних: розміри (напрямок B) і гігієна мов ----------
for (const level of ['A1', 'A2', 'B1'] as const) {
  const gb = GRAM_BANK[level]
  if (gb.length < 25) fail(`банк граматики ${level}: ${gb.length} питань, а має бути ≥ 25 (напрямок B)`)
  const seenPrompts = new Set<string>()
  for (const g of gb) {
    if (ukBad.test(g.prompt.uk)) fail(`GRAM_BANK ${level}: рос. літери в uk-промпті`)
    if (ruBad.test(g.prompt.ru)) fail(`GRAM_BANK ${level}: укр. літери в ru-промпті`)
    if (g.correct < 0 || g.correct >= g.options.length) fail(`GRAM_BANK ${level}: некоректний correct: ${g.prompt.uk}`)
    if (new Set(g.options).size !== g.options.length) fail(`GRAM_BANK ${level}: дублікати варіантів: ${g.options.join(' | ')}`)
    seenPrompts.add(g.prompt.uk)
  }
  if (seenPrompts.size !== gb.length) fail(`GRAM_BANK ${level}: повтори промптів у банку`)
  const texts = READINGS[level]
  if (texts.length < 4) fail(`тексти читання ${level}: ${texts.length}, а має бути ≥ 4 (напрямок B)`)
  for (const t of texts) {
    const qs = READING_QS[t.id]
    if (!qs || qs.length !== 3) fail(`READING_QS ${t.id}: питань ${qs?.length ?? 0}, очікували 3`)
    for (const rq of qs ?? []) {
      if (ukBad.test(rq.q.uk)) fail(`READING_QS ${t.id}: рос. літери в uk-питанні`)
      if (ruBad.test(rq.q.ru)) fail(`READING_QS ${t.id}: укр. літери в ru-питанні`)
      if (new Set(rq.opts).size !== rq.opts.length) fail(`READING_QS ${t.id}: дублікати варіантів`)
      if (rq.correct < 0 || rq.correct >= rq.opts.length) fail(`READING_QS ${t.id}: некоректний correct`)
    }
  }
}
console.log(
  `Банки: граматика ${(['A1', 'A2', 'B1'] as const).map((l) => `${l}=${GRAM_BANK[l].length}`).join(' ')}` +
    ` · тексти читання ${(['A1', 'A2', 'B1'] as const).map((l) => `${l}=${READINGS[l].length}`).join(' ')}`,
)

// ---------- статистика: чесне перемішування (C3), позиції за частинами й
// походження дистракторів (напрямок B), різні дієслівні питання (H6) ----------
const N = 2000
// «свій» дистрактор = слово/форма того самого рівня (не фраза).
// Словники походження: німецькі слова (частина 1), множини
// (частина 2), uk-переклади речень-прикладів (частина 4).
function levelSets(pick: (a: (typeof ALL_WORDS)[number]) => string | undefined): Map<string, Set<string>> {
  const m = new Map<string, Set<string>>()
  for (const a of ALL_WORDS) {
    const key = pick(a)
    if (!key) continue
    if (!m.has(key)) m.set(key, new Set())
    // фразова тема ніколи не рахується «своєю», навіть того ж рівня
    m.get(key)!.add(isPhraseTopic(a.topic) ? `phrase:${a.topic.level}` : a.topic.level)
  }
  return m
}
const deSet = levelSets((a) => displayDe(a.word))
const plSet = levelSets((a) => (a.word.pl && a.word.pl !== '-' ? a.word.pl : undefined))
const exSet = levelSets((a) => (a.word.ex ? a.word.ex.uk : undefined))
const isOwn = (set: Map<string, Set<string>>, key: string, lv: string) => {
  const tags = set.get(key)
  return !!tags && tags.has(lv)
}
// дозволена частка чужих дистракторів (напрямок B: «не вище заданої»):
// лексика й аудіювання — 10 %, множини — 35 % (пул множин рівня малий)
const FOREIGN_MAX: Record<number, number> = { 1: 0.1, 2: 0.35, 4: 0.1 }
// варіанти частини 1 робимо німецькими (tr = displayDe), щоб
// однозначно визначати слово, з якого взяті дистрактори
const trDe = (w: Word) => displayDe(w)

for (const level of ['A1', 'A2', 'B1'] as const) {
  const pos: Record<number, number[]> = { 1: [0, 0, 0, 0], 2: [0, 0, 0, 0], 3: [0, 0, 0, 0], 4: [0, 0, 0, 0], 5: [0, 0, 0, 0] }
  const four: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
  const artPos = [0, 0, 0]
  let artN = 0
  const foreign: Record<number, { f: number; n: number }> = { 1: { f: 0, n: 0 }, 2: { f: 0, n: 0 }, 4: { f: 0, n: 0 } }
  let verbDup = 0
  for (let run = 0; run < N; run++) {
    const paper = buildExam(level, trDe, tUk)
    for (const q of paper.questions) {
      // чесність позицій — на чотири-варіантних питаннях кожної частини
      if (q.options.length === 4) {
        four[q.part]++
        if (q.correct >= 0 && q.correct < 4) pos[q.part][q.correct]++
      }
      // артиклеві (3 варіанти): der/die/das має власну симетрію 1/3
      if (q.part === 2 && q.options.length === 3) {
        artN++
        if (q.correct >= 0 && q.correct < 3) artPos[q.correct]++
      }
      // походження дистракторів: лексика, множини й аудіювання
      if (q.part === 1 || (q.part === 2 && q.options.length === 4) || q.part === 4) {
        const set = q.part === 4 ? exSet : q.part === 2 ? plSet : deSet
        for (let i = 0; i < q.options.length; i++) {
          if (i === q.correct) continue
          const key = q.part === 2 ? q.options[i].replace(/^die\s+/, '') : q.options[i]
          foreign[q.part].n++
          if (!isOwn(set, key, level)) foreign[q.part].f++
        }
      }
    }
    // два питання на дієслова Präsens не мають збігатися в межах варіанта
    const vq = paper.questions.filter((qq) => qq.part === 3 && qq.prompt.includes(', Präsens'))
    if (new Set(vq.map((qq) => qq.prompt)).size !== vq.length) verbDup++
  }
  // позиції правильної відповіді: 20–30 % на кожну з чотирьох позицій
  for (const p of [1, 2, 3, 4, 5] as const) {
    if (!four[p]) continue
    for (let j = 0; j < 4; j++) {
      const share = pos[p][j] / four[p]
      if (Math.abs(share - 0.25) > 0.05)
        fail(`${level}, частина ${p}: позиція ${j + 1} — ${(share * 100).toFixed(1)} % (${pos[p][j]}/${four[p]}), а має бути 20–30 %`)
    }
  }
  // Артиклеві питання мають ФІКСОВАНИЙ порядок der/die/das (як в іспиті
  // Goethe), тому частка позицій = розподіл родів іменників рівня — це
  // властивість даних, а не витоку (аудит, табл. B.1). Друкуємо для
  // видимості, без твердження.
  if (artN) {
    const shares = artPos.map((c) => `${((c / artN) * 100).toFixed(1)}%`).join(' / ')
    console.log(`   част. 2 (артиклі, порядок фіксований): der/die/das → ${shares}`)
  }
  // частка чужих дистракторів — не вище заданої (напрямок B)
  for (const p of [1, 2, 4] as const) {
    const { f, n } = foreign[p]
    const share = n ? f / n : 0
    if (share > FOREIGN_MAX[p])
      fail(`${level}, частина ${p}: чужих дистракторів ${(share * 100).toFixed(1)} % (${f}/${n}), а дозволено ≤ ${(FOREIGN_MAX[p] * 100).toFixed(0)} %`)
  }
  if (verbDup) fail(`${level}: у ${verbDup}/${N} варіантів збігаються питання на дієслова`)
  const posOut = ([1, 2, 3, 4, 5] as const)
    .map((p) => `Ч${p}: ${four[p] ? pos[p].map((c) => `${((c / four[p]) * 100).toFixed(0)}%`).join('/') : '-'}`)
    .join(' · ')
  const frOut = ([1, 2, 4] as const)
    .map((p) => `Ч${p}: ${foreign[p].n ? ((foreign[p].f / foreign[p].n) * 100).toFixed(1) : '0'}% чужих`)
    .join(' · ')
  console.log(`Статистика ${level} (${N} варіантів): позиції ${posOut}`)
  console.log(`   дистрактори: ${frOut}`)
}

// розміри пулів — щоб було видно запас питань
const byLevel = (lv: string) => ALL_WORDS.filter((a) => a.topic.level === lv).length
const nounsByLevel = (lv: string) => ALL_WORDS.filter((a) => a.topic.level === lv && a.word.art).length
const exByLevel = (lv: string) => ALL_WORDS.filter((a) => a.topic.level === lv && a.word.ex).length
console.log('Пули слів: A1 =', byLevel('A1'), '· A2 =', byLevel('A2'), '· B1 =', byLevel('B1'))
console.log('Іменники:  A1 =', nounsByLevel('A1'), '· A2 =', nounsByLevel('A2'), '· B1 =', nounsByLevel('B1'))
console.log('З прикладами (Hören): A1 =', exByLevel('A1'), '· A2 =', exByLevel('A2'), '· B1 =', exByLevel('B1'))

// демонстраційний друк одного варіанту A1 (uk)
const demo: ExamQ[] = buildExam('A1', trUk, tUk).questions
console.log('\n--- Демо-варіант A1 (uk), промпти ---')
demo.forEach((q, i) => console.log(`${i + 1}. [Ч${q.part}] ${q.prompt} → ✓ ${q.options[q.correct]}`))

if (failures > 0) {
  console.error(`\nПОМИЛОК: ${failures}`)
  process.exit(1)
}
console.log('\nOK — симулятор екзамену працює коректно ✔')
