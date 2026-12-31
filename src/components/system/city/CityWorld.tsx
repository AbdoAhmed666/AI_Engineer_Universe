/**
 * Mounts the {@link CityStage} on a canvas and turns drags into looking
 * around. Loaded only when someone enters the city.
 */

"use client";

import { useEffect, useRef } from "react";
import type { Language, Speaker } from "./script";
import { CityStage } from "./stage";

export interface CityWorldProps {
  /** Index of the current stop. */
  readonly stop: number;
  /** Goes up each time the visitor asks to skip the walk. */
  readonly hurry: number;
  readonly still: boolean;
  readonly language: Language;
  /** Holds the walk where it is. */
  readonly paused: boolean;
  /** Who is saying something, and which turn of a conversation it is. */
  readonly talking: { readonly who: Speaker; readonly turn: number } | null;
  /** What the caption covers, in pixels, so the picture can keep clear of it. */
  readonly cover: { readonly width: number; readonly height: number };
  onMoving(moving: boolean): void;
  onReady(): void;
  onLost(): void;
}

export default function CityWorld({
  stop,
  hurry,
  still,
  language,
  paused,
  talking,
  cover,
  onMoving,
  onReady,
  onLost,
}: CityWorldProps): React.ReactElement {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<CityStage | null>(null);
  // Read when a stage is made, so one made again opens where the last one was.
  const latest = useRef({ stop, cover, language });
  useEffect(() => {
    latest.current = { stop, cover, language };
  }, [stop, cover, language]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const asked = new URLSearchParams(window.location.search).get("city");
    const stage = new CityStage({
      canvas,
      font: getComputedStyle(document.body).fontFamily,
      still,
      start: latest.current.stop,
      language: latest.current.language,
      quality: asked === "high" || asked === "low" ? asked : undefined,
      onMoving,
      onReady,
      onLost,
    });
    stageRef.current = stage;
    stage.setCover(latest.current.cover.width, latest.current.cover.height);

    const watcher = new ResizeObserver(stage.resize);
    if (canvas.parentElement) watcher.observe(canvas.parentElement);

    let held: { id: number; x: number; y: number } | null = null;
    const down = (event: PointerEvent) => {
      held = { id: event.pointerId, x: event.clientX, y: event.clientY };
      canvas.setPointerCapture(event.pointerId);
    };
    const move = (event: PointerEvent) => {
      if (!held || held.id !== event.pointerId) return;
      stage.turn(
        (event.clientX - held.x) * 0.0042,
        (event.clientY - held.y) * -0.0032
      );
      held = { id: event.pointerId, x: event.clientX, y: event.clientY };
    };
    const up = () => {
      held = null;
    };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);

    return () => {
      watcher.disconnect();
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      stage.dispose();
      stageRef.current = null;
    };
  }, [still, onMoving, onReady, onLost]);

  useEffect(() => {
    stageRef.current?.goTo(stop);
  }, [stop]);

  useEffect(() => {
    stageRef.current?.setCover(cover.width, cover.height);
  }, [cover]);

  useEffect(() => {
    stageRef.current?.speak(language);
  }, [language]);

  useEffect(() => {
    stageRef.current?.setPaused(paused);
  }, [paused]);

  useEffect(() => {
    stageRef.current?.setTalking(talking?.who ?? null, talking?.turn ?? 0);
  }, [talking]);

  useEffect(() => {
    if (hurry > 0) stageRef.current?.arrive();
  }, [hurry]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 size-full cursor-grab touch-none active:cursor-grabbing"
    />
  );
}
