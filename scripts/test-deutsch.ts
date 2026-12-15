// ============================================================
// ТЕСТ ДАНИХ ТРЕНАЖЕРА НІМЕЦЬКОЇ (bun scripts/test-deutsch.ts)
// Цілісність словника, дієслів і граматики + гігієна мов:
// в uk-полях не повинно бути російських букв (Э/э, Ы/ы, Ё/ё),
// в ru-полях — українських (Ї, І, Є, Ґ та малих).
// ============================================================
import { TOPICS, ALL_WORDS, NOUNS, TOTAL_WORDS, displayDe, wordKey, isPhraseTopic, type Level } from '../src/lib/deutsch-data'
import { TAB_TOTALS, BOOK_INDEX } from '../src/lib/deutsch-totals'
import { EXAMPLES, EXAMPLES_COUNT } from '../src/lib/deutsch-examples'
import { VERBS, PRONOUNS, GRAMMAR } from '../src/lib/deutsch-grammar'
import { BOOKS, BASE_GLOSSARY, bookParas, tokenize, lookupAt } from '../src/lib/deutsch-books'
import { IDIOM_GROUPS, IDIOM_TOTAL } from '../src/lib/deutsch-idioms'
import {
  ADJS_C, NOUNS_C, PRONOUNS_C, TIMES_C, VERBS_C, WQ_DE,
  buildSentence, randomBuilt, ukPastForm, ruPastForm, allowedNouns, slotFor, wqFor,
  type Built, type SentenceForm, type WWord,
} from '../src/lib/deutsch-builder'
import { MODALS, MSENSES, exSentence } from '../src/lib/deutsch-modal'
import { PRON_TABLES, PRON_TOTAL } from '../src/lib/deutsch-pronouns'
import { PREP_GROUPS, PREP_TOTAL } from '../src/lib/deutsch-preps'
import {
  ACHIEVEMENTS, RANKS, XP, TOPIC_DONE,
  rankFor, nextRank, dailyStreakFrom, todayStr, topicMastery,
  buildSnap, sanitizeGamifyState, type Kind, type Snap,
} from '../src/lib/gamify'
import { sanitizeProgressMap } from '../src/lib/trainer'
import {
  buildPronQuestion, buildPrepQuestion, buildGrammarQuestions,
  buildPronRound, buildPrepRound,
} from '../src/lib/deutsch-drills'

let errors = 0
function fail(msg: string): void {
  errors++
  console.log('  FAIL:', msg)
}

console.log('=== Тест даних Deutsch A1 ===')

// 1. Теми та слова
const ids = new Set<string>()
for (const t of TOPICS) {
  if (ids.has(t.id)) fail(`дублікат теми: ${t.id}`)
  ids.add(t.id)
  if (!t.words.length) fail(`порожня тема: ${t.id}`)
  const deSet = new Set<string>()
  for (const w of t.words) {
    if (deSet.has(w.de)) fail(`дублікат слова в темі ${t.id}: ${w.de}`)
    deSet.add(w.de)
    if (!w.uk.trim()) fail(`порожній uk: ${t.id}/${w.de}`)
    if (!w.ru.trim()) fail(`порожній ru: ${t.id}/${w.de}`)
    if (w.ex) {
      if (!w.ex.de.trim() || !w.ex.uk.trim() || !w.ex.ru.trim())
        fail(`неповний приклад: ${t.id}/${w.de}`)
    }
  }
}
console.log(`Теми: ${TOPICS.length}, слів усього: ${TOTAL_WORDS}, іменників: ${NOUNS.length}`)

// 1b. Розбивка за рівнями + глобальні дублікати між темами (попередження)
const byLevel: Record<string, number> = {}
for (const t of TOPICS) byLevel[t.level] = (byLevel[t.level] ?? 0) + t.words.length
console.log('За рівнями:', Object.entries(byLevel).map(([k, v]) => `${k}=${v}`).join(', '))

const globalDe = new Map<string, string>()
let globalDupes = 0
for (const { topic, word } of ALL_WORDS) {
  if (globalDe.has(word.de)) {
    globalDupes++
    if (globalDupes <= 12) console.log(`  WARN: слово «${word.de}» у темах ${globalDe.get(word.de)} і ${topic.id}`)
  } else globalDe.set(word.de, topic.id)
}
if (globalDupes) console.log(`  Увага: глобальних повторів: ${globalDupes}`)

// 2. Гігієна мов: uk без Э/Ы/Ё, ru без Ї/І/Є/Ґ
const ukBad = /[ЭэЫыЁё]/
const ruBad = /[ЇїІіЄєҐґ]/
for (const { topic, word } of ALL_WORDS) {
  const fields: [string, string][] = [['uk', word.uk], ['ru', word.ru]]
  if (word.ex) fields.push(['ex.uk', word.ex.uk], ['ex.ru', word.ex.ru])
  for (const [name, val] of fields) {
    if (name.startsWith('uk') && ukBad.test(val))
      fail(`рос. літери в uk-полі ${topic.id}/${word.de} (${name}): "${val}"`)
    if (name.startsWith('ru') && ruBad.test(val))
      fail(`укр. літери в ru-полі ${topic.id}/${word.de} (${name}): "${val}"`)
  }
}

// 2b. Приклади-речення: у звичайних темах кожне слово має ex;
// у таблицях EXAMPLES немає осиротілих ключів (прив'язка точна)
let noEx = 0
for (const { topic, word } of ALL_WORDS) {
  if (!isPhraseTopic(topic) && !word.ex) {
    noEx++
    if (noEx <= 10) fail(`немає прикладу-речення: ${topic.id}/${word.de}`)
  }
}
if (noEx) fail(`усього слів без прикладу: ${noEx}`)

let orphans = 0
for (const [topicId, table] of Object.entries(EXAMPLES)) {
  const topic = TOPICS.find((t) => t.id === topicId)
  if (!topic) {
    orphans++
    fail(`EXAMPLES для неіснуючої теми: ${topicId}`)
    continue
  }
  const deSet = new Set(topic.words.map((w) => w.de))
  for (const de of Object.keys(table)) {
    if (!deSet.has(de)) {
      orphans++
      if (orphans <= 10) fail(`осиротілий ключ прикладу: ${topicId}/${de}`)
    }
  }
}
if (orphans) fail(`усього осиротілих ключів: ${orphans}`)
console.log(`Приклади-речення в таблицях: ${EXAMPLES_COUNT}, слова без прикладу: ${noEx}, осиротілих ключів: ${orphans}`)

// 3. Іменники: артикль валідний
for (const { word } of NOUNS) {
  if (word.art !== 'der' && word.art !== 'die' && word.art !== 'das')
    fail(`невалідний артикль: ${word.de}`)
}

// 4. Дієслова: 6 форм, без порожніх, інфінітив унікальний
const infs = new Set<string>()
for (const v of VERBS) {
  if (infs.has(v.inf)) fail(`дублікат дієслова: ${v.inf}`)
  infs.add(v.inf)
  if (v.forms.length !== PRONOUNS.length)
    fail(`${v.inf}: форм ${v.forms.length}, а має ${PRONOUNS.length}`)
  for (const f of v.forms) if (!f.trim()) fail(`${v.inf}: порожня форма`)
}

// 5. Граматика: таблиці прямокутні, у кожної картки є заголовок
const gids = new Set<string>()
for (const g of GRAMMAR) {
  if (gids.has(g.id)) fail(`дублікат картки граматики: ${g.id}`)
  gids.add(g.id)
  if (!g.title.uk || !g.title.ru) fail(`картка без перекладу: ${g.id}`)
  for (const t of g.tables ?? []) {
    const n = t.head.length
    if (!n) fail(`порожня шапка таблиці в ${g.id}`)
    for (const r of t.rows) if (r.length !== n) fail(`нерівна таблиця в ${g.id}: рядок «${r[0]}» має ${r.length} клітинок проти ${n}`)
  }
}

// 6. Дисплей з артиклем
const mann = TOPICS.find((t) => t.id === 'familie')!.words.find((w) => w.de === 'Mann')!
if (displayDe(mann) !== 'der Mann') fail(`displayDe(Mann) = "${displayDe(mann)}", а не "der Mann"`)

// 7. Розкид іменників для тренажера артиклів: усі три роди мають бути представлені
const arts = new Set(NOUNS.map((n) => n.word.art))
for (const a of ['der', 'die', 'das']) if (!arts.has(a as 'der' | 'die' | 'das')) fail(`немає іменників роду ${a}`)

