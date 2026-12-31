/**
 * World overlay.
 *
 * The full-screen shell the project harbour lives in. It owns everything
 * about being a temporary destination — opening, closing, Escape, locking
 * the page behind it, returning focus — and nothing about what is drawn
 * inside.
 *
 * The harbour is an enhancement, never the only way to see the work: the
 * cards in the Projects section carry the same content, and the trigger is
 * simply not rendered on a device that cannot run the scene. Nothing in the
 * page depends on this having opened.
 *
 * `three` is reached only through `next/dynamic` with `ssr: false`, so the
 * renderer is fetched when someone actually opens the world and never before.
 *
 * The overlay is portalled to `document.body` rather than rendered in place.
 * The trigger sits inside the Hero's entrance animation, and a transformed
 * ancestor becomes the containing block for `position: fixed` — without the
 * portal the "full screen" dialog is the size of the button row.
 *
 * @example
 * <WorldOverlay />
 */

"use client";

import dynamic from "next/dynamic";
import { ArrowRight, ArrowUpRight, X } from "lucide-react";
import { createPortal } from "react-dom";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { ProjectId } from "@/lib/projects";
import { cn, publicFile } from "@/lib/utils";
import { openCity } from "./city/openCity";

const HarbourScene = dynamic(() => import("./scene/HarbourScene"), {
  ssr: false,
});

/**
 * Capability is a property of the device, not of React state: it is read
 * once and never changes for the life of the page. `useSyncExternalStore`
 * expresses exactly that — a server snapshot of `false` so the markup
 * matches, and a cached client snapshot afterwards — without an effect that
 * sets state during the first commit.
 */
let capabilityCache: boolean | null = null;

/** Never emits: the answer cannot change. */
const subscribeToNothing = () => () => {};

/** Server render: the world is never offered in the HTML. */
const notOffered = () => false;

/**
 * Props for the {@link WorldOverlay} component.
 */
export interface WorldOverlayProps {
  /** Label for the trigger. */
  label?: string;
  className?: string;
}

/** Minimum logical cores before the scene is considered affordable. */
const MIN_CORES = 4;

/** Whether this device should be offered the world. */
function isCapable(): boolean {
  if (typeof window === "undefined") return false;

  const cores = navigator.hardwareConcurrency;
  if (typeof cores === "number" && cores < MIN_CORES) return false;

  const connection = (
    navigator as Navigator & { connection?: { saveData?: boolean } }
  ).connection;
  if (connection?.saveData) return false;

  try {
    if (!document.createElement("canvas").getContext("webgl2")) return false;
  } catch {
    return false;
  }

  return true;
}

/**
 * A button that opens the project harbour full screen.
 *
 * @param props - Trigger label and optional class name.
 * @returns The trigger, and the overlay while it is open.
 */
