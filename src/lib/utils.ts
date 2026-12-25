/**
 * Utility functions used across the application.
 */

import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * The type scale in `globals.css` adds sizes tailwind-merge has never heard
 * of, and it reads an unknown `text-*` as a colour. Without this,
 * `text-accent-foreground text-small` lost its colour to the size after it,
 * which is how the primary button came to be pale text on a pale ground.
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        { text: ["display", "h2", "h3", "lead", "body", "small", "label"] },
      ],
    },
  },
});

/**
 * Merges class names using clsx and tailwind-merge.
 * Handles conditional classes and resolves Tailwind CSS conflicts.
 *
 * @example
 * cn("px-2 py-1", "px-4", condition && "bg-accent")
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Address of a file in `public/`, including the sub-path the site is served
 * under. `basePath` does not reach a plain `src` or `href`, so a file asked
 * for without this would 404 at `/my-portfolio/`. Full URLs pass through.
 */
export function publicFile(path: string): string {
  if (!path.startsWith("/")) return path;
  return `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${path}`;
}
