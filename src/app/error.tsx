'use client'

// ============================================================
// МЕЖА ПОМИЛОК (Next.js error boundary). Без цього файлу будь-
// яку помилку рендеру підіймало до кореня — «падав» увесь
// тренажер (дефект C2). Прогрес студента живе в localStorage
// (deutsch-progress-v1 / deutsch-gamify-v1) і від цієї помилки
// не залежить — тому екран про це повідомляє.
// Текст статичний (українською з російським дублем): хуки i18n
// недоступні, якщо помилка сталася в самих провайдерах.
// ============================================================

export default function TabError({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl border-2 border-rose-300 bg-white p-8 text-center shadow-md">
        <div className="text-5xl">🛠️</div>
        <h2 className="mt-3 text-xl font-black text-zinc-900">
          Щось пішло не так
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-zinc-600">
          Цю вкладку не вдалося відобразити. Ваш прогрес збережено — він
          живе у браузері й не залежить від цієї помилки.
        </p>
        <p className="mt-1 text-sm leading-relaxed text-zinc-400">
          Не удалось отобразить вкладку. Ваш прогресс сохранён — перезагрузите страницу.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-5 rounded-xl bg-zinc-900 px-8 py-2.5 text-sm font-bold text-white transition-colors hover:bg-zinc-700"
        >
          ↻ Перезавантажити
        </button>
      </div>
    </div>
  )
}
