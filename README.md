# hushnote

> Private speech-to-notes: on-device Whisper transcription plus local keyword, topic and summary extraction. Nothing leaves your device.

![CI](https://github.com/Striv11/hushnote/actions/workflows/ci.yml/badge.svg)

**Live demo:** https://striv11.github.io/hushnote/ (planned; the Pages workflow is in place, the real UI lands on day 5)

## Problem
Meetings, lectures and voice memos pile up as audio nobody re-listens to. Cloud transcription services fix that by uploading your recordings to someone else's server, which is a non-starter for interviews, therapy notes, legal calls or anything confidential. People need searchable, skimmable notes from speech without giving the audio away.

## Motivation
Everything runs in the browser tab: Whisper through transformers.js (ONNX/WASM, WebGPU when available), and the note-making intelligence is written from scratch rather than borrowed from an API. The engineering ideas explored:

- Classic unsupervised NLP implemented by hand: RAKE keyphrases, TF-IDF, TextRank summaries, TextTiling topic segmentation.
- A streaming audio pipeline: decode, resample to 16 kHz, voice-activity detection, overlapping chunks and transcript stitching.
- A worker protocol with cancellation and progress for heavy model inference, testable with a fake transcriber.
- Product concerns: offline PWA, local storage, export formats, performance budgets.

## Architecture
```
 file / mic ──► decode + resample (16 kHz mono) ──► VAD + chunker (30 s, 5 s overlap)
                                                          │
                                         Web Worker: Whisper (transformers.js)
                                                          │
                                              stitcher (dedupe overlap)
                                                          │
                          transcript with timestamps ─────┤
                                                          ▼
                       text engine: RAKE · TF-IDF · TextRank · TextTiling · action items
                                                          │
                              UI panels ◄── IndexedDB library ──► export (MD / SRT / TXT)
```
Key invariants: no network calls other than the one-time static model download; text analysis is pure, deterministic and framework-free (`src/text`).

Status: `src/text` has the tokenizer, sentence splitter, stopwords, RAKE, TF-IDF, TextRank summaries, TextTiling topic segmentation and action-item/question detection. `src/audio` has a windowed-sinc resampler, energy VAD, overlapping chunk planner and transcript stitcher (browser `decodeFile` wraps `AudioContext`).

## Setup
Prerequisites: Node 22+.
```
npm ci
npm run dev        # local dev server
npm test           # unit tests
bash check.sh      # format check, lint, type-check, tests (same as CI)
```

## Demo
Planned. The day-1 build contains a placeholder page where pasted text yields keyphrases (`npm run dev`). The two-minute demo (drop a recording, watch the transcript and notes appear) arrives with the UI on day 5.

## Design decisions & trade-offs
- **From-scratch text analysis over an LLM**: deterministic, tiny, and instant; trades abstractive quality for privacy and speed.
- **RAKE first**: no corpus needed, works on a single transcript, easy to test.
- **Interface-based transcriber**: lets tests and e2e run without downloading model weights.

## Roadmap
See [PLAN.md](PLAN.md) for the 7-day arc.
- [x] Day 1: scaffold, tokenizer, RAKE
- [x] Day 2: TF-IDF, TextRank, TextTiling, action items
- [x] Day 3: audio pipeline
- [ ] Day 4: Whisper worker
- [ ] Day 5: UI
- [ ] Day 6: persistence, export, PWA
- [ ] Day 7: e2e, benchmarks, screenshots

## License
MIT. See [LICENSE](LICENSE).
