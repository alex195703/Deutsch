## Task ID 17 — Конструктор: W-питання (питальні слова) (2026-12-15)

- НОВЕ: у формі «питання» тепер не лише Ja/Nein-Frage, а й W-питання. За схемами: P1 sein — wie/warum (Wie ist der Kaffee? / Warum ist der Kaffee gut? — у Futur з «sein»: Warum wird er gut sein?); P2 haben і P3 перехідні і P3b brauchen — wer/was/wann/warum; P4 рух — gehen/fahren → wohin, kommen → woher, + wann/warum (Wohin gehst du? Woher kommst du?).
- Граматика: W-слово на 1-му місці, дієслово одразу за ним (V2); wer — питання до підмета: займенник-підмет зникає, дієслово у 3-тій особі однини (Wer liest heute das Buch? — Хто сьогодні читає книгу?), у Perfekt-перекладі — чоловіча форма; was — до додатка: додаток зникає (Was liest du? / Was hast du? / Was brauchst du?); wann — без обставини часу (Wann werde ich kommen?); переклад uk/ru — порядок слів не змінюється, лише знак «?».
- src/lib/deutsch-builder.ts: тип WWord, словники WQ_DE/WQ_UK/WQ_RU + W_WORDS (підписи для UI), W_NOTE (правило V2) і WER_NOTE (wer = 3-тє лице) у notes; wqFor(v) — валідні питальні слова схеми; Built.wq, BuildInput.wq; W-гілки в усіх 5 builder'ах (ранній return, старі гілки недоторкані); buildSentence валідує wq за схемою; randomBuilt — серед питальних (30 %) ~40 % з W-словом; фікс: у sein-warum Futur не губився інфінітив «sein».
- src/components/builder-tab.tsx: для ❓ з'являється рядок чіпів «Питальне слово»: «без слова (Ja/Nein)» + Wer/Was/Wohin/Woher/Wann/Warum/Wie з uk/ru-підписами, фільтр за схемою (при зміні дієслова невалідний wq скидається); у «Тренувати» окрема підказка «W-питання: питальне слово — перше слово речення!».
- scripts/test-deutsch.ts: +36 eq (усі схеми × W-слова × часи, uk/ru-переклади, wer-Perfekt, валідація wqFor і відхилення sein+was), матриця розширена: питання × [Ja/Nein + валідні W] → 19 050 речень (13 002 питань, 9 978 W) з інваріантами: W-слово перше, «?» наприкінці, без nicht/kein, пояснення V2 на місці.
- Перевірки: bun run test OK (19 050 речень), tsc --noEmit OK, eslint OK, next build OK — повний локальний CI перед пушем.

## Task ID 16 — Конструктор: форма питання Ja/Nein-Frage (2026-12-14)

- НОВЕ: третя форма речення «питання» (Ja/Nein-Frage — дієслово на 1-му місці) поруч зі ствердженням/запереченням в усіх 5 схемах двигуна: P1 sein (Ist der Kaffee gut? / War … ? / Wird … sein?), P2 haben (Habe ich Zeit? / Hatte … ? / Werde … haben?), P3 перехідні (Lese ich heute das Buch? — у Perfekt на 1-му місці aux, у Futur — werde), P3b brauchen (Brauche ich Zeit?), P4 рух (Geht er heute? / Ist er gestern gegangen?). Питання не комбінується із запереченням (рівень A1).
- Переклад uk/ru: порядок слів не змінюється — лише знак «?» + спільне пояснення Q_NOTE про інверсію (Ja/Nein-Frage) у notes; фікс L2 (мала літера підмета після часової обставини) діє і в питаннях.
- src/lib/deutsch-builder.ts: тип SentenceForm ('pos'|'neg'|'quest'), поле Built.form, у BuildInput і всіх builder'ах параметр form замість neg; tokensOf (токени без .?!); randomBuilt дає ~30 % питань; gRu/idxTr (H3/L2) повністю збережені — фічу злито поверх «Напряму F» (клон head 90e0e9396e).
- src/components/builder-tab.tsx: три чіпи форми ✓ ствердження / ✗ заперечення / ❓ питання; у «Тренувати» для питань підказка «❓ Це питання (Ja/Nein-Frage)…».
- scripts/test-deutsch.ts: +20 точкових eq для питань (усі схеми × часи, Sie-форма, uk/ru-переклади), матриця розширена до трьох форм — ~9 тис. речень (3 тис. питань) з інваріантами: «?» наприкінці, без nicht/kein у питанні, переклад із «?», Q_NOTE на місці; randomBuilt 60 спроб.
- Перевірки: bun run test OK, tsc --noEmit OK, eslint OK, next build OK (повний локальний прогін CI перед пушем).