// 8. Читанка: книжки, розділи, глосарії, гігієна мов і покриття перекладом
console.log('\n=== Читанка ===')
const ukBad2 = /[ЭэЫыЁё]/
const ruBad2 = /[ЇїІіЄєҐґ]/
for (const [k, g] of Object.entries(BASE_GLOSSARY)) {
  if (!g.uk.trim() || !g.ru.trim()) fail(`базовий глосарій, порожній переклад: ${k}`)
  if (ukBad2.test(g.uk)) fail(`рос. літери в базовому глосарії uk «${k}»: "${g.uk}"`)
  if (ruBad2.test(g.ru)) fail(`укр. літери в базовому глосарії ru «${k}»: "${g.ru}"`)
}
const bids = new Set<string>()
for (const b of BOOKS) {
  if (bids.has(b.id)) fail(`дублікат книжки: ${b.id}`)
  bids.add(b.id)
  if (!b.title.uk.trim() || !b.title.ru.trim()) fail(`книжка без перекладу назви: ${b.id}`)
  if (!b.blurb?.uk.trim() || !b.blurb?.ru.trim()) fail(`книжка без опису: ${b.id}`)
  if (ukBad2.test(b.blurb.uk)) fail(`рос. літери в описі uk: ${b.id}`)
  if (ruBad2.test(b.blurb.ru)) fail(`укр. літери в описі ru: ${b.id}`)
  if (!b.chapters.length) fail(`книжка без розділів: ${b.id}`)
  const bad = (name: string, uk: string, ru: string) => {
    if (!uk.trim() || !ru.trim()) fail(`неповний переклад: ${b.id}/${name}`)
    if (ukBad2.test(uk)) fail(`рос. літери в uk «${b.id}/${name}»: "${uk}"`)
    if (ruBad2.test(ru)) fail(`укр. літери в ru «${b.id}/${name}»: "${ru}"`)
  }
  let total = 0
  let hitCount = 0
  const miss: string[] = []
  b.chapters.forEach((ch, ci) => {
    bad(`р${ci + 1}.назва`, ch.title.uk, ch.title.ru)
    if (!ch.paragraphs.length) fail(`порожній розділ ${ci + 1}: ${b.id}`)
    ch.paragraphs.forEach((p, pi) => {
      bad(`р${ci + 1}/абзац${pi + 1}`, p.uk, p.ru)
      const toks = tokenize(p.de)
      let i = 0
      while (i < toks.length) {
        if (!toks[i].isWord) {
          i++
          continue
        }
        const r = lookupAt(toks, i, b)
        total++
        if (r) {
          hitCount++
          i = r.end + 1
        } else {
          miss.push(toks[i].core)
          i++
        }
      }
    })
  })
  for (const [k, g] of Object.entries(b.glossary)) bad(`глосарій:${k}`, g.uk, g.ru)

  const pct = total ? Math.round((hitCount / total) * 100) : 0
  const paras = bookParas(b)
  const words = paras.reduce((n, p) => n + tokenize(p.de).filter((t) => t.isWord).length, 0)
  console.log(
    `${b.emoji} ${b.id} (${b.level}): ${b.chapters.length} розділів, ${paras.length} абзаців, ~${words} слів, покриття перекладом ${pct}%`,
  )
  const uniqMiss = [...new Set(miss)]
  if (uniqMiss.length) console.log(`  без перекладу (${uniqMiss.length}): ${uniqMiss.slice(0, 200).join(', ')}`)
  if (pct < 85) fail(`низьке покриття книжки ${b.id}: ${pct}%`)
}

// 9. Живі фрази: повнота перекладів, гігієна мов, дублікати
console.log('\n=== Живі фрази ===')
{
  const seen = new Set<string>()
  for (const g of IDIOM_GROUPS) {
    if (!g.items.length) fail(`порожня група фраз: ${g.id}`)
    if (!g.name.uk.trim() || !g.name.ru.trim()) fail(`група без назви: ${g.id}`)
    for (const it of g.items) {
      if (seen.has(it.de)) fail(`дублікат фрази: ${it.de}`)
      seen.add(it.de)
      if (!it.uk.trim() || !it.ru.trim()) fail(`фраза без перекладу: ${g.id}/${it.de}`)
      if (ukBad.test(it.uk)) fail(`рос. літери в uk фрази «${it.de}»: "${it.uk}"`)
      if (ruBad.test(it.ru)) fail(`укр. літери в ru фрази «${it.de}»: "${it.ru}"`)
      if (it.note) {
        if (!it.note.uk.trim() || !it.note.ru.trim()) fail(`неповна нотатка: ${it.de}`)
        if (ukBad.test(it.note.uk)) fail(`рос. літери в uk нотатки «${it.de}»`)
        if (ruBad.test(it.note.ru)) fail(`укр. літери в ru нотатки «${it.de}»`)
      }
    }
  }
  console.log(`Груп: ${IDIOM_GROUPS.length}, фраз: ${IDIOM_TOTAL}`)
}

