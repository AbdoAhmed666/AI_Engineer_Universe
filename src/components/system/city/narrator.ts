/**
 * The guide's voice.
 *
 * Plays one recording at a time and says how far along it is. A line whose
 * recording is missing, blocked or slow to come is timed as if it were read,
 * so the tour goes on at the same pace with or without sound.
 */

import { cues } from "./cues";
import { readingTime, type Language } from "./script";
import { voiceFile } from "./voice";

/** An empty sound, played on the first press so later ones are allowed. */
const SILENCE =
  "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";

/** Splits a line where he takes a breath. */
export const sentencesOf = (text: string): string[] => text.split(/(?<=[.!?؟])\s+/);

export interface Speech {
  /** Name of the recording. */
  readonly name: string;
  readonly text: string;
  readonly language: Language;
  /** Called as each sentence starts, with whether it is heard or only timed. */
  onSentence(index: number, voiced: boolean): void;
  onEnd(): void;
}

export class Narrator {
  private readonly audio = new Audio();
  /** Only ever loads, so the next line starts without a wait. */
  private readonly ahead = new Audio();
  private readonly missing = new Set<string>();
  private speech: Speech | null = null;
  private next: Speech | null = null;
  /** Counts lines, so a late answer from an old one is ignored. */
  private turn = 0;
  private sounding = false;
  private paused = false;
  /** Seconds into a line that is being timed instead of played. */
  private clock = 0;
  private length = 0;
  private starts: readonly number[] = [];
  private sentence = -1;
  private last = 0;
  private timer = 0;

  constructor() {
    this.audio.preload = this.ahead.preload = "auto";
    this.audio.addEventListener("ended", () => {
      if (this.sounding) this.finish();
    });
    this.timer = window.setInterval(this.tick, 90);
  }

  /** Call from a press, where a browser lets sound begin. */
  unlock(): void {
    this.audio.src = SILENCE;
    void this.audio.play().catch(() => {});
  }

  set muted(muted: boolean) {
    this.audio.muted = muted;
  }

  /** Whether he is in the middle of saying something. */
  get talking(): boolean {
    return this.speech !== null && !this.paused;
  }

  /** Says a line. `queued` lets the one before it finish first. */
  say(speech: Speech, queued = false): void {
    if (queued && this.speech) {
      this.next = speech;
      return;
    }
    void this.start(speech);
  }

  private async start(speech: Speech): Promise<void> {
    const turn = ++this.turn;
    this.next = null;
    this.speech = speech;
    this.sounding = false;
    this.clock = 0;
    this.sentence = -1;
    this.length = readingTime(speech.text, speech.language);
    this.starts = spread(speech.text, this.length);
    this.audio.pause();
    this.last = performance.now();
    const key = `${speech.language}/${speech.name}`;
    if (this.missing.has(key)) return;
    try {
      const source = await voiceFile(speech.language, speech.name);
      if (turn !== this.turn) return;
      this.audio.src = source;
      // Two seconds to come, or the line goes on without it.
      const late = new Promise<never>((_, reject) => window.setTimeout(() => reject(new Error("late")), 2000));
      this.hold = true;
      await Promise.race([this.audio.play(), late]);
      if (turn !== this.turn) return;
      this.sounding = true;
      this.length = this.audio.duration || this.length;
      const known = speech.language === "en" ? cues[speech.name] : undefined;
      this.starts = known ?? spread(speech.text, this.length);
      if (this.paused) this.audio.pause();
    } catch {
      if (turn !== this.turn) return;
      this.audio.pause();
      if (this.audio.error) this.missing.add(key);
    } finally {
      if (turn === this.turn) {
        this.hold = false;
        this.last = performance.now();
      }
    }
  }

  /** Set while a recording is on its way, so its time does not run yet. */
  private hold = false;

  private tick = (): void => {
    const now = performance.now();
    const passed = (now - this.last) / 1000;
    this.last = now;
    if (!this.speech || this.paused || this.hold) return;
    if (!this.sounding) this.clock += Math.min(passed, 0.5);
    const at = this.sounding ? this.audio.currentTime : this.clock;
    let index = 0;
    while (index + 1 < this.starts.length && at >= this.starts[index + 1]) index++;
    if (index !== this.sentence) {
      this.sentence = index;
      this.speech.onSentence(index, this.sounding);
    }
    if (!this.sounding && this.clock >= this.length) this.finish();
  };

  private finish(): void {
    const done = this.speech;
    const next = this.next;
    this.speech = null;
    this.sounding = false;
    done?.onEnd();
    if (next && !this.speech) void this.start(next);
  }

  pause(): void {
    this.paused = true;
    this.audio.pause();
  }

  resume(): void {
    this.paused = false;
    this.last = performance.now();
    if (this.sounding) void this.audio.play().catch(() => {});
  }

  /** Fetches a recording ahead of its turn. */
  async prepare(language: Language, name: string): Promise<void> {
    if (this.missing.has(`${language}/${name}`)) return;
    try {
      this.ahead.src = await voiceFile(language, name);
    } catch {
      // Its own turn will tell.
    }
  }

  /** Stops in the middle, without calling anyone back. */
  hush(): void {
    this.turn++;
    this.speech = this.next = null;
    this.sounding = this.hold = false;
    this.audio.pause();
  }

  dispose(): void {
    this.hush();
    window.clearInterval(this.timer);
    this.audio.removeAttribute("src");
    this.ahead.removeAttribute("src");
  }
}

/** When each sentence starts, if they are all said at one pace. */
function spread(text: string, length: number): number[] {
  const parts = sentencesOf(text);
  const total = parts.reduce((sum, part) => sum + part.length + 6, 0);
  let before = 0;
  return parts.map((part) => {
    const start = (before / total) * length;
    before += part.length + 6;
    return start;
  });
}
