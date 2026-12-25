/**
 * Pictures and clips of a project running.
 *
 * One row at one height, so a phone screen and a desktop window can sit side
 * by side without either being cropped. On a narrow screen the row scrolls
 * sideways. Clips never start by themselves: they show a still and wait.
 */

import type { ProjectMedia } from "@/lib/projects";
import { publicFile } from "@/lib/utils";

export interface WorkMediaProps {
  items: readonly ProjectMedia[];
  /** Name of the project, for the accessible label of the row. */
  name: string;
}

export function WorkMedia({ items, name }: WorkMediaProps): React.ReactElement | null {
  if (items.length === 0) return null;

  // Phone screens need height to be read; desktop windows need width.
  const height = items.some((item) => item.height > item.width * 1.2)
    ? "h-[22rem] sm:h-[26rem]"
    : "h-[11rem] sm:h-[18rem]";

  return (
    <ul
      aria-label={`${name}, screens and clips`}
      className="-mx-6 mt-10 flex snap-x gap-5 overflow-x-auto px-6 pb-2 sm:-mx-10 sm:px-10"
    >
      {items.map((item) => (
        <li key={item.src} className="shrink-0 snap-center">
          <figure>
            {item.kind === "video" ? (
              <video
                controls
                playsInline
                preload="none"
                poster={publicFile(item.poster)}
                width={item.width}
                height={item.height}
                aria-label={item.alt}
                className={`${height} w-auto rounded-lg border border-line bg-background`}
              >
                <source src={publicFile(item.src)} type="video/mp4" />
              </video>
            ) : (
              <a
                href={publicFile(item.src)}
                target="_blank"
                rel="noopener noreferrer"
                className="block"
                aria-label={`${item.alt}. Opens full size`}
              >
                {/* Already sized and compressed; there is no server to resize it. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={publicFile(item.src)}
                  alt=""
                  width={item.width}
                  height={item.height}
                  loading="lazy"
                  decoding="async"
                  className={`${height} w-auto max-w-none rounded-lg border border-line transition-colors hover:border-accent`}
                />
              </a>
            )}
            <figcaption className="mt-3 max-w-[36ch] text-small text-muted-foreground">
              {item.caption}
            </figcaption>
          </figure>
        </li>
      ))}
    </ul>
  );
}