## Task ID 15 — Розділ «Модальні дієслова» (2026-11-09)

- Локальна копія після збою пісочниці відкотилася до старого стану → синхронізовано з GitHub (head 550f4adc): фрази вже 153/12 груп, конструктор 16/18/16/11 — розширення виконано раніше.
- НОВЕ: розділ «Модальні» (🗝️, 11-та вкладка): src/lib/deutsch-modal.ts (6 дієслів, pr/pt×6 форм, 18 прикладів-рамок, пастки, 9 підказок-сенсів) + src/components/modal-verbs.tsx (Таблиці / Приклади / Тренувати: форма+порядок+смисл, XP kind='verb').
- page.tsx: вкладка після «Дієслова», опис шапки, коментар; tests: секція 11 «Модальні» (правила ich=er, wir=inf, рамка, гігієна, точкові eq) — гейміфікація стала 12.
- Перевірки: bun test OK, tsc OK, build OK. Пуш 5 файлів (5639c77d…7e9bd784). Живий сайт: вкладка, таблиці, приклади, вправа + тост досягнення «Перша перемога» — перевірено agent-browser.
- Відновлено /tmp/ghtoken (користувач мав відкликати PAT — нагадати ще раз).

## Task ID 16 — «Крок 0»: патч стабільності (2026-12-06)

- 10 правок у 9 файлах за реєстром аудиту (C1–C3, H1–H4, H6, M1, M7, L8): exam-tab (крах на останньому питанні → підсумок; підтвердження «Завершити»), новий src/app/error.tsx, next.config без ignoreBuildErrors, deutsch-exam (варіанти частин 3 і 5 через buildOptions; два різні питання на дієслова), deutsch-builder (man → 3-тя особа однини, Sie → переклад «ви», рід рос. перекладу gRu), gamify (Книголюб: повний ключ `${bid}/DONE`), words-cards (кнопки на останній картці + підсумок), package.json (test-exam.ts у npm test).
- Тести: bun test (обидва скрипти) OK — додано статистику позицій (2000 варіантів/рівень: 24,8–25,3 %) і точкові перевірки man/Sie/gRu/booksRead у test-deutsch.ts. tsc OK, build OK (типи перевіряються в збірці), lint OK.
- Браузер (next start + agent-browser): екзамен 25/25 → «Підсумок» показує результат; «Завершити» питає підтвердження; остання картка теми — «Знаю» активна, підсумок теми видно, «→» повертає на початок; конструктор: «Man liest heute das Buch.» / «Тут читають книгу.», «Sie lesen…» → «Ви читаєте книгу.».

## Напрямок E — «Одна мова наскрізь» (2026-12-06)

