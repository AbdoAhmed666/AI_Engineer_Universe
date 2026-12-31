/**
 * The way into the city that stays at the foot of the screen.
 *
 * The guide's face and three words, in the middle on a phone and in the
 * corner on a wider screen, clear of the text. It steps aside where the page ends in
 * ways to get in touch, and while somebody is typing.
 */

"use client";

import { ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { zIndex } from "@/lib/constants";
import { cn, publicFile } from "@/lib/utils";
import { openCity } from "./openCity";

export function CityButton(): React.ReactElement {
  const [ending, setEnding] = useState(false);
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    const seen = new Set<Element>();
    const watcher = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) seen.add(target);
        else seen.delete(target);
      }
      setEnding(seen.size > 0);
    });
    document.querySelectorAll("#contact, footer").forEach((end) => watcher.observe(end));
    const onFocus = () => setTyping(document.activeElement?.matches("input, textarea") ?? false);
    document.addEventListener("focusin", onFocus);
    document.addEventListener("focusout", onFocus);
    return () => {
      watcher.disconnect();
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("focusout", onFocus);
    };
  }, []);

  const away = ending || typing;
  return (
    <button
      type="button"
      onClick={openCity}
      inert={away}
      style={{ zIndex: zIndex.dropdown }}
      className={cn(
        "group fixed bottom-4 left-1/2 inline-flex min-h-14 -translate-x-1/2 items-center gap-3 rounded-full border border-accent bg-background py-1 pr-5 pl-1 whitespace-nowrap shadow-[0_6px_30px_rgba(0,0,0,0.6)] transition duration-300 hover:bg-[color-mix(in_oklab,var(--accent)_18%,var(--background))] sm:right-6 sm:bottom-6 sm:left-auto sm:translate-x-0",
        away && "translate-y-24 opacity-0"
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={publicFile("/city/keeper-face.webp")} alt="" width={48} height={48} className="size-12 rounded-full object-cover" />
      <span className="text-body font-medium text-foreground">Enter the city</span>
      <ArrowRight size={18} aria-hidden="true" className="text-accent transition-transform group-hover:translate-x-0.5" />
    </button>
  );
}
