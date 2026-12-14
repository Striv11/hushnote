# Work log

Newest entries at the bottom. Each entry records what actually changed, what was learned, and what comes next.

## 2026-12-14 — Day 1
- Chose the idea: on-device speech-to-notes (backlog, Cognition & AI). Named it hushnote.
- Scaffolded Vite + TypeScript (strict) + Vitest + ESLint + Prettier; `check.sh` runs format check, lint, tsc, tests; CI and a GitHub Pages workflow are in place.
- Implemented the tokenizer (contractions, hyphens, unicode, offsets), a sentence splitter aware of abbreviations, a stopword list, and RAKE keyphrase extraction. 14 tests.
- Learned: my first test expectations were wrong, not the code ("need" is not a stopword; "minimal set" ranks 6th), so the tests now assert real RAKE behaviour.
- Next: day 2, TF-IDF, TextRank summaries, TextTiling segmentation and action items.