- M6: таблиці граматики (165 елементів) і займенників (7 клітинок possessive-map + 12 голів) переведено на двомовну схему Bi { uk, ru }; 12 examples — { de, uk, ru }; тип GTable/PrON_TABLES — (string|Bi). Автоскрипт scripts/e_migrate_grammar.py + словник 49 uk-only термінів.
- Озвучка читає лише німецьку частину: pronouns-tab speak(cellDe(c)), «mein — мій» → «mein».
- <html lang> слідує за мовою: i18n init + setLang (з suppressHydrationWarning у layout).
- L2: builder buildTrans/buildMove — займенник перекладу з малої після часової обставини («Сьогодні я читаю…»), cap лише на початку речення.
- UI-склейки → L(): trainer SpeakBtn title/aria, i18n LangSwitch aria-label.
- drills: buildGrammarQuestions читає клітинки мовою інтерфейсу (getLang), possessive-map відповідь з німецького префікса, гард-фільтри типів; hint — коротка назва відмінка.
- Тест 15: GRAMMAR/PRON_TABLES без кирилиці поза Bi, 7/7 двомовних клітинок, L2 (heute/jetzt/immer). npm test · tsc · eslint · build — green.

## Напрямок F — «Продуктивність і гігієна» (2026-12-06)

- L9 (ліниві вкладки): 11 вкладок (quiz/articles/verbs/modal/pronouns/preps/phrases/builder/grammar/books/exam) → next/dynamic з TabLoader; у першому завантаженні лишились словник («Слова»), «Картки», легка панель прогресу і шапка. Бейджі вкладок — з нового легкого модуля deutsch-totals.ts (TAB_TOTALS + BOOK_INDEX), бо page.tsx раніше імпортував заради чисел NOUNS/GRAMMAR/VERBS/BOOKS.
- Ключова причина важкого першого завантаження — gamify.ts імпортував BOOKS (тексти 6 книжок) заради migrateBookDones: замінено на BOOK_INDEX (id + кількість розділів).
- Метрика (scripts/f_bundle_metric.py, чанки з index.html): JS 1437→974 КБ raw, 428→298 КБ gzip (−32 % / −30 %); CSS 45 КБ без змін. Probe: GRAMMAR, BOOKS, EXAM — у lazy-чанках; у першому завантаженні лише словник.
- CI: .github/workflows/ci.yml — bun install --frozen-lockfile → tsc --noEmit → eslint → bun run test → next build (bun run test, не bun test — це раннер bun).
- L7: README переписаний (A1–B1, 14 вкладок, екзамен, 6 книжок/52 розділи, секція «Перевірка якості»); картка вітрини igroteka/igroteka/page.tsx — «Німецька A1–B1», актуальні обсяги й опис.
- M2: «die -» → «лише однина / только ед. число» у 5 місцях (words-cards ×2, drills ×2, reader глосарій).
- L4: картки-кнопки (words-cards CardsTab, phrases-live) → div з role="button"/tabIndex/onKeyDown — всередині тепер валідні кнопки озвучки (SpeakBtn вже має stopPropagation).
- L5: дубль тоста досягнень прибрано (page.tsx рендерить глобально; progress-panel більше не дублює, justUnlocked з ProgressTab знято).
- L6: мертвий hidePrompt (ExamQ + запис у Hören) видалено; дубль-коментар над verbQPres прибрано; optionSpeak і «прапорець man» уже не існували після Кроку 0/B.
- L1: опечатки — «Будь ласка! (у відповідь на подяку)», «Правильно! / Погоджуюсь!» (був русизм «Соглашаюсь»), «Теперішній» замість «Присутній» (табл. модальних Präteritum), обрізаний «imens: eines/einer» → «eines/einer (неозначений артикль)» + клітинка переведена на Bi.
- Пропуск E: 6 склеєних «укр / рос» у drills (приклади ×2, verb/note ×4) → B(); useBi додано у QuizTab/ArticlesTab/VerbsTab.
- Тест 16 (новий): TAB_TOTALS = факт (words=1502, nouns=802, verbs=36, modal=6, pronouns=112, preps=38, idioms=153, grammar=28, books=6) і BOOK_INDEX = BOOKS (id + розділи) — бейджі не розсинхронізуються.
- Верифікація: bun run test (16 секцій) ✓ · tsc --noEmit ✓ · eslint ✓ · next build ✓ · вітрина igroteka tsc ✓.
