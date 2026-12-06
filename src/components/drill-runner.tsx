'use client'

// ============================================================
// СПІЛЬНИЙ БІГУН ВПРАВ ДОВІДКОВИХ ВКЛАДОК (напрямок D):
// питання за питанням, миттєва перевірка, підсумок із помилками
// і «Ще раз». Прогрес пишеться через record(key, ok, kind) —
// kind: 'pron' | 'prep' | 'grammar' (XP у gamify.ts).
// ============================================================

import { useMemo, useState } from 'react'
import { useL } from '@/lib/i18n'
import { SpeakBtn } from '@/lib/trainer'
import { type Kind } from '@/lib/gamify'
import { drillShuffle, type DrillQ } from '@/lib/deutsch-drills'

type RecordFn = (key: string, ok: boolean, kind: Kind) => void

export function DrillRunner({ questions, kind, record, onAgain, note }: {
  questions: DrillQ[]
  kind: Kind
  record: RecordFn
  onAgain: () => void
  note?: string
}) {
  const L = useL()
  const [idx, setIdx] = useState(0)
  const [chosen, setChosen] = useState<string | null>(null)
  const [score, setScore] = useState(0)
  const [mistakes, setMistakes] = useState<DrillQ[]>([])

  const q = questions[idx]

  // Чесна позиція відповіді (аудит B.1): варіанти перемішуються
  // на кожне питання, правильна не стоїть завжди першою
  const opts = useMemo(() => (q ? drillShuffle(q.options) : []), [q])

  if (!q) {
    return (
      <div className="rounded-3xl border-2 border-zinc-800 bg-white p-8 text-center shadow-md">
        <div className="text-5xl">🎉</div>
        <p className="mt-3 text-xl font-black text-zinc-900">
          {L('Готово!', 'Готово!')} {score} / {questions.length}
        </p>
        {mistakes.length > 0 && (
          <div className="mx-auto mt-4 max-w-md rounded-2xl border border-rose-200 bg-rose-50 p-4 text-left">
            <p className="text-xs font-bold uppercase tracking-wide text-rose-700">
              {L('Варто повторити', 'Стоит повторить')}
            </p>
            <ul className="mt-2 space-y-1">
              {mistakes.map((m) => (
                <li key={m.key} className="truncate text-sm font-semibold text-zinc-800">
                  · {m.prompt} → <span className="text-emerald-700">{m.answer}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <button
          type="button"
          onClick={() => {
            setIdx(0)
            setChosen(null)
            setScore(0)
            setMistakes([])
            onAgain()
          }}
          className="mt-5 rounded-xl bg-zinc-900 px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-zinc-700"
        >
          ↺ {L('Ще раз', 'Ещё раз')}
        </button>
      </div>
    )
  }

  const answer = (opt: string): void => {
    if (chosen !== null) return
    setChosen(opt)
    const ok = opt === q.answer
    record(q.key, ok, kind)
    if (ok) setScore((s) => s + 1)
    else setMistakes((m) => [...m, q])
  }

  const next = (): void => {
    setChosen(null)
    setIdx((i) => i + 1)
  }

  return (
    <div className="rounded-3xl border-2 border-zinc-800 bg-white p-6 shadow-md">
      <p className="text-center text-xs font-bold uppercase tracking-wide text-zinc-400">
        {idx + 1} / {questions.length} · ✓ {score}
      </p>
      <p className="mt-4 text-center text-xl font-black leading-snug text-zinc-900">{q.prompt}</p>
      {q.promptBi && (
        <p className="mt-1.5 text-center text-sm font-semibold text-zinc-500">
          {q.promptBi.uk} / {q.promptBi.ru}
        </p>
      )}
      <div className="mt-3 flex justify-center">
        <SpeakBtn text={q.answer} />
      </div>
      {q.hint && (
        <p className="mt-2 text-center">
          <span className="inline-block rounded-full border border-zinc-300 bg-zinc-50 px-3 py-1 text-xs font-bold text-zinc-600">
            {q.hint}
          </span>
        </p>
      )}
      {note && <p className="mt-2 text-center text-[11px] leading-relaxed text-zinc-400">{note}</p>}
      <div className="mx-auto mt-5 grid max-w-md gap-2">
        {opts.map((opt) => {
          const isAnswer = opt === q.answer
          const isChosen = opt === chosen
          const state = chosen === null ? 'idle' : isAnswer ? 'ok' : isChosen ? 'bad' : 'dim'
          return (
            <button
              key={opt}
              type="button"
              onClick={() => answer(opt)}
              className={`rounded-xl border-2 px-4 py-3 text-left text-sm font-bold transition-all ${
                state === 'idle'
                  ? 'border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400 hover:bg-zinc-50'
                  : state === 'ok'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                    : state === 'bad'
                      ? 'border-rose-400 bg-rose-50 text-rose-700'
                      : 'border-zinc-200 bg-zinc-50 text-zinc-400 opacity-60'
              }`}
            >
              {opt}
              {state === 'ok' && ' ✓'}
              {state === 'bad' && ' ✗'}
            </button>
          )
        })}
      </div>
      {chosen !== null && (
        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={next}
            className="rounded-xl bg-zinc-900 px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-zinc-700"
          >
            {idx + 1 < questions.length ? `${L('Далі', 'Далее')} →` : L('Підсумок', 'Итог')}
          </button>
        </div>
      )}
    </div>
  )
}
