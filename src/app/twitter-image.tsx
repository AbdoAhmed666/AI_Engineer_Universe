/**
 * Share card, for X, which reads `twitter:image` and nothing else.
 *
 * A route rather than a `.png` beside this file: the deploy workflow copies
 * the extensionless file this exports, and would fail without it.
 */

import { shareImage, shareImageAlt } from "@/lib/shareImage";

export const alt = shareImageAlt;

/* A static export refuses a Route Handler that has not declared itself static. */
export const dynamic = "force-static";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return shareImage();
}