// 10. Конструктор: граматичний двигун
console.log('\n=== Конструктор ===')
{
  // 10a. Цілісність даних
  const vids = new Set<string>()
  for (const v of VERBS_C) {
    if (vids.has(v.id)) fail(`дублікат дієслова-конструктора: ${v.id}`)
    vids.add(v.id)
    if (v.forms.length !== 6) fail(`${v.inf}: форм ${v.forms.length}, а має 6`)
    for (const f of v.forms) if (!f.trim()) fail(`${v.inf}: порожня форма`)
    if ((v.kind === 'trans' || v.kind === 'move') && (!v.uk6 || v.uk6.length !== 6 || !v.ru6 || v.ru6.length !== 6))
      fail(`${v.inf}: неповні форми перекладу Präsens`)
    if ((v.kind === 'trans' || v.kind === 'move') && (!v.ukFut6 || v.ukFut6.length !== 6))
      fail(`${v.inf}: неповні форми перекладу Futur`)
    if ((v.kind === 'trans' || v.kind === 'move') && (!v.ukPastM || !v.ruPastM || !v.part))
      fail(`${v.inf}: немає Partizip II або перекладу минулого`)
    for (const o of v.obj ?? []) if (!NOUNS_C.some((n) => n.id === o.id)) fail(`${v.inf}: невідомий об'єкт ${o.id}`)
  }
  const nids = new Set<string>()
  for (const n of NOUNS_C) {
    if (nids.has(n.id)) fail(`дублікат іменника-конструктора: ${n.id}`)
    nids.add(n.id)
    if (!n.uk.trim() || !n.ru.trim() || !n.ukAkk.trim() || !n.ruAkk.trim()) fail(`неповний іменник: ${n.id}`)
  }
  for (const a of ADJS_C) {
    for (const g of ['m', 'f', 'n', 'p'] as const) {
      if (!a.uk[g].trim() || !a.ru[g].trim()) fail(`неповний прикметник: ${a.de}/${g}`)
    }
  }
  if (PRONOUNS_C.length < 10 || NOUNS_C.length < 10 || ADJS_C.length < 10 || VERBS_C.length < 10 || TIMES_C.length < 10)
    fail(`групи мають бути не менші ніж 10: ${PRONOUNS_C.length}/${VERBS_C.length}/${NOUNS_C.length}/${ADJS_C.length}/${TIMES_C.length}`)

  // 10b. Точкові перевірки граматики
  const eq = (label: string, got: string, want: string) => {
    if (got !== want) fail(`${label}: "${got}", а очікувалось "${want}"`)
  }
  eq('Präsens ich lesen', buildSentence({ verb: 'lesen', pron: 'ich', noun: 'buch', time: 'heute', tense: 'praesens', form: 'pos' }).de, 'Ich lese heute das Buch.')
  eq('Präsens neg', buildSentence({ verb: 'lesen', pron: 'ich', noun: 'buch', time: 'heute', tense: 'praesens', form: 'neg' }).de, 'Ich lese heute das Buch nicht.')
  eq('Perfekt', buildSentence({ verb: 'lesen', pron: 'ich', noun: 'buch', time: 'gestern', tense: 'vergangen', form: 'pos' }).de, 'Ich habe gestern das Buch gelesen.')
  eq('Perfekt neg', buildSentence({ verb: 'lesen', pron: 'ich', noun: 'buch', time: 'gestern', tense: 'vergangen', form: 'neg' }).de, 'Ich habe gestern das Buch nicht gelesen.')
  eq('Futur', buildSentence({ verb: 'lesen', pron: 'ich', noun: 'buch', time: 'morgen', tense: 'zukunft', form: 'pos' }).de, 'Ich werde morgen das Buch lesen.')
  eq('du sehen', buildSentence({ verb: 'sehen', pron: 'du', noun: 'kind', time: 'heute', tense: 'praesens', form: 'pos' }).de, 'Du siehst heute das Kind.')
  eq('Akk den', buildSentence({ verb: 'sehen', pron: 'er', noun: 'freund', time: 'heute', tense: 'praesens', form: 'pos' }).de, 'Er sieht heute den Freund.')
  eq('sein Präs', buildSentence({ verb: 'sein', noun: 'kaffee', adj: 'gut', tense: 'praesens', form: 'pos' }).de, 'Der Kaffee ist gut.')
  eq('sein Prät', buildSentence({ verb: 'sein', noun: 'kaffee', adj: 'gut', tense: 'vergangen', form: 'pos' }).de, 'Der Kaffee war gut.')
  eq('sein Futur', buildSentence({ verb: 'sein', noun: 'kaffee', adj: 'gut', tense: 'zukunft', form: 'pos' }).de, 'Der Kaffee wird gut sein.')
  eq('sein neg', buildSentence({ verb: 'sein', noun: 'tag', adj: 'schoen', tense: 'praesens', form: 'neg' }).de, 'Der Tag ist nicht schön.')
  eq('haben Präs', buildSentence({ verb: 'haben', pron: 'wir', noun: 'zeit', tense: 'praesens', form: 'pos' }).de, 'Wir haben Zeit.')
  eq('haben kein', buildSentence({ verb: 'haben', pron: 'wir', noun: 'zeit', tense: 'praesens', form: 'neg' }).de, 'Wir haben keine Zeit.')
  eq('haben Prät', buildSentence({ verb: 'haben', pron: 'wir', noun: 'zeit', tense: 'vergangen', form: 'pos' }).de, 'Wir hatten Zeit.')
  eq('haben Futur', buildSentence({ verb: 'haben', pron: 'wir', noun: 'zeit', tense: 'zukunft', form: 'pos' }).de, 'Wir werden Zeit haben.')
  eq('brauchen', buildSentence({ verb: 'brauchen', pron: 'ich', noun: 'zeit', tense: 'praesens', form: 'pos' }).de, 'Ich brauche Zeit.')
  eq('brauchen kein', buildSentence({ verb: 'brauchen', pron: 'ich', noun: 'zeit', tense: 'praesens', form: 'neg' }).de, 'Ich brauche keine Zeit.')
  eq('brauchen Futur', buildSentence({ verb: 'brauchen', pron: 'ich', noun: 'zeit', tense: 'zukunft', form: 'pos' }).de, 'Ich werde Zeit brauchen.')
  eq('gehen Präs', buildSentence({ verb: 'gehen', pron: 'er', time: 'heute', tense: 'praesens', form: 'pos' }).de, 'Er geht heute.')
  eq('gehen Perfekt sein', buildSentence({ verb: 'gehen', pron: 'er', time: 'gestern', tense: 'vergangen', form: 'pos' }).de, 'Er ist gestern gegangen.')
  eq('kommen Futur', buildSentence({ verb: 'kommen', pron: 'sie3', time: 'morgen', tense: 'zukunft', form: 'pos' }).de, 'Sie wird morgen kommen.')
  eq('ihr trinkt', buildSentence({ verb: 'trinken', pron: 'ihr', noun: 'kaffee', time: 'heute', tense: 'praesens', form: 'pos' }).de, 'Ihr trinkt heute Kaffee.')

  eq('trinken kein Akk', buildSentence({ verb: 'trinken', pron: 'ihr', noun: 'kaffee', time: 'heute', tense: 'praesens', form: 'neg' }).de, 'Ihr trinkt heute keinen Kaffee.')
  eq('machen kein Akk', buildSentence({ verb: 'machen', pron: 'wir', noun: 'kaffee', time: 'heute', tense: 'praesens', form: 'neg' }).de, 'Wir machen heute keinen Kaffee.')
  eq('trinken Perfekt kein', buildSentence({ verb: 'trinken', pron: 'ich', noun: 'kaffee', time: 'gestern', tense: 'vergangen', form: 'neg' }).de, 'Ich habe gestern keinen Kaffee getrunken.')
  eq('trinken Futur kein', buildSentence({ verb: 'trinken', pron: 'ich', noun: 'kaffee', time: 'morgen', tense: 'zukunft', form: 'neg' }).de, 'Ich werde morgen keinen Kaffee trinken.')

  // розширення словника (2026-11)
  eq('essen', buildSentence({ verb: 'essen', pron: 'ich', noun: 'brot', time: 'heute', tense: 'praesens', form: 'pos' }).de, 'Ich esse heute Brot.')
  eq('essen kein', buildSentence({ verb: 'essen', pron: 'ich', noun: 'brot', time: 'heute', tense: 'praesens', form: 'neg' }).de, 'Ich esse heute kein Brot.')
  eq('essen Perfekt', buildSentence({ verb: 'essen', pron: 'sie3', noun: 'brot', time: 'gestern', tense: 'vergangen', form: 'pos' }).de, 'Sie hat gestern Brot gegessen.')
  eq('fahren Perfekt sein', buildSentence({ verb: 'fahren', pron: 'er', time: 'gestern', tense: 'vergangen', form: 'pos' }).de, 'Er ist gestern gefahren.')
  eq('fahren Futur', buildSentence({ verb: 'fahren', pron: 'wir', time: 'morgen', tense: 'zukunft', form: 'pos' }).de, 'Wir werden morgen fahren.')
  eq('suchen kein', buildSentence({ verb: 'suchen', pron: 'wir', noun: 'arbeit', time: 'heute', tense: 'praesens', form: 'neg' }).de, 'Wir suchen heute keine Arbeit.')
  eq('finden nicht', buildSentence({ verb: 'finden', pron: 'ich', noun: 'hund', time: 'heute', tense: 'praesens', form: 'neg' }).de, 'Ich finde heute den Hund nicht.')
  eq('schreiben Perfekt', buildSentence({ verb: 'schreiben', pron: 'ihr', noun: 'buch', time: 'gestern', tense: 'vergangen', form: 'pos' }).de, 'Ihr habt gestern das Buch geschrieben.')
  eq('haben kein Auto', buildSentence({ verb: 'haben', pron: 'wir', noun: 'auto', tense: 'praesens', form: 'neg' }).de, 'Wir haben kein Auto.')
  eq('haben Wohnung Perf', buildSentence({ verb: 'haben', pron: 'sie3', noun: 'wohnung', tense: 'vergangen', form: 'pos' }).de, 'Sie hatte eine Wohnung.')
  eq('sein billig', buildSentence({ verb: 'sein', noun: 'auto', adj: 'billig', tense: 'praesens', form: 'pos' }).de, 'Das Auto ist billig.')
  eq('sein schwer Futur', buildSentence({ verb: 'sein', noun: 'schule', adj: 'schwer', tense: 'zukunft', form: 'pos' }).de, 'Die Schule wird schwer sein.')
  eq('brauchen kein Buch', buildSentence({ verb: 'brauchen', pron: 'ich', noun: 'buch', tense: 'praesens', form: 'neg' }).de, 'Ich brauche kein Buch.')
  eq('brauchen Wohnung', buildSentence({ verb: 'brauchen', pron: 'du', noun: 'wohnung', tense: 'praesens', form: 'pos' }).de, 'Du brauchst eine Wohnung.')

  // man: німецька форма — 3-тя особа однини, переклад — множина (H1)
  const manB = buildSentence({ verb: 'lesen', pron: 'man', noun: 'buch', time: 'heute', tense: 'praesens', form: 'pos' })
  eq('man de', manB.de, 'Man liest heute das Buch.')
  if (!manB.uk.includes('читають') || !manB.ru.includes('читают')) fail(`man: переклад не у множині: ${manB.uk} / ${manB.ru}`)
  const manP = buildSentence({ verb: 'lesen', pron: 'man', noun: 'buch', time: 'gestern', tense: 'vergangen', form: 'pos' })
  eq('man Perfekt de', manP.de, 'Man hat gestern das Buch gelesen.')
  // Sie: німецька — форма «вони», переклад — «ви» (H2)
  const sieB = buildSentence({ verb: 'lesen', pron: 'Sie', noun: 'buch', time: 'heute', tense: 'praesens', form: 'pos' })
  eq('Sie de', sieB.de, 'Sie lesen heute das Buch.')
  if (!sieB.uk.includes('читаєте') || !sieB.ru.includes('читаете')) fail(`Sie: переклад не у формі «ви»: ${sieB.uk} / ${sieB.ru}`)
  const sieP = buildSentence({ verb: 'lesen', pron: 'Sie', noun: 'buch', time: 'gestern', tense: 'vergangen', form: 'pos' })
  eq('Sie Perfekt de', sieP.de, 'Sie haben gestern das Buch gelesen.')
  // рід російського перекладу не успадковується від українського (H3)
  eq('ru g zeit', buildSentence({ verb: 'sein', noun: 'zeit', adj: 'gut', tense: 'praesens', form: 'pos' }).ru, 'Время хорошее.')
  eq('ru g kind', buildSentence({ verb: 'sein', noun: 'kind', adj: 'gut', tense: 'praesens', form: 'pos' }).ru, 'Ребёнок хороший.')
  eq('ru g stadt', buildSentence({ verb: 'sein', noun: 'stadt', adj: 'gut', tense: 'praesens', form: 'pos' }).ru, 'Город хороший.')
  eq('ru g kaffee', buildSentence({ verb: 'sein', noun: 'kaffee', adj: 'gut', tense: 'praesens', form: 'pos' }).ru, 'Кофе хороший.')
  eq('ru brauchen Prät', buildSentence({ verb: 'brauchen', pron: 'ich', noun: 'zeit', tense: 'vergangen', form: 'pos' }).ru, 'Мне было нужно время.')

  // питання Ja/Nein-Frage (2026-12)
  eq('lesen quest Präs', buildSentence({ verb: 'lesen', pron: 'ich', noun: 'buch', time: 'heute', tense: 'praesens', form: 'quest' }).de, 'Lese ich heute das Buch?')
  eq('lesen quest Perfekt', buildSentence({ verb: 'lesen', pron: 'ich', noun: 'buch', time: 'gestern', tense: 'vergangen', form: 'quest' }).de, 'Habe ich gestern das Buch gelesen?')
  eq('lesen quest Futur', buildSentence({ verb: 'lesen', pron: 'ich', noun: 'buch', time: 'morgen', tense: 'zukunft', form: 'quest' }).de, 'Werde ich morgen das Buch lesen?')
  eq('sein quest', buildSentence({ verb: 'sein', noun: 'kaffee', adj: 'gut', tense: 'praesens', form: 'quest' }).de, 'Ist der Kaffee gut?')
  eq('sein quest Prät', buildSentence({ verb: 'sein', noun: 'kaffee', adj: 'gut', tense: 'vergangen', form: 'quest' }).de, 'War der Kaffee gut?')
  eq('sein quest Futur', buildSentence({ verb: 'sein', noun: 'kaffee', adj: 'gut', tense: 'zukunft', form: 'quest' }).de, 'Wird der Kaffee gut sein?')
  eq('haben quest', buildSentence({ verb: 'haben', pron: 'ich', noun: 'zeit', tense: 'praesens', form: 'quest' }).de, 'Habe ich Zeit?')
  eq('haben quest Prät', buildSentence({ verb: 'haben', pron: 'ich', noun: 'zeit', tense: 'vergangen', form: 'quest' }).de, 'Hatte ich Zeit?')
  eq('haben quest Futur', buildSentence({ verb: 'haben', pron: 'ich', noun: 'zeit', tense: 'zukunft', form: 'quest' }).de, 'Werde ich Zeit haben?')
  eq('brauchen quest', buildSentence({ verb: 'brauchen', pron: 'ich', noun: 'zeit', tense: 'praesens', form: 'quest' }).de, 'Brauche ich Zeit?')
  eq('brauchen quest Futur', buildSentence({ verb: 'brauchen', pron: 'ich', noun: 'zeit', tense: 'zukunft', form: 'quest' }).de, 'Werde ich Zeit brauchen?')
  eq('gehen quest er', buildSentence({ verb: 'gehen', pron: 'er', time: 'heute', tense: 'praesens', form: 'quest' }).de, 'Geht er heute?')
  eq('gehen quest Perfekt', buildSentence({ verb: 'gehen', pron: 'er', time: 'gestern', tense: 'vergangen', form: 'quest' }).de, 'Ist er gestern gegangen?')
  eq('kommen quest Futur', buildSentence({ verb: 'kommen', pron: 'sie3', time: 'morgen', tense: 'zukunft', form: 'quest' }).de, 'Wird sie morgen kommen?')
  eq('trinken quest ihr', buildSentence({ verb: 'trinken', pron: 'ihr', noun: 'kaffee', time: 'heute', tense: 'praesens', form: 'quest' }).de, 'Trinkt ihr heute Kaffee?')
  eq('Sie formal quest', buildSentence({ verb: 'schreiben', pron: 'Sie', noun: 'buch', time: 'heute', tense: 'praesens', form: 'quest' }).de, 'Schreiben Sie heute das Buch?')
  eq('uk quest', buildSentence({ verb: 'lesen', pron: 'ich', noun: 'buch', time: 'heute', tense: 'praesens', form: 'quest' }).uk, 'Сьогодні я читаю книгу?')
  eq('uk haben quest', buildSentence({ verb: 'haben', pron: 'ich', noun: 'zeit', tense: 'praesens', form: 'quest' }).uk, 'У мене є час?')
  eq('ru quest', buildSentence({ verb: 'lesen', pron: 'ich', noun: 'buch', time: 'heute', tense: 'praesens', form: 'quest' }).ru, 'Сегодня я читаю книгу?')
  eq('uk quest Perfekt', buildSentence({ verb: 'lesen', pron: 'ich', noun: 'buch', time: 'gestern', tense: 'vergangen', form: 'quest' }).uk, 'Учора я прочитав(ла) книгу?')

  // W-питання: питальні слова (2026-12, друга хвиля)
  eq('sein wie', buildSentence({ verb: 'sein', noun: 'kaffee', adj: 'gut', tense: 'praesens', form: 'quest', wq: 'wie' }).de, 'Wie ist der Kaffee?')
  eq('sein wie Prät', buildSentence({ verb: 'sein', noun: 'kaffee', adj: 'gut', tense: 'vergangen', form: 'quest', wq: 'wie' }).de, 'Wie war der Kaffee?')
  eq('sein wie Futur', buildSentence({ verb: 'sein', noun: 'kaffee', adj: 'gut', tense: 'zukunft', form: 'quest', wq: 'wie' }).de, 'Wie wird der Kaffee sein?')
  eq('sein warum', buildSentence({ verb: 'sein', noun: 'kaffee', adj: 'gut', tense: 'praesens', form: 'quest', wq: 'warum' }).de, 'Warum ist der Kaffee gut?')
  eq('sein warum Futur', buildSentence({ verb: 'sein', noun: 'kaffee', adj: 'gut', tense: 'zukunft', form: 'quest', wq: 'warum' }).de, 'Warum wird der Kaffee gut sein?')
  eq('sein wie uk', buildSentence({ verb: 'sein', noun: 'kaffee', adj: 'gut', tense: 'praesens', form: 'quest', wq: 'wie' }).uk, 'Як кава?')
  eq('haben wer', buildSentence({ verb: 'haben', pron: 'ich', noun: 'zeit', tense: 'praesens', form: 'quest', wq: 'wer' }).de, 'Wer hat Zeit?')
  eq('haben wer Prät', buildSentence({ verb: 'haben', pron: 'ich', noun: 'zeit', tense: 'vergangen', form: 'quest', wq: 'wer' }).de, 'Wer hatte Zeit?')
  eq('haben was', buildSentence({ verb: 'haben', pron: 'du', noun: 'zeit', tense: 'praesens', form: 'quest', wq: 'was' }).de, 'Was hast du?')
  eq('haben was uk', buildSentence({ verb: 'haben', pron: 'du', noun: 'zeit', tense: 'praesens', form: 'quest', wq: 'was' }).uk, 'Що у тебе є?')
  eq('haben wann', buildSentence({ verb: 'haben', pron: 'sie3', noun: 'wohnung', tense: 'praesens', form: 'quest', wq: 'wann' }).de, 'Wann hat sie eine Wohnung?')
  eq('haben wann uk', buildSentence({ verb: 'haben', pron: 'sie3', noun: 'wohnung', tense: 'praesens', form: 'quest', wq: 'wann' }).uk, 'Коли у неї є квартира?')
  eq('haben warum', buildSentence({ verb: 'haben', pron: 'ich', noun: 'zeit', tense: 'praesens', form: 'quest', wq: 'warum' }).de, 'Warum habe ich Zeit?')
  eq('trans wer', buildSentence({ verb: 'lesen', pron: 'er', noun: 'buch', time: 'heute', tense: 'praesens', form: 'quest', wq: 'wer' }).de, 'Wer liest heute das Buch?')
  eq('trans wer uk', buildSentence({ verb: 'lesen', pron: 'er', noun: 'buch', time: 'heute', tense: 'praesens', form: 'quest', wq: 'wer' }).uk, 'Хто сьогодні читає книгу?')
  eq('trans wer Perfekt', buildSentence({ verb: 'lesen', pron: 'ich', noun: 'buch', time: 'gestern', tense: 'vergangen', form: 'quest', wq: 'wer' }).de, 'Wer hat gestern das Buch gelesen?')
  eq('trans was', buildSentence({ verb: 'lesen', pron: 'du', noun: 'buch', time: 'heute', tense: 'praesens', form: 'quest', wq: 'was' }).de, 'Was liest du heute?')
  eq('trans was uk', buildSentence({ verb: 'lesen', pron: 'du', noun: 'buch', time: 'heute', tense: 'praesens', form: 'quest', wq: 'was' }).uk, 'Що ти сьогодні читаєш?')
  eq('trans was Futur', buildSentence({ verb: 'lesen', pron: 'ich', noun: 'buch', time: 'morgen', tense: 'zukunft', form: 'quest', wq: 'was' }).de, 'Was werde ich morgen lesen?')
  eq('trans wann Perfekt', buildSentence({ verb: 'schreiben', pron: 'ich', noun: 'buch', time: 'gestern', tense: 'vergangen', form: 'quest', wq: 'wann' }).de, 'Wann habe ich das Buch geschrieben?')
  eq('trans warum', buildSentence({ verb: 'machen', pron: 'wir', noun: 'kaffee', time: 'heute', tense: 'praesens', form: 'quest', wq: 'warum' }).de, 'Warum machen wir heute Kaffee?')
  eq('need wer', buildSentence({ verb: 'brauchen', pron: 'ich', noun: 'zeit', tense: 'praesens', form: 'quest', wq: 'wer' }).de, 'Wer braucht Zeit?')
  eq('need wer uk', buildSentence({ verb: 'brauchen', pron: 'ich', noun: 'zeit', tense: 'praesens', form: 'quest', wq: 'wer' }).uk, 'Кому потрібен час?')
  eq('need was Futur', buildSentence({ verb: 'brauchen', pron: 'du', noun: 'zeit', tense: 'zukunft', form: 'quest', wq: 'was' }).de, 'Was wirst du brauchen?')
  eq('need was Futur uk', buildSentence({ verb: 'brauchen', pron: 'du', noun: 'zeit', tense: 'zukunft', form: 'quest', wq: 'was' }).uk, 'Що тобі буде потрібно?')
  eq('need wann Prät', buildSentence({ verb: 'brauchen', pron: 'du', noun: 'wohnung', tense: 'vergangen', form: 'quest', wq: 'wann' }).de, 'Wann brauchtest du eine Wohnung?')
  eq('move wohin', buildSentence({ verb: 'gehen', pron: 'du', time: 'heute', tense: 'praesens', form: 'quest', wq: 'wohin' }).de, 'Wohin gehst du heute?')
  eq('move wohin uk', buildSentence({ verb: 'gehen', pron: 'du', time: 'heute', tense: 'praesens', form: 'quest', wq: 'wohin' }).uk, 'Куди ти сьогодні ідеш?')
  eq('move wohin Perfekt', buildSentence({ verb: 'gehen', pron: 'er', time: 'gestern', tense: 'vergangen', form: 'quest', wq: 'wohin' }).de, 'Wohin ist er gestern gegangen?')
  eq('move woher', buildSentence({ verb: 'kommen', pron: 'ich', time: 'heute', tense: 'praesens', form: 'quest', wq: 'woher' }).de, 'Woher komme ich heute?')
  eq('move woher uk', buildSentence({ verb: 'kommen', pron: 'ich', time: 'heute', tense: 'praesens', form: 'quest', wq: 'woher' }).uk, 'Звідки я сьогодні приходжу?')
  eq('move wann Futur', buildSentence({ verb: 'kommen', pron: 'ich', time: 'morgen', tense: 'zukunft', form: 'quest', wq: 'wann' }).de, 'Wann werde ich kommen?')
  eq('move warum Perfekt', buildSentence({ verb: 'fahren', pron: 'wir', time: 'gestern', tense: 'vergangen', form: 'quest', wq: 'warum' }).de, 'Warum sind wir gestern gefahren?')
  // wer у Perfekt-перекладі — чоловіча форма (питання до підмета)
  eq('trans wer Perfekt uk', buildSentence({ verb: 'lesen', pron: 'ich', noun: 'buch', time: 'gestern', tense: 'vergangen', form: 'quest', wq: 'wer' }).uk, 'Хто учора прочитав книгу?')
  // схеми: кожне дієслово отримує лише свої питальні слова
  for (const vv of VERBS_C) {
    const ws = wqFor(vv)
    if (!ws.length) fail(`${vv.id}: порожній список wqFor`)
    if (vv.kind === 'sein' && !ws.includes('wie')) fail(`sein: немає «wie» у wqFor`)
    if (vv.kind === 'trans' && !ws.includes('wer')) fail(`${vv.id}: немає «wer» у wqFor`)
    if (vv.id === 'kommen' && !ws.includes('woher')) fail('kommen: немає «woher»')
    if (vv.id === 'gehen' && !ws.includes('wohin')) fail('gehen: немає «wohin»')
    if (vv.id === 'fahren' && !ws.includes('wohin')) fail('fahren: немає «wohin»')
  }
  try {
    buildSentence({ verb: 'sein', noun: 'kaffee', adj: 'gut', tense: 'praesens', form: 'quest', wq: 'was' })
    fail('sein + was: двигун мав би відхилити невалідне питальне слово')
  } catch {
    /* очікувано */
  }

  // флексії перекладу
  eq('ukPast пішов(f)', ukPastForm('пішов', 'f'), 'пішла')
  eq('ukPast прочитав(p)', ukPastForm('прочитав', 'p'), 'прочитали')
  eq('ruPast пошёл(f)', ruPastForm('пошёл', 'f'), 'пошла')
  eq('ruPast читал(n)', ruPastForm('читал', 'n'), 'читало')

  // 10c. Повна матриця: кожне дієслово × час × форма × питальне слово
  const checkBuilt = (b: Built, form: SentenceForm, label: string) => {
    if (!b.de.endsWith(form === 'quest' ? '?' : '.') || !b.uk.trim() || !b.ru.trim())
      fail(`${label}: неповне речення: ${b.de}`)
    if (b.tokens.join(' ') !== b.de.slice(0, -1)) fail(`${label}: токени не збігаються: ${b.de}`)
    if (form === 'quest') {
      if (/\b(nicht|kein|keine|keinen)\b/.test(b.de)) fail(`${label}: у питанні зайве заперечення: ${b.de}`)
      if (!b.uk.endsWith('?') || !b.ru.endsWith('?')) fail(`${label}: переклад питання без «?» — ${b.de}`)
      if (!b.notes.some((nt) => nt.uk.includes('Ja/Nein') || nt.uk.includes('W-питання')))
        fail(`${label}: немає пояснення Ja/Nein чи W-питання`)
      if (b.wq) {
        if (!b.de.startsWith(`${WQ_DE[b.wq]} `)) fail(`${label}: W-слово не перше: ${b.de}`)
        if (b.wq === 'wer' && b.notes.length < 2) fail(`${label}: wer без окремого пояснення: ${b.de}`)
      }
    }
  }
  let built = 0
  let quests = 0
  let wquests = 0
  const tenses = ['praesens', 'vergangen', 'zukunft'] as const
  const forms = ['pos', 'neg', 'quest'] as const
  for (const v of VERBS_C) {
    for (const tense of tenses) {
      // для форми «питання» — Ja/Nein-Frage плюс усі валідні для схеми W-слова
      const wqs: (WWord | undefined)[] = wqFor(v) as WWord[]
      const variants: (WWord | undefined)[] = [undefined, ...wqs]
      for (const form of forms) {
        for (const wq of form === 'quest' ? variants : [undefined]) {
          try {
            if (v.kind === 'sein') {
              for (const n of NOUNS_C) for (const a of ADJS_C) {
                const b = buildSentence({ verb: v.id, noun: n.id, adj: a.id, tense, form, wq })
                checkBuilt(b, form, `sein ${n.id}/${a.id}/${tense}/${form}/${wq ?? 'janein'}`)
                if (form === 'quest') quests++
                if (wq) wquests++
                built++
              }
            } else if (v.kind === 'move') {
              for (const p of PRONOUNS_C) for (const t of TIMES_C.filter((x) => x.tenses.includes(tense))) {
                const b = buildSentence({ verb: v.id, pron: p.id, time: t.id, tense, form, wq })
                checkBuilt(b, form, `move ${p.id}/${v.id}/${tense}/${form}/${wq ?? 'janein'}`)
                if (form === 'quest') quests++
                if (wq) wquests++
                built++
              }
            } else {
              for (const p of PRONOUNS_C) for (const nid of allowedNouns(v)) {
                const b = buildSentence({ verb: v.id, pron: p.id, noun: nid, time: 'heute', tense, form, wq })
                checkBuilt(b, form, `${v.kind} ${p.id}/${nid}/${tense}/${form}/${wq ?? 'janein'}`)
                if (form === 'quest') quests++
                if (wq) wquests++
                built++
              }
            }
          } catch (e) {
            fail(`${v.id}/${tense}/${form}/${wq ?? 'janein'}: впав двигун — ${e}`)
          }
        }
      }
    }
  }
  console.log(`Зібрано речень у матриці: ${built}, з них питань: ${quests} (W-питань: ${wquests})`)

  // 10d. Випадкові речення завжди коректні (усі три форми)
  let rndQuest = 0
  for (let i = 0; i < 60; i++) {
    const b = randomBuilt()
    if (!b.de.endsWith('.') && !b.de.endsWith('?')) fail(`randomBuilt: немає кінцевого знака: ${b.de}`)
    if (!b.uk.trim() || !b.ru.trim() || !b.tokens.length) fail(`randomBuilt: неповне: ${b.de}`)
    if (b.form === 'quest') {
      rndQuest++
      if (b.wq && !b.de.startsWith(`${WQ_DE[b.wq]} `)) fail(`randomBuilt: W-слово не перше: ${b.de}`)
      if (!b.de.endsWith('?') || !b.uk.endsWith('?') || !b.ru.endsWith('?'))
        fail(`randomBuilt: питання без «?»: ${b.de} / ${b.uk}`)
    } else if (!b.de.endsWith('.')) {
      fail(`randomBuilt: не-питання з «?»: ${b.de}`)
    }
  }
  console.log(`randomBuilt: питань зі 60 спроб — ${rndQuest} (очікуємо ≥ 5)`)
  if (rndQuest < 5) fail(`randomBuilt: замало питань (${rndQuest} зі 60)`)

  // 10e. Слоти UI
  for (const v of VERBS_C) {
    const s = slotFor(v)
    if (v.kind === 'sein' && s !== 'adj') fail(`sein: slot ${s}`)
    if (v.kind === 'move' && s !== 'none') fail(`move: slot ${s}`)
  }
  console.log(`Групи: займенників ${PRONOUNS_C.length}, дієслів ${VERBS_C.length}, іменників ${NOUNS_C.length}, прикметників ${ADJS_C.length}, обставин ${TIMES_C.length}`)
}

