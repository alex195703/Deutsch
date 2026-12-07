'use client'

// ============================================================
// DEUTSCH A1–B1 — тренажер німецької мови.
// ------------------------------------------------------------
// Чотирнадцять вкладок: Слова (75 тем трьох рівнів · 1 502 слова
// з прикладами-реченнями), Картки (фліп-картки з озвучкою), Вікторина (переклад
// урозтріч), Артиклі (der/die/das), Дієслова (Präsens),
// Модальні (6 модальних дієслів — таблиці, рамка, вправи),
// Займенники (таблиці всіх відмінків з озвучкою форм),
// Прийменники (групи за відмінком, приклади застосування),
// Живі фрази (побутові формули, прислів'я, ідіоми),
// Конструктор (речення у трьох часах, ствердження/заперечення),
// Граматика (шпаргалка), Читанка (книжки, де тап по слову
// показує переклад), Екзамен (симулятор іспиту: 25 питань у
// п'яти частинах — лексика, артиклі, граматика, аудіювання,
// читання — таймер 20 хв, розбір помилок) і Прогрес (ранги
// A1.1→B1.3, XP, траєкторія тем і досягнення — gamify.ts).
// Прогрес — у браузері (localStorage), вибір мови — лише в
// адресі (?lang). Важкі вкладки завантажуються ліниво — див. імпорти.
// ============================================================

import { useState } from 'react'
import dynamic from 'next/dynamic'
import { LangSwitch, useL, useTitle } from '@/lib/i18n'
import { TAB_TOTALS } from '@/lib/deutsch-totals'
import { useProgress } from '@/lib/trainer'
import { useGamify } from '@/lib/gamify'
import { AchievementToast, ProgressTab } from '@/components/progress-panel'
import { CardsTab, WordsTab } from '@/components/words-cards'

// Ліниві вкладки (напрямок F, дефект L9): кожна — окремий чанк і
// завантажується на перший клік, а не разом зі сторінкою. У першому
// завантаженні лишаються лише словник («Слова»), легкі «Картки»,
// панель прогресу і шапка; числа-бейджі вкладок беруться з
// deutsch-totals.ts, щоб не тягнути словники заради довжин масивів.
const TabLoader = () => (
  <div className="flex min-h-64 items-center justify-center rounded-2xl border border-zinc-200 bg-white text-sm font-semibold text-zinc-400">
    …
  </div>
)

const QuizTab = dynamic(() => import('@/components/drills').then((m) => m.QuizTab), { loading: TabLoader })
const ArticlesTab = dynamic(() => import('@/components/drills').then((m) => m.ArticlesTab), { loading: TabLoader })
const VerbsTab = dynamic(() => import('@/components/drills').then((m) => m.VerbsTab), { loading: TabLoader })
const ModalTab = dynamic(() => import('@/components/modal-verbs').then((m) => m.ModalTab), { loading: TabLoader })
const PronounsTab = dynamic(() => import('@/components/pronouns-tab').then((m) => m.PronounsTab), { loading: TabLoader })
const PrepsTab = dynamic(() => import('@/components/preps-tab').then((m) => m.PrepsTab), { loading: TabLoader })
const PhrasesTab = dynamic(() => import('@/components/phrases-live').then((m) => m.PhrasesTab), { loading: TabLoader })
const BuilderTab = dynamic(() => import('@/components/builder-tab').then((m) => m.BuilderTab), { loading: TabLoader })
const GrammarTab = dynamic(() => import('@/components/grammar').then((m) => m.GrammarTab), { loading: TabLoader })
const BooksTab = dynamic(() => import('@/components/reader').then((m) => m.BooksTab), { loading: TabLoader })
const ExamTab = dynamic(() => import('@/components/exam-tab').then((m) => m.ExamTab), { loading: TabLoader })

type Tab = 'words' | 'cards' | 'quiz' | 'articles' | 'verbs' | 'modal' | 'pronouns' | 'preps' | 'phrases' | 'builder' | 'grammar' | 'books' | 'exam' | 'progress'

