import { readFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * The share card: the harbor from the 3D page, with the name and role.
 *
 * What a link to this site looks like in a message, a post or a preview.
 * One picture and one description, used by both `opengraph-image` and
 * `twitter-image`, so the two cannot drift.
 */
export const shareImageAlt =
  "Abdelrhman Ahmed, Forward Deployed AI Engineer. A harbor at night: a lit lighthouse sends its beam across the water, with four buildings glowing around it.";

/** Read at build time only: both routes are exported as static files. */
export async function shareImage(): Promise<Response> {
  const png = await readFile(join(process.cwd(), "src/assets/share-image.png"));
  return new Response(new Uint8Array(png), {
    headers: { "Content-Type": "image/png" },
  });
}