// 11. Модальні дієслова: форми, рамка, гігієна мов
console.log('\n=== Модальні дієслова ===')
{
  const mids = new Set<string>()
  let exCount = 0
  for (const m of MODALS) {
    if (mids.has(m.id)) fail(`дублікат модального: ${m.id}`)
    mids.add(m.id)
    if (m.pr.length !== 6 || m.pt.length !== 6) fail(`${m.inf}: форм має бути 6 у Präsens і Präteritum`)
    for (const f of [...m.pr, ...m.pt]) if (!f.trim()) fail(`${m.inf}: порожня форма`)
    // модальне правило: ich = er/sie/es без закінчення в обох часах
    if (m.pr[0] !== m.pr[2]) fail(`${m.inf}: pr ich (${m.pr[0]}) ≠ er (${m.pr[2]})`)
    if (m.pt[0] !== m.pt[2]) fail(`${m.inf}: pt ich (${m.pt[0]}) ≠ er (${m.pt[2]})`)
    // wir-форма збігається з інфінітивом у Präsens; у Präteritum — ні
    if (m.pr[3] !== m.inf) fail(`${m.inf}: wir-форма Präsens «${m.pr[3]}» ≠ інфінітиву`)
    if (m.pt[3] === m.inf) fail(`${m.inf}: wir-форма Präteritum не має дорівнювати інфінітиву`)
    if (!m.meaning.uk.trim() || !m.meaning.ru.trim()) fail(`${m.inf}: неповне значення`)
    if (!m.force.uk.trim() || !m.force.ru.trim()) fail(`${m.inf}: неповний відтінок`)
    if (ukBad.test(m.meaning.uk) || ukBad.test(m.force.uk)) fail(`рос. літери в uk полях «${m.inf}»`)
    if (ruBad.test(m.meaning.ru) || ruBad.test(m.force.ru)) fail(`укр. літери в ru полях «${m.inf}»`)
    if (m.trap) {
      if (!m.trap.uk.trim() || !m.trap.ru.trim()) fail(`${m.inf}: неповна пастка`)
      if (ukBad.test(m.trap.uk)) fail(`рос. літери в uk пастки «${m.inf}»`)
      if (ruBad.test(m.trap.ru)) fail(`укр. літери в ru пастки «${m.inf}»`)
    }
    // приклади: рамка збирається, початок — з великої, кінець — розділовий знак,
    // модальна форма належить до форм цього дієслова
    if (!m.examples.length) fail(`${m.inf}: жодного приклада`)
    for (const ex of m.examples) {
      exCount++
      const s = exSentence(ex)
      if (!/^[A-ZÄÖÜ]/.test(s)) fail(`«${m.inf}»: речення не з великої літери: ${s}`)
      if (!/[.?!]$/.test(s)) fail(`«${m.inf}»: немає розділового знака в кінці: ${s}`)
      if (!m.pr.some((f) => f.toLowerCase() === ex.modal.toLowerCase()) && !m.pt.some((f) => f.toLowerCase() === ex.modal.toLowerCase()))
        fail(`«${m.inf}»: форма «${ex.modal}» не належить до форм дієслова`)
      if (!ex.uk.trim() || !ex.ru.trim()) fail(`«${m.inf}»: приклад без перекладу: ${s}`)
      if (ukBad.test(ex.uk)) fail(`рос. літери в uk приклада «${s}»`)
      if (ruBad.test(ex.ru)) fail(`укр. літери в ru приклада «${s}»`)
      if (ex.note) {
        if (!ex.note.uk.trim() || !ex.note.ru.trim()) fail(`«${m.inf}»: неповна нотатка приклада`)
        if (ukBad.test(ex.note.uk)) fail(`рос. літери в uk нотатки «${s}»`)
        if (ruBad.test(ex.note.ru)) fail(`укр. літери в ru нотатки «${s}»`)
      }
    }
  }
  // точкові перевірки ключових форм
  const eq = (label: string, got: string, want: string) => {
    if (got !== want) fail(`${label}: "${got}", а очікувалось "${want}"`)
  }
  eq('können pr ich', MODALS[0].pr[0], 'kann')
  eq('können pt er', MODALS[0].pt[2], 'konnte')
  eq('müssen pr du', MODALS[1].pr[1], 'musst')
  eq('wollen pt ich', MODALS[3].pt[0], 'wollte')
  eq('möchten pr ich', MODALS[5].pr[0], 'möchte')
  eq('рамка können', exSentence(MODALS[0].examples[0]), 'Ich kann gut schwimmen.')
  eq('рамка müssen', exSentence(MODALS[1].examples[0]), 'Ich muss heute arbeiten.')
  eq('рамка dürfen-питання', exSentence(MODALS[2].examples[1]), 'Darf ich fragen?')
  // підказки-сенси: валідні посилання й гігієна
  const idsM = new Set(MODALS.map((m) => m.id))
  for (const s of MSENSES) {
    if (!idsM.has(s.verb)) fail(`сенс «${s.uk}» посилається на невідоме дієслово ${s.verb}`)
    if (!s.uk.trim() || !s.ru.trim()) fail(`порожній сенс: ${s.verb}`)
    if (ukBad.test(s.uk)) fail(`рос. літери в uk сенсу «${s.uk}»`)
    if (ruBad.test(s.ru)) fail(`укр. літери в ru сенсу «${s.ru}»`)
  }
  console.log(`Дієслів: ${MODALS.length}, прикладів: ${exCount}, підказок-сенсів: ${MSENSES.length}`)
}