export function WorldOverlay({
  label = "See my work in 3D",
  className,
}: WorldOverlayProps): React.ReactElement | null {
  const offered = useSyncExternalStore(
    subscribeToNothing,
    () => {
      if (capabilityCache === null) capabilityCache = isCapable();
      return capabilityCache;
    },
    notOffered
  );
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [lost, setLost] = useState(false);
  const [visiting, setVisiting] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  const close = useCallback(() => {
    setOpen(false);
    setReady(false);
    setLost(false);
    setVisiting(false);
  }, []);

  /**
   * Where to go once the dialog is gone, if not back to the trigger. Until
   * the page underneath is live again it can neither scroll nor take focus,
   * so leaving only notes the destination and the cleanup below goes there.
   */
  const destination = useRef<ProjectId | null>(null);

  /** Leaves for a project's full entry on the page underneath. */
  const leaveTo = useCallback(
    (id: ProjectId) => {
      destination.current = id;
      close();
    },
    [close]
  );

  /** Leaves the harbor for the street behind it. */
  const walk = useCallback(() => {
    openCity();
    close();
  }, [close]);

  /**
   * While the world is open: Escape closes it, the page behind cannot
   * scroll away underneath, and neither the keyboard nor a screen reader
   * can wander out into it.
   *
   * The world holds real controls now — a button per building — so a
   * dialog that merely looked modal is no longer good enough. Everything
   * else at body level is marked `inert`, which takes it out of the
   * tab order and out of the accessibility tree in one move, and Tab is
   * wrapped at both ends so focus cycles inside the dialog rather than
   * escaping into browser chrome.
   */
  useEffect(() => {
    if (!open) return;

    const dialog = dialogRef.current;
    const trigger = triggerRef.current;

    /** Everything focusable inside the dialog, in tab order. */
    const focusable = () =>
      Array.from(
        dialog?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        ) ?? []
      );

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== "Tab" || !dialog) return;

      const stops = focusable();
      if (stops.length === 0) return;

      const first = stops[0];
      const last = stops[stops.length - 1];
      const active = document.activeElement;

      if (event.shiftKey && (active === first || !dialog.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // The portal is a child of body, so the page behind is the rest of
    // body's children. Anything already inert is left alone, and only what
    // this opened is put back.
    const silenced: HTMLElement[] = [];
    for (const child of Array.from(document.body.children)) {
      if (!(child instanceof HTMLElement)) continue;
      if (child === dialog || child.contains(dialog)) continue;
      if (child.hasAttribute("inert")) continue;
      child.setAttribute("inert", "");
      silenced.push(child);
    }

    closeRef.current?.focus();

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previous;
      for (const element of silenced) element.removeAttribute("inert");

      const target = destination.current
        ? document.getElementById(destination.current)
        : null;
      destination.current = null;
      if (target) {
        window.history.replaceState(null, "", `#${target.id}`);
        target.scrollIntoView({ behavior: "instant", block: "start" });
        target.focus({ preventScroll: true });
      } else {
        trigger?.focus({ preventScroll: true });
      }
    };
  }, [open, close]);

  if (!offered) return null;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "group relative block w-full overflow-hidden rounded-xl border border-line-strong text-left",
          "transition-colors duration-200 hover:border-accent",
          className
        )}
      >
        {/* A still of the scene itself, so the button shows what it opens. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={publicFile("/harbour.webp")}
          alt=""
          width={1280}
          height={560}
          className="aspect-[4/3] w-full object-cover transition-transform duration-700 group-hover:scale-[1.03] sm:aspect-[16/7]"
        />
        <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-6 bg-gradient-to-t from-background via-background/70 to-transparent px-5 pt-16 pb-4 sm:px-6 sm:pb-5">
          <span>
            <span className="block text-h3 text-foreground">{label}</span>
            <span className="mt-1 block text-small text-foreground/75">
              Alexandria’s harbor after dark, one building per project
            </span>
          </span>
          <ArrowUpRight
            size={22}
            aria-hidden="true"
            className="mb-1 shrink-0 text-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </span>
      </button>

      {open &&
        createPortal(
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="fixed inset-0 z-[1200] bg-background"
          >
            {!lost && (
              <HarbourScene
                onReady={() => setReady(true)}
                onLost={() => setLost(true)}
                onLeaveTo={leaveTo}
                onVisiting={setVisiting}
              />
            )}

            <div
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute inset-0 bg-background transition-opacity duration-1000",
                ready || lost ? "opacity-0" : "opacity-100"
              )}
            />

            <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-6 p-5 sm:p-8">
              {/* Steps aside while a building is being visited. */}
              <div
                className={cn(
                  "transition-opacity duration-300 [text-shadow:0_1px_14px_var(--background)]",
                  visiting && "opacity-0"
                )}
              >
                <h2 id={titleId} className="text-h3 text-foreground">
                  Project harbor
                </h2>
                <p className="mt-1 max-w-[44ch] text-small text-foreground/80 max-sm:hidden">
                  Each floor is a layer of the system, each lit window bay a
                  part of it. Gold lights are client work. Drag to look around, press a
                  building to visit it.
                </p>
                <p className="mt-1 text-small text-foreground/70 sm:hidden">
                  Tap a building to visit it
                </p>
              </div>

              <button
                ref={closeRef}
                type="button"
                onClick={close}
                className="pointer-events-auto inline-flex h-10 shrink-0 items-center gap-2 rounded-md border border-line-strong bg-background/60 px-4 text-small text-foreground backdrop-blur-sm transition-colors hover:border-accent hover:text-accent"
              >
                Close
                <X size={15} aria-hidden="true" />
              </button>
            </div>

            {/*
              The city is behind this harbor, and the guide says so. He stands
              at the side on a wide screen and above the bar on a phone, and
              steps out while a building is being visited.
            */}
            {ready && !lost && (
              <button
                type="button"
                onClick={walk}
                inert={visiting}
                className={cn(
                  "group absolute right-4 bottom-[4.75rem] left-4 flex items-center overflow-hidden rounded-xl border border-accent bg-background text-left transition duration-300 hover:bg-[color-mix(in_oklab,var(--accent)_18%,var(--background))]",
                  "sm:top-1/2 sm:right-8 sm:bottom-auto sm:left-auto sm:w-44 sm:-translate-y-1/2 sm:flex-col sm:items-stretch",
                  "[@media(min-width:40rem)_and_(max-height:36rem)]:w-60 [@media(min-width:40rem)_and_(max-height:36rem)]:flex-row [@media(min-width:40rem)_and_(max-height:36rem)]:items-center",
                  visiting && "pointer-events-none opacity-0"
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={publicFile("/city/keeper.webp")}
                  alt=""
                  width={420}
                  height={560}
                  className="size-20 shrink-0 object-cover object-[50%_12%] sm:h-52 sm:w-full [@media(min-width:40rem)_and_(max-height:36rem)]:size-20"
                />
                <span className="flex flex-1 items-center justify-between gap-2 px-4 py-3">
                  <span>
                    <span className="block text-body font-medium text-foreground">Enter the city</span>
                    <span className="mt-0.5 block text-small text-foreground/75">He’ll show you around</span>
                  </span>
                  <ArrowRight size={18} aria-hidden="true" className="shrink-0 text-accent transition-transform group-hover:translate-x-0.5" />
                </span>
              </button>
            )}

            <p
              role="status"
              className={cn(
                "pointer-events-none absolute inset-x-0 top-1/2 px-8 text-center text-body text-muted-foreground",
                ready && !lost && "sr-only"
              )}
            >
              {lost
                ? "The 3D view stopped on this device. Everything in it is also on the page: close this and scroll down."
                : ready
                  ? "The harbor is open"
                  : "Opening the harbor"}
            </p>
          </div>,
          document.body
        )}
    </>
  );
}

export default WorldOverlay;