// Бейдж автора: аватар, при наведенні або кліку показує ім'я та email
function AuthorBadge({
  className = '',
  size = 'h-16 w-16',
  ring = 'ring-zinc-200',
  img = '/avatar.png',
  align = 'center',
}: {
  className?: string
  size?: string
  ring?: string
  img?: string
  align?: 'center' | 'left'
}) {
  const L = useL()
  const [tip, setTip] = useState(false)
  return (
    <div className={`group relative inline-block ${className}`}>
      <button
        type="button"
        onClick={() => setTip((v) => !v)}
        aria-label={L('Автор — контакти', 'Автор — контакты')}
        className="block cursor-pointer rounded-2xl focus:outline-none"
      >
        <img
          src={img}
          alt={L('Аватар автора', 'Аватар автора')}
          className={`${size} rounded-2xl object-cover shadow-lg ring-1 ${ring}`}
        />
      </button>
      <div
        className={`absolute top-full z-30 mt-2 rounded-xl bg-zinc-900/95 px-3 py-2 text-center text-xs leading-relaxed text-white shadow-xl ring-1 ring-white/10 ${
          align === 'center' ? 'left-1/2 -translate-x-1/2' : 'left-0'
        } ${tip ? 'opacity-100' : 'pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100'}`}
      >
        <span className="block whitespace-nowrap font-semibold">{L('Автор: проф. Орлов О.В.', 'Автор: проф. Орлов А.В.')}</span>
        <a href="mailto:avorlovav@gmail.com" className="whitespace-nowrap underline decoration-zinc-500 underline-offset-2">
          avorlovav@gmail.com
        </a>
      </div>
    </div>
  )
}

