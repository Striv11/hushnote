# Work log

Newest entries at the bottom. Each entry records what actually changed, what was learned, and what comes next.

## 2026-12-14 — Day 1
- Chose the idea: on-device speech-to-notes (backlog, Cognition & AI). Named it hushnote.
- Scaffolded Vite + TypeScript (strict) + Vitest + ESLint + Prettier; `check.sh` runs format check, lint, tsc, tests; CI and a GitHub Pages workflow are in place.
- Implemented the tokenizer (contractions, hyphens, unicode, offsets), a sentence splitter aware of abbreviations, a stopword list, and RAKE keyphrase extraction. 14 tests.
- Learned: my first test expectations were wrong, not the code ("need" is not a stopword; "minimal set" ranks 6th), so the tests now assert real RAKE behaviour.
- Next: day 2, TF-IDF, TextRank summaries, TextTiling segmentation and action items.

## 2026-12-15 — Day 2
- Added `src/text/tfidf.ts` (smoothed idf, sparse vectors, cosine), `summarize.ts` (TextRank over a tf-idf sentence graph, dangling mass handled so scores sum to 1), `segment.ts` (TextTiling with depth scores and peak-only boundaries) and `actions.ts` (commitments, deadlines, questions).
- Tests use a 15-sentence, 3-topic fixture; both boundaries are found at the right sentences. 12 new tests.
- Learned: questions that mention a deadline ("Can we ship by Friday?") must be classified as questions, so the question check precedes the commitment check.
- Next: day 3, audio pipeline (resampler, VAD, chunker, stitcher).