// 12. Гейміфікація: ранги, серії днів, досягнення, XP-економіка
console.log('\n=== Гейміфікація ===')

// 12a. Ранги: зростають, без дублікатів, старт із 0
let prevMin = -1
const rankDe = new Set<string>()
for (const r of RANKS) {
  if (r.min <= prevMin) fail(`ранги не зростають: ${r.de} (${r.min})`)
  prevMin = r.min
  if (rankDe.has(r.de)) fail(`дублікат рангу: ${r.de}`)
  rankDe.add(r.de)
  if (!r.name.uk.trim() || !r.name.ru.trim()) fail(`ранг без перекладу: ${r.de}`)
}
if (RANKS[0].min !== 0) fail('перший ранг має починатися з 0 XP')
if (rankFor(0).de !== 'A1.1') fail('rankFor(0) ≠ A1.1')
if (rankFor(RANKS[RANKS.length - 1].min).de !== RANKS[RANKS.length - 1].de) fail('rankFor(max) не останній')
if (nextRank(RANKS[RANKS.length - 1].min) !== undefined) fail('nextRank(max) має бути undefined')
if (nextRank(0)?.de !== RANKS[1].de) fail('nextRank(0) ≠ другий ранг')
console.log(`Ранги: ${RANKS.map((r) => `${r.de}@${r.min}`).join(' → ')}`)