export default function DeutschTrainer() {
  const L = useL()
  useTitle('Німецька A1–B1 — тренажер професора Орлова О.В.', 'Немецкий A1–B1 — тренажёр профессора Орлова А.В.')
  const { map, record, setLearned, resetAll, learnedCount, importMap } = useProgress()
  const { rank, s: g, snap } = useGamify()
  const [tab, setTab] = useState<Tab>('words')

  const TABS: { id: Tab; label: string }[] = [
    { id: 'words', label: `📚 ${L('Слова', 'Слова')} ${TAB_TOTALS.words}` },
    { id: 'cards', label: `🃏 ${L('Картки', 'Карточки')}` },
    { id: 'quiz', label: `🎯 ${L('Вікторина', 'Викторина')}` },
    { id: 'articles', label: `🚦 ${L('Артиклі', 'Артикли')} ${TAB_TOTALS.nouns}` },
    { id: 'verbs', label: `⚡ ${L('Дієслова', 'Глаголы')} ${TAB_TOTALS.verbs}` },
    { id: 'modal', label: `🗝️ ${L('Модальні', 'Модальные')} ${TAB_TOTALS.modal}` },
    { id: 'pronouns', label: `👥 ${L('Займенники', 'Местоимения')} ${TAB_TOTALS.pronouns}` },
    { id: 'preps', label: `🔗 ${L('Прийменники', 'Предлоги')} ${TAB_TOTALS.preps}` },
    { id: 'phrases', label: `🗣️ ${L('Живі фрази', 'Живые фразы')} ${TAB_TOTALS.idioms}` },
    { id: 'builder', label: `🧩 ${L('Конструктор', 'Конструктор')}` },
    { id: 'grammar', label: `📖 ${L('Граматика', 'Грамматика')} ${TAB_TOTALS.grammar}` },
    { id: 'books', label: `📕 ${L('Читанка', 'Книги')} ${TAB_TOTALS.books}` },
    { id: 'exam', label: `🎓 ${L('Екзамен', 'Экзамен')}` },
    { id: 'progress', label: `🏆 ${L('Прогрес', 'Прогресс')}` },
  ]

  return (
    <div className="relative flex min-h-screen flex-col bg-gradient-to-b from-zinc-50 via-white to-zinc-50">
      {/* Перемикач мови — праворуч зверху */}
      <div className="absolute right-4 top-4 z-20">
        <LangSwitch />
      </div>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-10">
        {/* Шапка */}
        <header className="pb-4 pt-12 text-center">
          <AuthorBadge img="/author.jpg" />
          <h1 className="mt-4 text-4xl font-black tracking-tight text-zinc-900">
            Deutsch A1–B1{' '}
            <span className="text-2xl font-bold text-zinc-500">
              {L('· тренажер', '· тренажёр')}
            </span>
          </h1>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-zinc-600 sm:text-base">
            {L(
              'Слова з прикладами й озвучкою, картки, вікторина, артиклі, дієслова, модальні дієслова, таблиці займенників у всіх відмінках, прийменники з прикладами, живі фрази і прислівʼя, конструктор речень у трьох часах, шпаргалка з граматики, читанка, де кожне слово показує переклад за торканням, та симулятор екзамену з таймером. Прогрес зберігається у вашому браузері.',
              'Слова с примерами и озвучкой, карточки, викторина, артикли, глаголы, модальные глаголы, таблицы местоимений во всех падежах, предлоги с примерами, живые фразы и пословицы, конструктор предложений в трёх временах, шпаргалка по грамматике, книжки, где каждое слово показывает перевод по касанию, и симулятор экзамена с таймером. Прогресс сохраняется в вашем браузере.',
            )}
          </p>
          <p className="mt-2 text-xs font-semibold text-emerald-700">
            ✅ {learnedCount} / {TAB_TOTALS.words} {L('слів позначено вивченими', 'слов помечено выученными')}
          </p>
          <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
            {rank.emoji} {rank.de} · {g.xp} XP · <span title={L('Серія днів підряд', 'Серия дней подряд')}>🔥 {snap.streakDays}</span>
          </p>
        </header>

        {/* Вкладки */}
        <nav aria-label={L('Розділи тренажера', 'Разделы тренажёра')} className="mb-6">
          <div className="flex flex-wrap justify-center gap-1.5 rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-sm">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                aria-current={tab === t.id ? 'page' : undefined}
                className={`whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-bold transition-colors ${
                  tab === t.id ? 'bg-zinc-900 text-white' : 'text-zinc-600 hover:bg-zinc-100'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </nav>

        {tab === 'words' && (
          <WordsTab map={map} setLearned={setLearned} resetAll={resetAll} learnedCount={learnedCount} />
        )}
        {tab === 'cards' && <CardsTab map={map} setLearned={setLearned} />}
        {tab === 'quiz' && <QuizTab record={record} />}
        {tab === 'articles' && <ArticlesTab record={record} />}
        {tab === 'verbs' && <VerbsTab record={record} />}
        {tab === 'modal' && <ModalTab record={record} />}
        {tab === 'pronouns' && <PronounsTab record={record} />}
        {tab === 'preps' && <PrepsTab record={record} />}
        {tab === 'phrases' && <PhrasesTab map={map} setLearned={setLearned} />}
        {tab === 'builder' && <BuilderTab record={record} />}
        {tab === 'grammar' && <GrammarTab record={record} />}
        {tab === 'books' && <BooksTab record={record} />}
        {tab === 'exam' && <ExamTab record={record} />}
        {tab === 'progress' && <ProgressTab map={map} importMap={importMap} />}
      </main>

      {/* Тости про нові досягнення — поверх будь-якої вкладки */}
      <AchievementToast />

      <footer className="mt-auto border-t border-zinc-200 bg-white py-4">
        <p className="px-4 text-center text-xs leading-relaxed text-zinc-500">
          Deutsch A1–B1 · {L('прогрес — у вашому браузері · озвучка — засобами браузера',
                             'прогресс — в вашем браузере · озвучка — средствами браузера')}
          {' · '}
          <a
            href="https://igroteka-umber.vercel.app"
            className="font-semibold text-zinc-700 underline decoration-zinc-300 underline-offset-2 hover:decoration-zinc-600"
          >
            ← {L('Ігротека', 'Игротека')}
          </a>
        </p>
        <p className="mt-1 px-4 text-center text-xs font-semibold text-zinc-600">
          🎓 {L('Автор і розробник — професор Орлов О.В.', 'Автор и разработчик — профессор Орлов А.В.')}
        </p>
      </footer>
    </div>
  )
}
