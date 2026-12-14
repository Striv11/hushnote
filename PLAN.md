# Plan

Seven-day arc. Every milestone has acceptance criteria that can be checked by a test or a command.

| Day | Milestone                                                                                                                                      | Acceptance criteria                                                                                                                                                                                      | Status |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 1   | Scaffold (Vite + TS + Vitest + ESLint + Prettier, CI, Pages workflow); tokenizer, sentence splitter, stopwords, RAKE keyphrases               | `bash check.sh` passes; RAKE ranks "linear diophantine equations" first on the reference text; no stopword/number-only phrases; deterministic output; `npm run build` emits `dist/`                      | [x]     |
| 2   | Topic and summary engine: TF-IDF, TextRank extractive summary, TextTiling topic segmentation, action-item and question detection              | On a fixture 3-topic transcript, segmentation finds both boundaries (±1 sentence); summary picks the sentences with the highest centrality; action-item detector flags "I'll/we need to/by Friday" lines | [x]    |
| 3   | Audio pipeline: decode any file to 16 kHz mono Float32, energy VAD, overlapping chunker, transcript stitcher that dedupes overlap              | Unit tests: resampler preserves a 440 Hz tone's frequency; chunker covers all samples with 30 s windows and 5 s overlap; stitcher removes duplicated overlap words on a synthetic case                    | [ ]    |
| 4   | Whisper in a Web Worker via transformers.js (WASM, WebGPU when present), model download progress and cache, a `Transcriber` interface + fake   | Worker protocol tested with the fake transcriber (progress, partial, done, error, cancel); real model loads in the browser demo and transcribes the bundled 10 s sample                                  | [ ]    |
| 5   | UI: landing section, empty state, drop zone and microphone recording, live transcript with timestamps, keyphrases/topics/summary panels        | Responsive at 360 px and 1280 px; empty state explains first step; loading and error states visible; light and dark themes; keyboard shortcuts (R record, Space play, / search, E export)                 | [ ]    |
| 6   | Persistence and export: IndexedDB library, search across notes, Markdown/SRT/TXT export, PWA offline shell                                     | Reload restores notes; search finds a word in a saved note; SRT export parses back to the same cues; app shell loads offline (service worker test)                                                       | [ ]    |
| 7   | Playwright e2e, performance benchmark and budgets, screenshots in README, polish and docs                                                      | e2e: load → transcribe sample (fake transcriber) → keyphrases shown → export; benchmark: analysis of 10k words < 200 ms; Lighthouse-style budget (JS < 250 kB gz excluding model) enforced in check.sh   | [ ]    |

## Stretch

- Speaker-change heuristics from pause length
- Multilingual models and auto language detection
- Export to Obsidian-style linked notes
