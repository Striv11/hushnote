import { splitSentences } from "./tokenize";

export type NoteKind = "action" | "question";

export interface NoteItem {
  kind: NoteKind;
  index: number;
  sentence: string;
  /** Deadline phrase if one was found, e.g. "by friday". */
  due?: string;
}

const COMMITMENT =
  /\b(i'll|i will|we'll|we will|i'm going to|we're going to|i can take|let me|we need to|i need to|you need to|we should|we have to|i have to|someone should|please|don't forget to|make sure (?:to|we|you)|follow up|action item|todo|to-do)\b/i;
const DEADLINE =
  /\b((?:by|before|until|on|next)\s+(?:end of (?:day|the day|week|the week|month)|eod|eow|tomorrow|today|tonight|monday|tuesday|wednesday|thursday|friday|saturday|sunday|next week|(?:the )?\d{1,2}(?:st|nd|rd|th)?)|by (?:the )?end of \w+)\b/i;
const QUESTION_START =
  /^(who|what|when|where|why|how|which|can|could|should|would|will|do|does|did|is|are|was|were|have|has)\b/i;

/** Flag action items (commitments, to-dos, deadlines) and questions, in transcript order. */
export function detectItems(text: string): NoteItem[] {
  const items: NoteItem[] = [];
  splitSentences(text).forEach((sentence, index) => {
    const isQuestion = /\?\s*$/.test(sentence);
    const deadline = DEADLINE.exec(sentence)?.[1];
    // A question like "Can we ship by Friday?" is a question, not a commitment.
    if (!isQuestion && (COMMITMENT.test(sentence) || deadline)) {
      items.push({
        kind: "action",
        index,
        sentence,
        ...(deadline ? { due: deadline.toLowerCase() } : {}),
      });
    } else if (isQuestion || (QUESTION_START.test(sentence) && /\?/.test(sentence))) {
      items.push({ kind: "question", index, sentence });
    }
  });
  return items;
}
