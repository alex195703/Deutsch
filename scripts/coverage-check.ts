import { BOOKS, tokenize, lookupAt, BASE_GLOSSARY } from '../src/lib/deutsch-books'
for (const b of BOOKS.filter((x) => ['mia', 'niklas'].includes(x.id))) {
  const miss: Record<string, number> = {}
  let total = 0, hit = 0
  for (const ch of b.chapters) {
    for (const p of ch.paragraphs) {
      const toks = tokenize(p.de)
      for (let i = 0; i < toks.length; i++) {
        if (!toks[i].isWord) continue
        total++
        const r = lookupAt(toks, i, b)
        if (r) { hit++; continue }
        const key = toks[i].core
        miss[key] = (miss[key] ?? 0) + 1
      }
    }
  }
  console.log(`=== ${b.id}: покриття ${hit}/${total} (${Math.round(hit / total * 100)}%)`)
  console.log(Object.entries(miss).map(([k, v]) => `${k}×${v}`).sort().join('  '))
}