// 12b. Серія днів: сьогодні/вчора/розриви/7 днів
const T = todayStr()
const dayOffset = (n: number): string => {
  const d = new Date(T + 'T12:00:00')
  d.setDate(d.getDate() + n)
  return todayStr(d)
}
if (dailyStreakFrom([T], T) !== 1) fail('серія 1 день рахується неправильно')
if (dailyStreakFrom([T, dayOffset(-1)], T) !== 2) fail('серія 2 дні рахується неправильно')
if (dailyStreakFrom([dayOffset(-1)], T) !== 1) fail('тільки вчорашній день: серія має бути 1')
if (dailyStreakFrom([T, dayOffset(-2)], T) !== 1) fail('розрив у днях не скидає серію')
const week = Array.from({ length: 7 }, (_, i) => dayOffset(i - 6))
if (dailyStreakFrom(week, T) !== 7) fail('серія 7 днів підряд рахується неправильно')

// 12c. Освоєність тем: порожня карта → 0, повна карта теми → зараховано
const masteryEmpty = topicMastery({})
for (const lv of ['A1', 'A2', 'B1'] as Level[])
  if (masteryEmpty[lv].done !== 0) fail(`порожній прогрес не має давати освоєних тем (${lv})`)
const firstTopic = TOPICS[0]
const fullMap: Record<string, { l?: 1 }> = {}
for (const w of firstTopic.words) fullMap[wordKey(firstTopic.id, w)] = { l: 1 }
const masteryOne = topicMastery(fullMap)
if (masteryOne[firstTopic.level].done < 1) fail(`повністю вивчена тема не зарахована (${firstTopic.id})`)

// 12d. Досягнення: унікальні id, умови спрацьовують на порозі
const aIds = new Set<string>()
for (const a of ACHIEVEMENTS) {
  if (aIds.has(a.id)) fail(`дублікат досягнення: ${a.id}`)
  aIds.add(a.id)
  if (!a.name.uk.trim() || !a.desc.ru.trim()) fail(`досягнення без перекладу: ${a.id}`)
}
const baseSnap: Snap = {
  xp: 0, ansC: 0, bestStreak: 0, learned: 0, streakDays: 0, totalDays: 0,
  chapters: 0, booksRead: 0,
  kinds: { quiz: 0, article: 0, plural: 0, verb: 0, reading: 0, pron: 0, prep: 0, grammar: 0 },
  topics: { A1: { done: 0, total: 1 }, A2: { done: 0, total: 1 }, B1: { done: 0, total: 1 } },
}
const thresholds: [string, Partial<Snap>][] = [
  ['first', { ansC: 1 }], ['a50', { ansC: 50 }], ['a200', { ansC: 200 }], ['a500', { ansC: 500 }],
  ['st10', { bestStreak: 10 }], ['st25', { bestStreak: 25 }],
  ['w25', { learned: 25 }], ['w100', { learned: 100 }], ['w300', { learned: 300 }],
  ['art30', { kinds: { quiz: 0, article: 30, plural: 0, verb: 0, reading: 0, pron: 0, prep: 0, grammar: 0 } }],
  ['read1', { chapters: 1 }], ['book1', { booksRead: 1 }], ['day7', { streakDays: 7 }],
  ['pathA1', { topics: { A1: { done: 1, total: 1 }, A2: { done: 0, total: 1 }, B1: { done: 0, total: 1 } } }],
]
for (const [id, patch] of thresholds) {
  const a = ACHIEVEMENTS.find((x) => x.id === id)
  if (!a) { fail(`немає досягнення ${id} для тесту порогу`); continue }
  const at = { ...baseSnap, ...patch } as Snap
  if (!a.cond(at)) fail(`умова ${id} не спрацювала на порозі`)
  if (a.cond(baseSnap)) fail(`умова ${id} спрацювала на порожньому стані`)
}
console.log(`Досягнень: ${ACHIEVEMENTS.length}, рангів: ${RANKS.length}, TOPIC_DONE=${Math.round(TOPIC_DONE * 100)}%`)

// 12e. XP-економіка: максимум з реальних джерел має покривати найвищий ранг
const chaptersTotal = BOOKS.reduce((n, b) => n + b.chapters.length, 0)
const maxReal = TOTAL_WORDS * XP.learnWord + chaptersTotal * XP.chapter + BOOKS.length * XP.bookDone
const topRank = RANKS[RANKS.length - 1].min
if (maxReal < topRank) fail(`максимальний ранг ${topRank} XP недосяжний без вправ (максимум із слів/книжок ${maxReal})`)
console.log(`XP: слів ${TOTAL_WORDS}×${XP.learnWord} + розділів ${chaptersTotal}×${XP.chapter} + книжок ${BOOKS.length}×${XP.bookDone} = ${maxReal} (топ-ранг ${topRank})`)

// 12f. buildSnap на порожньому стані не падає (поза браузером)
const emptySnap = buildSnap({
  xp: 0, ansC: 0, ansW: 0, bestStreak: 0, curStreak: 0, days: [],
  kinds: { quiz: 0, article: 0, plural: 0, verb: 0, reading: 0, pron: 0, prep: 0, grammar: 0 }, chapters: [], learnedSeen: [], unlocked: {},
})
if (emptySnap.xp !== 0 || emptySnap.learned < 0) fail('buildSnap повертає сміття на порожньому стані')
void (['quiz', 'article', 'plural', 'verb'] as Kind[]) // перевірка типу Kind існує

// 12g. Книголюб: маркер 'bookId/DONE' у наборі розділів зараховується (дефект H4)
const snapBook = buildSnap({
  xp: 0, ansC: 0, ansW: 0, bestStreak: 0, curStreak: 0, days: [],
  kinds: { quiz: 0, article: 0, plural: 0, verb: 0, reading: 0, pron: 0, prep: 0, grammar: 0 },
  chapters: ['lena/0', 'lena/1', 'lena/DONE', 'bello/0'],
  learnedSeen: [], unlocked: {},
})
if (snapBook.booksRead !== 1) fail(`booksRead зі станом, що містить 'lena/DONE', = ${snapBook.booksRead}, а має бути 1`)
if (snapBook.chapters !== 3) fail(`chapters з DONE-маркером = ${snapBook.chapters}, а має бути 3`)

