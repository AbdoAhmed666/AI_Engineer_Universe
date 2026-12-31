/**
 * "Enter the city": a guided walk through the work.
 *
 * A second way in, beside the harbor. A guide meets the visitor in the
 * street, walks to a building and takes them up through it, floor by floor.
 * This component owns the dialog, the caption and the buttons; the street
 * itself is drawn by `CityWorld`, which is fetched only when opened.
 *
 * He leads: when he has said his piece he walks on by himself. The visitor
 * can hold him, hurry him, send him back or go anywhere on the map, and he
 * speaks English or Egyptian Arabic.
 *
 * Without WebGL, on a small device, with data saving on, or for a visitor who
 * asked for less motion, the same button opens the same tour as a page to
 * read. The last of these can still ask for the street, as still pictures.
 */

"use client";

import dynamic from "next/dynamic";
import {
  ArrowLeft,
  ArrowRight,
  Languages,
  Map as MapIcon,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { createPortal } from "react-dom";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { cn, publicFile } from "@/lib/utils";
import { CityMap } from "./CityMap";
import { firstStopOn, floorButton, getBuilding, tour } from "./cityPlan";
import { Narrator, sentencesOf } from "./narrator";
import { OPEN_CITY } from "./openCity";
import { recordingName, turnsOf, type Language, type Speaker, type Text } from "./script";
import { words } from "./words";

const CityWorld = dynamic(() => import("./CityWorld"), { ssr: false });

let canDraw: boolean | null = null;

/** Whether this device can be expected to draw the street. */
function checkDevice(): boolean {
  if (canDraw !== null) return canDraw;
  const device = navigator as Navigator & {
    connection?: { saveData?: boolean };
    deviceMemory?: number;
  };
  canDraw =
    (device.hardwareConcurrency ?? 8) >= 4 &&
    (device.deviceMemory ?? 8) >= 3 &&
    !device.connection?.saveData;
  if (canDraw) {
    try {
      const probe = document.createElement("canvas").getContext("webgl2");
      canDraw = probe !== null;
      probe?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      canDraw = false;
    }
  }
  return canDraw;
}

const never = () => () => {};

const motionQuery = "(prefers-reduced-motion: reduce)";
const watchMotion = (changed: () => void) => {
  const query = window.matchMedia(motionQuery);
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
};

/** Seconds he waits after his last word before he walks on. */
const BREATH = 0.9;

/** The language chosen last time, or Arabic for a browser that asks for it. */
const LANGUAGE_KEY = "city-language";
function firstLanguage(): Language {
  try {
    const kept = window.localStorage.getItem(LANGUAGE_KEY);
    if (kept === "en" || kept === "ar") return kept;
  } catch {
    // Storage can be closed to a page; the browser's own language will do.
  }
  return navigator.language.startsWith("ar") ? "ar" : "en";
}

const button =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-3 text-small whitespace-nowrap sm:px-4 transition-colors disabled:opacity-40";

export function CityTour({ className }: { className?: string }): React.ReactElement {
  const capable = useSyncExternalStore(never, checkDevice, () => false);
  const still = useSyncExternalStore(
    watchMotion,
    () => window.matchMedia(motionQuery).matches,
    () => false
  );
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [lost, setLost] = useState(false);
  const [map, setMap] = useState(false);
  const [stop, setStop] = useState(0);
  const [hurry, setHurry] = useState(0);
  const [moving, setMoving] = useState(false);
  const [paused, setPaused] = useState(false);
  /** Who is speaking, and which turn of a conversation it is. */
  const [talking, setTalking] = useState<{ who: Speaker; turn: number } | null>(null);
  /** Whether he has said all he has to say here. */
  const [said, setSaid] = useState(false);
  /** What the caption shows: which of his two lines, and how far along. */
  const [heard, setHeard] = useState({ stop: -1, way: false, turn: 0, sentence: 0, voiced: false });
  const [muted, setMuted] = useState(false);
  const [language, setLanguage] = useState<Language>("en");
  const narratorRef = useRef<Narrator | null>(null);
  const [stills, setStills] = useState(false);
  const [cover, setCover] = useState({ width: 0, height: 0 });
  const [caption, setCaption] = useState<HTMLElement | null>(null);
  const onwardRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  /** What was pressed to come in, which gets the focus back. */
  const openerRef = useRef<HTMLElement | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  const drawn = capable && !lost && (!still || stills);
  const current = tour[stop];
  const last = stop === tour.length - 1;
  const building = getBuilding(current.building);
  const t = (text: Text) => text[language];
  const rtl = language === "ar";
  const finished = last && said;
  const turns = turnsOf(current.id, current);
  const turn = turns[heard.stop === stop && !heard.way ? Math.min(heard.turn, turns.length - 1) : 0];
  const line = t(heard.way && current.way ? current.way : turn.say);
  const sentences = sentencesOf(line);
  // Links come at a building's last stop, and at the desk where he speaks of them.
  const linked =
    !moving && building.links.length > 0 && (current.id === "office-desk" || last || tour[stop + 1].building !== current.building);
  const quiet = heard.stop !== stop || (moving && !heard.way);

  const close = useCallback(() => {
    setOpen(false);
    setReady(false);
    setMap(false);
    setStop(0);
    setMoving(false);
    setPaused(false);
    setStills(false);
    narratorRef.current?.dispose();
    narratorRef.current = null;
  }, []);

  const enter = useCallback(() => {
    openerRef.current = document.activeElement as HTMLElement | null;
    setLanguage(firstLanguage());
    // Made in the press itself: a browser lets sound start only from one.
    if (!narratorRef.current) narratorRef.current = new Narrator();
    narratorRef.current.unlock();
    setOpen(true);
  }, []);
  useEffect(() => () => narratorRef.current?.dispose(), []);
  useEffect(() => {
    window.addEventListener(OPEN_CITY, enter);
    return () => window.removeEventListener(OPEN_CITY, enter);
  }, [enter]);

  const go = useCallback((index: number) => {
    setMap(false);
    setPaused(false);
    setStop(Math.min(Math.max(index, 0), tour.length - 1));
  }, []);

  const hold = useCallback(() => setPaused((held) => !held), []);

  const speak = useCallback((to: Language) => {
    setLanguage(to);
    try {
      window.localStorage.setItem(LANGUAGE_KEY, to);
    } catch {
      // Not kept, then.
    }
  }, []);

  /** While he is walking, the button gets there; then it moves on. */
  const onward = useCallback(() => {
    setPaused(false);
    if (moving) setHurry((count) => count + 1);
    else go(stop + 1);
  }, [moving, stop, go]);
  const back = useCallback(() => go(stop - 1), [stop, go]);

  // He speaks where he stands, and a word on the way. What he started on the
  // way he finishes, even if he has arrived.
  const speaking = open && drawn && ready && !map;
  useEffect(() => {
    const narrator = narratorRef.current;
    if (!speaking || !narrator) return;
    const { id, way } = tour[stop];
    if (moving && !way) return;
    const parts = moving && way ? [{ name: recordingName(id, true), who: "keeper" as const, say: way }] : turnsOf(id, tour[stop]);
    // A moment's grace, longer where a slow device may be about to set off, so
    // a walk that is about to start is not talked over.
    const tell = (index: number, queued: boolean) => {
      const { name, who, say } = parts[index];
      narrator.say(
        {
          name,
          text: say[language],
          language,
          onSentence: (sentence, voiced) => {
            setTalking((now) => (now?.who === who && now.turn === index ? now : { who, turn: index }));
            setHeard({ stop, way: moving, turn: index, sentence, voiced });
          },
          onEnd: () => {
            if (index + 1 < parts.length) return tell(index + 1, false);
            setTalking(null);
            if (!moving) setSaid(true);
          },
        },
        queued
      );
      const next = tour[stop + 1];
      if (index + 1 < parts.length) void narrator.prepare(language, parts[index + 1].name);
      else if (next) void narrator.prepare(language, next.way ? recordingName(next.id, true) : turnsOf(next.id, next)[0].name);
    };
    const begin = window.setTimeout(() => tell(0, !moving), moving ? 80 : 260);
    return () => window.clearTimeout(begin);
  }, [speaking, stop, moving, language]);
  useEffect(() => {
    const narrator = narratorRef.current;
    return () => {
      narrator?.hush();
      setTalking(null);
      setSaid(false);
      setHeard({ stop: -1, way: false, turn: 0, sentence: 0, voiced: false });
    };
  }, [speaking, stop, language]);

  // Then he walks on.
  useEffect(() => {
    if (!said || paused || stop === tour.length - 1) return;
    const on = window.setTimeout(() => setStop(stop + 1), BREATH * 1000);
    return () => window.clearTimeout(on);
  }, [said, paused, stop]);

  useEffect(() => {
    if (paused) narratorRef.current?.pause();
    else narratorRef.current?.resume();
  }, [paused]);

  useEffect(() => {
    if (narratorRef.current) narratorRef.current.muted = muted;
  }, [muted, open]);

  // He does not talk to an empty room.
  useEffect(() => {
    if (!open) return;
    const onHide = () => {
      if (document.hidden) setPaused(true);
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [open]);

  // Escape leaves, Tab stays inside, and the page behind holds still.
  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    const trigger = triggerRef.current;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const silenced = Array.from(document.body.children).filter(
      (child) => child !== dialog && !child.hasAttribute("inert")
    );
    for (const child of silenced) child.setAttribute("inert", "");
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      for (const child of silenced) child.removeAttribute("inert");
      // The harbor's own button is gone by now; the one on the page is not.
      const opener = openerRef.current;
      (opener?.isConnected && opener !== document.body ? opener : trigger)?.focus({ preventScroll: true });
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        if (map && drawn) setMap(false);
        else close();
      } else if (event.key === (rtl ? "ArrowLeft" : "ArrowRight") && drawn && !map) {
        onward();
      } else if (event.key === (rtl ? "ArrowRight" : "ArrowLeft") && drawn && !map) {
        back();
      } else if (event.key === " " && drawn && !map && !(event.target as HTMLElement).closest?.("button, a")) {
        event.preventDefault();
        hold();
      } else if (event.key === "Tab" && dialog) {
        const stops = Array.from(
          dialog.querySelectorAll<HTMLElement>("button:not([disabled]), a[href]")
        );
        const first = stops[0];
        const end = stops[stops.length - 1];
        const active = document.activeElement;
        if (event.shiftKey && (active === first || !dialog.contains(active))) {
          event.preventDefault();
          end?.focus();
        } else if (!event.shiftKey && active === end) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, map, drawn, rtl, close, onward, back, hold]);

  // When he starts to speak, Enter follows him. Focus waits on the way out
  // while the street loads, or is lost with the map button that was pressed.
  useEffect(() => {
    const active = document.activeElement;
    if (caption && (active === document.body || active === closeRef.current)) {
      onwardRef.current?.focus({ preventScroll: true });
    }
  }, [caption]);

  // The street keeps its picture clear of the caption, whatever its size.
  useEffect(() => {
    if (!caption) return;
    const watcher = new ResizeObserver(() => {
      const box = caption.getBoundingClientRect();
      setCover({
        width: Math.round(window.innerWidth - box.left),
        height: Math.round(window.innerHeight - box.top),
      });
    });
    watcher.observe(caption);
    watcher.observe(document.documentElement);
    return () => watcher.disconnect();
  }, [caption]);

  const onReady = useCallback(() => setReady(true), []);
  const onLost = useCallback(() => setLost(true), []);

  return (
    <>
      <button
        ref={triggerRef}
        id="city"
        type="button"
        onClick={enter}
        className={cn(
          "group flex w-full scroll-mt-24 items-center gap-4 overflow-hidden rounded-xl border border-line-strong pr-5 text-left transition-colors hover:border-accent sm:gap-5 sm:pr-6",
          className
        )}
      >
        {/* A still of the street, so the button shows what it opens. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={publicFile("/city/street.webp")} alt="" width={740} height={390} className="h-28 w-28 shrink-0 object-cover object-[18%_50%] sm:w-52" />
        <span className="flex-1 py-3">
          <span className="block text-h3 text-foreground">Enter the city</span>
          <span className="mt-1 block text-small text-muted-foreground">
            A guide walks you down the street and through each building
          </span>
        </span>
        <ArrowRight
          size={20}
          aria-hidden="true"
          className="shrink-0 text-foreground transition-transform group-hover:translate-x-1"
        />
      </button>

      {open &&
        createPortal(
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            lang={rtl ? "ar-EG" : "en"}
            dir={rtl ? "rtl" : "ltr"}
            className="fixed inset-0 z-[1200] overflow-hidden bg-background"
          >
            {drawn && (
              <CityWorld
                stop={stop}
                hurry={hurry}
                still={still}
                language={language}
                paused={paused}
                talking={paused ? null : talking}
                cover={cover}
                onMoving={setMoving}
                onReady={onReady}
                onLost={onLost}
              />
            )}
            {drawn && (
              <div
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute inset-0 bg-background transition-opacity duration-1000",
                  ready && "opacity-0"
                )}
              />
            )}

            {(!drawn || map) && (
              <div className="absolute inset-0 overflow-y-auto bg-background/95 px-5 pt-24 pb-10 sm:px-8">
                {lost && (
                  <p role="status" className="mx-auto mb-6 max-w-5xl text-small text-muted-foreground">
                    {t(words.lost)}
                  </p>
                )}
                {still && capable && !lost && !drawn && (
                  <p className="mx-auto mb-6 flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-3 text-small text-muted-foreground">
                    {t(words.calm)}
                    <button
                      type="button"
                      onClick={() => {
                        setStills(true);
                        closeRef.current?.focus();
                      }}
                      className={cn(button, "border border-line-strong text-foreground hover:border-accent hover:text-accent")}
                    >
                      {t(words.stills)}
                    </button>
                  </p>
                )}
                <CityMap language={language} onVisit={drawn ? go : undefined} full={!drawn} />
              </div>
            )}

            <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-4 bg-gradient-to-b from-background/80 to-transparent p-4 pb-10 sm:p-6 sm:pb-12">
              <h2 id={titleId} className={cn("pt-2.5 text-body leading-snug text-foreground sm:pt-2 sm:text-h3", drawn && "sr-only sm:not-sr-only sm:pt-2")}>
                {t(map || !drawn ? words.mapTitle : words.title)}
              </h2>
              <div className="pointer-events-auto ms-auto flex gap-2">
                {drawn && (
                  <button
                    type="button"
                    aria-pressed={map}
                    onClick={() => setMap((shown) => !shown)}
                    className={cn(button, "border border-line-strong bg-background/70 text-foreground hover:border-accent hover:text-accent")}
                  >
                    <MapIcon size={16} aria-hidden="true" className="shrink-0" />
                    {t(map ? words.back : words.map)}
                  </button>
                )}
                <button
                  type="button"
                  lang={rtl ? "en" : "ar"}
                  onClick={() => speak(rtl ? "en" : "ar")}
                  className={cn(button, "border border-line-strong bg-background/70 text-foreground hover:border-accent hover:text-accent")}
                >
                  <Languages size={16} aria-hidden="true" className="hidden shrink-0 sm:block" />
                  {rtl ? "English" : "مصري"}
                </button>
                {drawn && !map && (
                  <button
                    type="button"
                    aria-label={t(muted ? words.unmute : words.mute)}
                    onClick={() => setMuted((quiet) => !quiet)}
                    className={cn(button, "w-11 border border-line-strong bg-background/70 px-0 text-foreground hover:border-accent hover:text-accent sm:px-0")}
                  >
                    {muted ? <VolumeX size={18} aria-hidden="true" /> : <Volume2 size={18} aria-hidden="true" />}
                  </button>
                )}
                <button
                  ref={closeRef}
                  type="button"
                  onClick={close}
                  className={cn(button, "border border-line-strong bg-background/70 text-foreground hover:border-accent hover:text-accent")}
                >
                  {t(drawn ? words.skip : words.close)}
                  <X size={16} aria-hidden="true" className="shrink-0" />
                </button>
              </div>
            </div>

            {drawn && !map && ready && (
              <section
                ref={setCaption}
                aria-label={t(words.guide)}
                className="absolute inset-x-3 bottom-3 max-h-[calc(100%-5.5rem)] overflow-y-auto rounded-xl border border-line-strong bg-background/90 p-4 sm:right-6 sm:bottom-6 sm:left-auto sm:w-[25rem] sm:p-5 [@media(max-height:32rem)]:sm:right-3 [@media(max-height:32rem)]:sm:bottom-3 [@media(max-height:32rem)]:sm:w-[22rem] [@media(max-height:32rem)]:sm:p-4"
              >
                <h3 className="text-body font-medium text-foreground">{t(current.title)}</h3>
                {current.turns && (
                  // Two people talk here: each has his name, in the color of his coat.
                  <p
                    aria-hidden="true"
                    className={cn("mt-1.5 text-small font-medium", turn.who === "sayed" ? "text-[#4fc3b3]" : "text-[#f0b95a]", quiet && !paused && "invisible")}
                  >
                    {t(words[turn.who])}
                  </p>
                )}
                {/* Read out once, whole; seen a sentence at a time, or whole while he waits. */}
                <p aria-live={muted || (rtl && !heard.voiced) ? "polite" : "off"} className="sr-only">
                  {current.turns && !heard.way ? `${t(words[turn.who])}: ${line}` : line}
                </p>
                <p
                  aria-hidden="true"
                  className="mt-1.5 min-h-[4.6rem] text-body leading-relaxed [@media(max-height:32rem)]:text-small [@media(max-height:32rem)]:leading-normal text-foreground/90 sm:min-h-[6.2rem] [@media(max-height:32rem)]:min-h-[4.6rem]"
                >
                  {quiet && !paused ? "" : paused || finished ? line : sentences[Math.min(heard.sentence, sentences.length - 1)]}
                </p>
                {building.note && !moving && <p className="mt-3 text-small font-medium text-accent">{t(building.note)}</p>}
                {linked && (
                  <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-small">
                    {building.links.map((link) => (
                      <a key={link.href} href={link.href} target="_blank" rel="noreferrer" className="text-accent underline underline-offset-4">
                        {t(link.label)}
                      </a>
                    ))}
                  </p>
                )}
                <div className="mt-4 flex items-center gap-2">
                  <button type="button" onClick={back} disabled={stop === 0} aria-label={t(words.previous)} className={cn(button, "w-11 border border-line-strong px-0 text-foreground hover:border-accent sm:px-0")}>
                    <ArrowLeft size={18} aria-hidden="true" className="rtl:rotate-180" />
                  </button>
                  <button
                    ref={onwardRef}
                    type="button"
                    onClick={finished ? () => setMap(true) : hold}
                    className={cn(button, "flex-1 bg-accent font-medium text-background hover:bg-accent/85")}
                  >
                    {finished ? (
                      <MapIcon size={18} aria-hidden="true" className="shrink-0" />
                    ) : paused ? (
                      <Play size={18} aria-hidden="true" className="shrink-0 rtl:rotate-180" />
                    ) : (
                      <Pause size={18} aria-hidden="true" className="shrink-0" />
                    )}
                    {t(finished ? words.whole : paused ? words.resume : words.pause)}
                  </button>
                  <button
                    type="button"
                    onClick={finished ? () => go(0) : onward}
                    disabled={last && !finished && !moving}
                    aria-label={t(finished ? words.again : moving ? words.hurry : words.next)}
                    title={t(finished ? words.again : moving ? words.hurry : words.next)}
                    className={cn(button, "w-11 border border-line-strong px-0 text-foreground hover:border-accent sm:px-0")}
                  >
                    {finished ? <RotateCcw size={18} aria-hidden="true" /> : <ArrowRight size={18} aria-hidden="true" className="rtl:rotate-180" />}
                  </button>
                </div>
                <div role="group" aria-label={t(words.floors)} className="mt-3 flex gap-1.5 [@media(max-height:32rem)]:hidden [@media(max-height:43rem)_and_(max-width:39.99rem)]:hidden">
                  {building.floors.map((floor, level) => (
                    <button
                      key={floor.id}
                      type="button"
                      aria-label={`${level === 0 ? t(words.ground) : `${t(words.floor)} ${level}`}: ${t(floor.label)}`}
                      aria-current={current.place === level ? "true" : undefined}
                      onClick={() => go(firstStopOn(building.id, level))}
                      className={cn(
                        button,
                        "flex-1 border px-1",
                        current.place === level
                          ? "border-accent text-accent"
                          : "border-line-strong text-muted-foreground hover:border-accent hover:text-foreground"
                      )}
                    >
                      {floorButton(level)}
                    </button>
                  ))}
                </div>
              </section>
            )}

            {drawn && !ready && (
              <p role="status" className="absolute inset-x-0 top-1/2 px-8 text-center text-body text-muted-foreground">
                {t(words.opening)}
              </p>
            )}
          </div>,
          document.body
        )}
    </>
  );
}