// 13. Займенники: таблиці відмінків
console.log('\n=== Займенники ===')
const pronIds = new Set<string>()
for (const t of PRON_TABLES) {
  if (pronIds.has(t.id)) fail(`дублікат таблиці займенників: ${t.id}`)
  pronIds.add(t.id)
  if (t.head.length < 2) fail(`заголовок таблиці ${t.id} закороткий`)
  if (!t.rows.length) fail(`порожня таблиця: ${t.id}`)
  if (ukBad.test(t.title.uk) || ukBad.test(t.intro?.uk ?? '')) fail(`рос. літери в uk-тексті таблиці ${t.id}`)
  if (ruBad.test(t.title.ru) || ruBad.test(t.intro?.ru ?? '')) fail(`укр. літери в ru-тексті таблиці ${t.id}`)
  for (const [ri, r] of t.rows.entries()) {
    if (r.cells.length !== t.head.length - 1)
      fail(`рядок ${ri} таблиці ${t.id}: клітинок ${r.cells.length}, очікувано ${t.head.length - 1}`)
    if (!r.cells.some((c) => c !== null)) fail(`рядок ${ri} таблиці ${t.id} порожній`)
    if (ukBad.test(r.label.uk)) fail(`рос. літери в uk-мітці ${t.id} рядок ${ri}`)
    if (ruBad.test(r.label.ru)) fail(`укр. літери в ru-мітці ${t.id} рядок ${ri}`)
  }
}
console.log(`Таблиць: ${PRON_TABLES.length}, німецьких форм: ${PRON_TOTAL}`)

// 14. Прийменники: групи, приклади застосування, гігієна мов
console.log('\n=== Прийменники ===')
const groupIds = new Set<string>()
for (const g of PREP_GROUPS) {
  if (groupIds.has(g.id)) fail(`дублікат групи прийменників: ${g.id}`)
  groupIds.add(g.id)
  if (g.preps.length < 3) fail(`у групі ${g.id} менше ніж 3 прийменники`)
  if (ukBad.test(g.title.uk) || ukBad.test(g.rule.uk)) fail(`рос. літери в uk-тексті групи ${g.id}`)
  if (ruBad.test(g.title.ru) || ruBad.test(g.rule.ru)) fail(`укр. літери в ru-тексті групи ${g.id}`)
  const deSeen = new Set<string>()
  for (const p of g.preps) {
    if (deSeen.has(p.de)) fail(`дублікат прийменника в групі ${g.id}: ${p.de}`)
    deSeen.add(p.de)
    if (!p.ex.length) fail(`немає прикладів застосування: ${p.de}`)
    if (ukBad.test(p.meaning.uk)) fail(`рос. літери в uk-значенні «${p.de}»`)
    if (ruBad.test(p.meaning.ru)) fail(`укр. літери в ru-значенні «${p.de}»`)
    for (const [i, ex] of p.ex.entries()) {
      if (!ex.de.trim() || !ex.uk.trim() || !ex.ru.trim()) fail(`порожнє поле прикладу ${i} у «${p.de}»`)
      if (ukBad.test(ex.uk)) fail(`рос. літери в uk-прикладі «${ex.de}»: "${ex.uk}"`)
      if (ruBad.test(ex.ru)) fail(`укр. літери в ru-прикладі «${ex.de}»: "${ex.ru}"`)
    }
    if (p.note) {
      if (ukBad.test(p.note.uk)) fail(`рос. літери в uk-ноті «${p.de}»`)
      if (ruBad.test(p.note.ru)) fail(`укр. літери в ru-ноті «${p.de}»`)
    }
  }
}
console.log(`Груп: ${PREP_GROUPS.length}, прийменників і сполук: ${PREP_TOTAL}`)

// 13. Валідація й міграція сховищ прогресу (напрямок C, дефект H7)
console.log('\n13. Прогрес: валідація при читанні, версія схеми, міграція')

// 13a. Слова: старий формат, версійований формат, пошкоджені записи
const oldWords: Record<string, unknown> = {
  'a1/Tisch': { c: 3, w: 1, l: 1 },
  brokenNull: null,
  brokenStr: 'oops',
  brokenNeg: { c: -5, w: 0 },
  brokenFloat: { c: 1.5, w: 0 },
  brokenLearned: { c: 1, w: 0, l: 2 },
  'a2/gut': { c: 0, w: 2 },
}
const clean = sanitizeProgressMap(oldWords)
if (Object.keys(clean).length !== 2) fail(`валідація слів: лишилося ${Object.keys(clean).length} записів замість 2`)
if (clean['a1/Tisch']?.l !== 1 || clean['a1/Tisch']?.c !== 3) fail('валідація слів: коректний запис пошкоджено')
const wrapped = sanitizeProgressMap({ v: 2, map: oldWords })
if (Object.keys(wrapped).length !== 2) fail('валідація слів: версійований формат { v: 2, map } не прочитано')
if (Object.keys(sanitizeProgressMap(null)).length !== 0 || Object.keys(sanitizeProgressMap(42)).length !== 0)
  fail('валідація слів: сміття на корені не відкинуто')

// 13b. Гейміфікація: побиті поля замінюються дефолтами, коректні зберігаються
const gs = sanitizeGamifyState({
  xp: 'багато', ansC: 12, ansW: -3, bestStreak: 8.5,
  days: ['2026-12-05', 'nope', '2026-12-05'],
  kinds: { quiz: 4, article: 'x' },
  chapters: ['lena/0', 'x'],
  unlocked: { first: '2026-12-05', broken: 7 },
})
if (gs.xp !== 0 || gs.ansC !== 12 || gs.ansW !== 0 || gs.bestStreak !== 0) fail('gamify: числові поля не валідовані')
if (gs.days.join() !== '2026-12-05') fail(`gamify: days = [${gs.days}]`)
if (gs.kinds.quiz !== 4 || gs.kinds.article !== 0) fail('gamify: kinds не валідовані')
if (gs.chapters.join() !== 'lena/0') fail(`gamify: chapters = [${gs.chapters}]`)
if (gs.unlocked.first !== '2026-12-05' || 'broken' in gs.unlocked) fail('gamify: unlocked не валідований')

// 13c. Міграція «книжку дочитано»: усі розділи наявні, маркера DONE
// нема → доповнюємо, інакше booksRead=0 хоча книжку дочитано (B.6)
const b0 = BOOKS[0]
const readChapters = b0.chapters.map((_, i) => `${b0.id}/${i}`)
const migrated = sanitizeGamifyState({ chapters: readChapters })
if (!migrated.chapters.includes(`${b0.id}/DONE`)) fail(`міграція: ${b0.id} без усіх розділів не отримала DONE`)
if (migrated.chapters.length !== readChapters.length + 1) fail('міграція: зайві записи в chapters')
const notMigrated = sanitizeGamifyState({ chapters: readChapters.slice(0, -1) })
if (notMigrated.chapters.some((c) => c.endsWith('/DONE'))) fail('міграція: DONE додано до недочитаної книжки')

// 13d. XP-баланс: відповідь важить більше за позначку «вивчено» (напрямок C)
if (XP.answerOk <= XP.learnWord) fail(`XP: відповідь (${XP.answerOk}) має важити більше за позначку (${XP.learnWord})`)

console.log(
  `Валідація: слів ${Object.keys(clean).length}/${Object.keys(oldWords).length} ✓ · гейміфікація ✓ ·` +
    ` міграція DONE (${b0.id}) ✓ · XP відповідь/позначка = ${XP.answerOk}/${XP.learnWord}`,
)

// 14. Вправи довідкових вкладок і книжки B1 (напрямок D)
console.log('\n14. Вправи довідкових вкладок + книжки B1')
const rng14 = (() => {
  let s = 42
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648
    return s / 2147483648
  }
})()

// 14a. Займенники: питання валідні, ключі унікальні, раунд повний
const pronKeys = new Set<string>()
let pronQ = 0
PRON_TABLES.forEach((t, ti) => {
  t.rows.forEach((row, ri) => {
    const cis = t.id === 'possessive-map' ? [-1] : row.cells.map((v, i) => (v != null ? i : -1)).filter((i) => i >= 0)
    for (const ci of cis) {
      const q = buildPronQuestion(ti, ri, ci)
      if (!q) { fail(`pron: ${t.id}/${ri}/${ci} — клітинка є, а питання немає`); continue }
      pronQ++
      pronKeys.add(q.key)
      if (q.options.length < 4) fail(`pron: ${q.key} — лише ${q.options.length} варіантів`)
      if (!q.options.includes(q.answer)) fail(`pron: ${q.key} — відповіді немає в варіантах`)
      if (new Set(q.options).size !== q.options.length) fail(`pron: ${q.key} — дублікати варіантів`)
    }
  })
})
if (pronKeys.size !== pronQ) fail(`pron: дублікати ключів (${pronQ} питань, ${pronKeys.size} ключів)`)
if (pronQ < 100) fail(`pron: лише ${pronQ} питань з 112 форм`)
if (buildPronRound(10, rng14).length !== 10) fail('pron: раунд коротший за 10')
const posQ = buildPronQuestion(2, 0, 1)
if (!posQ?.prompt.includes('___') || posQ.answer !== 'meinen') fail(`pron: фрейм mein- пошкоджено: ${posQ?.prompt}`)

// 14b. Прийменники: кожен приклад дає питання, пропуск на місці
let prepQ = 0
PREP_GROUPS.forEach((g, gi) => {
  g.preps.forEach((p, pi) => {
    p.ex.forEach((_, ei) => {
      const q = buildPrepQuestion(gi, pi, ei)
      if (!q) { fail(`prep: ${g.id}/${p.de}/${ei} — приклад без питання`); return }
      prepQ++
      if (!q.prompt.includes('______')) fail(`prep: ${q.key} — немає пропуску`)
      if (!q.options.includes(q.answer)) fail(`prep: ${q.key} — відповіді немає в варіантах`)
      if (new Set(q.options).size !== q.options.length) fail(`prep: ${q.key} — дублікати варіантів`)
      if (!q.promptBi?.uk.trim() || !q.promptBi?.ru.trim()) fail(`prep: ${q.key} — без перекладу`)
    })
  })
})
if (prepQ < 30) fail(`prep: лише ${prepQ} питань (мало бути ≥30 з 38 прикладів)`)

// 14c. Граматика: 3–5 мініпитань до кожної картки з таблицями
let gCards = 0
for (const c of GRAMMAR) {
  if (!c.tables?.length) continue
  gCards++
  const qs = buildGrammarQuestions(c.id, 5, rng14)
  if (qs.length < 3) fail(`grammar: картка ${c.id} дала ${qs.length} питань (треба 3–5)`)
  if (qs.length > 5) fail(`grammar: картка ${c.id} дала ${qs.length} питань (>5)`)
  const keys = new Set(qs.map((q) => q.key))
  if (keys.size !== qs.length) fail(`grammar: ${c.id} — дублікати питань`)
  for (const q of qs) {
    if (!q.options.includes(q.answer)) fail(`grammar: ${c.id}/${q.key} — відповіді немає в варіантах`)
    if (new Set(q.options).size !== q.options.length) fail(`grammar: ${c.id}/${q.key} — дублікати варіантів`)
    if (!q.prompt.includes('„')) fail(`grammar: ${c.id}/${q.key} — промпт без форми`)
  }
}

// 14d. Книжки B1: 8 розділів, по 3 питання на розділ, валідні варіанти,
// відповідь не стоїть завжди на одному місці (аудит B.1)
const ukBad3 = /[ЭэЫыЁё]/
const ruBad3 = /[ЇїІіЄєҐґ]/
for (const b of BOOKS.filter((x) => x.level === 'B1')) {
  if (b.chapters.length < 6) fail(`книжка ${b.id}: ${b.chapters.length} розділів (для B1 мало бути ~8)`)
  const pos = b.chapters.flatMap((ch) => ch.quiz?.map((q) => q.answer) ?? [])
  const zeros = pos.filter((p) => p === 0).length
  if (zeros > pos.length / 2) fail(`книжка ${b.id}: правильна відповідь завжди/часто перша (${zeros}/${pos.length})`)
  b.chapters.forEach((ch, ci) => {
    if (ch.quiz?.length !== 3) fail(`книжка ${b.id}/р${ci + 1}: ${ch.quiz?.length ?? 0} питань замість 3`)
    ch.quiz?.forEach((q, qi) => {
      if (q.options.length !== 4) fail(`${b.id}/р${ci + 1}/п${qi + 1}: ${q.options.length} варіантів замість 4`)
      if (q.answer < 0 || q.answer >= q.options.length) fail(`${b.id}/р${ci + 1}/п${qi + 1}: answer поза межами`)
      if (!q.q.uk.trim() || !q.q.ru.trim()) fail(`${b.id}/р${ci + 1}/п${qi + 1}: питання без перекладу`)
      if (ukBad3.test(q.q.uk) || ruBad3.test(q.q.ru)) fail(`${b.id}/р${ci + 1}/п${qi + 1}: гігієна мов у питанні`)
      const uks = new Set(q.options.map((o) => o.uk))
      if (uks.size !== q.options.length) fail(`${b.id}/р${ci + 1}/п${qi + 1}: дублікати варіантів`)
      for (const o of q.options) {
        if (!o.uk.trim() || !o.ru.trim()) fail(`${b.id}/р${ci + 1}/п${qi + 1}: варіант без перекладу`)
        if (ukBad3.test(o.uk) || ruBad3.test(o.ru)) fail(`${b.id}/р${ci + 1}/п${qi + 1}: гігієна мов у варіанті`)
      }
    })
  })
}

console.log(
  `Вправи: pron ${pronQ} питань (112 форм) ✓ · prep ${prepQ}/38 прикладів ✓ ·` +
    ` grammar ${gCards} карток по 3–5 ✓ · книжки B1: mia 8, niklas 8 розділів по 3 питання ✓`,
)

// 15. Напрямок E «Одна мова наскрізь»: таблиці на схемі Bi, L2 конструктора
const cyrRe15 = /[А-ЯІЇЄҐа-яіїєґ]/

// 15a. GRAMMAR: у head/rows не лишилось рядкових елементів з кирилицею —
// усе двомовне тепер живе у полях Bi { uk, ru }
for (const c of GRAMMAR) {
  c.tables?.forEach((t, ti) => {
    t.head.forEach((h, hi) => {
      if (typeof h === 'string' && cyrRe15.test(h))
        fail(`E: голова ${c.id}/т${ti}/к${hi} — кирилиця поза Bi: «${h}»`)
    })
    t.rows.forEach((r, ri) =>
      r.forEach((cell, ci) => {
        if (typeof cell === 'string' && cyrRe15.test(cell))
          fail(`E: клітинка ${c.id}/т${ti}/р${ri}/к${ci} — кирилиця поза Bi: «${cell}»`)
        if (cell != null && typeof cell !== 'string' && (!cell.uk.trim() || !cell.ru.trim()))
          fail(`E: клітинка ${c.id}/т${ti}/р${ri}/к${ci} — порожня сторона Bi`)
      }),
    )
  })
  c.examples?.forEach((ex, ei) => {
    if (!ex.uk.trim() || !ex.ru.trim()) fail(`E: ${c.id}/прикл${ei} — приклад без uk/ru`)
  })
}

// 15b. PRON_TABLES: клітинки — німецькі рядки або Bi з німецьким префіксом
let biCells15 = 0
for (const t of PRON_TABLES) {
  t.head.forEach((h, hi) => {
    if (typeof h === 'string' && cyrRe15.test(h))
      fail(`E: pron ${t.id} — голова к${hi} з кирилицею поза Bi`)
  })
  t.rows.forEach((r, ri) =>
    r.cells.forEach((c, ci) => {
      if (typeof c === 'string' && cyrRe15.test(c))
        fail(`E: pron ${t.id}/р${ri}/к${ci} — клітинка з кирилицею поза Bi: «${c}»`)
      if (c != null && typeof c !== 'string') {
        biCells15++
        if (!c.uk.trim() || !c.ru.trim()) fail(`E: pron ${t.id}/р${ri}/к${ci} — порожня сторона Bi`)
        if (c.uk.split(' — ')[0].trim() !== c.ru.split(' — ')[0].trim())
          fail(`E: pron ${t.id}/р${ri}/к${ci} — німецький префікс різниться між uk/ru`)
      }
    }),
  )
}
if (biCells15 !== 7) fail(`E: possessive-map має 7 двомовних клітинок, маємо ${biCells15}`)

// 15c. L2 конструктора: після часової обставини — малий займенник перекладу
for (const [timeId, ukTime, ruTime] of [
  ['heute', 'Сьогодні', 'Сегодня'],
  ['jetzt', 'Зараз', 'Сейчас'],
] as const) {
  const s15 = buildSentence({ verb: 'lesen', pron: 'ich', noun: 'buch', time: timeId, tense: 'praesens', form: 'pos' })
  if (s15.uk.startsWith(`${ukTime} Я`))
    fail(`E/L2: займенник з великої посеред речення (${timeId}): «${s15.uk}»`)
  if (!s15.uk.startsWith(`${ukTime} я `))
    fail(`E/L2: очікували «${ukTime} я …» (${timeId}): «${s15.uk}»`)
  if (!s15.ru.startsWith(`${ruTime} я `))
    fail(`E/L2: рос переклад без малого займенника (${timeId}): «${s15.ru}»`)
}
// а речення, що починається займенником, лишається з великої
const s15b = buildSentence({ verb: 'lesen', pron: 'ich', noun: 'buch', time: 'immer', tense: 'praesens', form: 'pos' })
if (!/^Я /.test(s15b.uk)) fail(`E/L2: на початку речення займенник має бути великий: «${s15b.uk}»`)

console.log(
  `Мова наскрізь: GRAMMAR/PRON_TABLES на Bi ✓ · possessive-map ${biCells15}/7 двомовних клітинок ✓ ·` +
    ` L2 конструктора («Сьогодні я…») ✓`,
)


console.log('\n16. Бейджі вкладок: TAB_TOTALS відповідають фактичним обсягам (F/L9)')
{
  const checks16: [string, number, number][] = [
    ['words', TAB_TOTALS.words, TOTAL_WORDS],
    ['nouns', TAB_TOTALS.nouns, NOUNS.length],
    ['verbs', TAB_TOTALS.verbs, VERBS.length],
    ['modal', TAB_TOTALS.modal, MODALS.length],
    ['pronouns', TAB_TOTALS.pronouns, PRON_TOTAL],
    ['preps', TAB_TOTALS.preps, PREP_TOTAL],
    ['idioms', TAB_TOTALS.idioms, IDIOM_TOTAL],
    ['grammar', TAB_TOTALS.grammar, GRAMMAR.length],
    ['books', TAB_TOTALS.books, BOOKS.length],
  ]
  for (const [k16, badge16, fact16] of checks16)
    if (badge16 !== fact16)
      fail(`F/L9: бейдж вкладки ${k16} = ${badge16}, а фактично ${fact16} — оновіть deutsch-totals.ts`)
  if (BOOK_INDEX.length !== BOOKS.length) fail(`F/L9: BOOK_INDEX має ${BOOK_INDEX.length} книжок, а фактично ${BOOKS.length}`)
  for (const [i16, bi16] of BOOK_INDEX.entries()) {
    const b16 = BOOKS[i16]
    if (!b16 || b16.id !== bi16.id || b16.chapters.length !== bi16.chapters)
      fail(`F/L9: BOOK_INDEX[${i16}] не відповідає книжці «${bi16.id}» — оновіть deutsch-totals.ts`)
  }
  console.log('Індекс книжок: ' + BOOK_INDEX.map((b) => `${b.id}:${b.chapters}`).join(' · ') + ' ✓')
  console.log(
    'Бейджі: ' + checks16.map(([k, b]) => `${k}=${b}`).join(' · ') + ' ✓',
  )
}

console.log(errors === 0 ? '\nOK — усі перевірки пройдено ✔' : `\nПОМИЛОК: ${errors} ✘`)
if (errors > 0) process.exit(1)
