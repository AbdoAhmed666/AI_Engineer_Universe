# AI Engineer Universe

The portfolio of [Abdelrhman Ahmed](https://github.com/AbdoAhmed666), a
Forward Deployed AI Engineer in Alexandria, Egypt.

**[abdoahmed666.github.io/my-portfolio](https://abdoahmed666.github.io/my-portfolio/)**

![The project harbor: a lighthouse for the largest client system, one building per project](public/harbour.webp)

---

## The one idea

Most portfolios *describe* systems. This one is built out of them.

> **What is lit is documented.**

The 3D page is Alexandria's harbor after dark, with one building per project.
A building has one floor per layer its project documents, and a floor has one
lit window bay per part of that layer. Every part in
[`src/lib/architecture.ts`](src/lib/architecture.ts) carries the exact line in
[`src/lib/projects.ts`](src/lib/projects.ts) it came from, and pressing a floor
shows those lines. Client systems stand there as landmarks: the largest is the
lighthouse.

The water, the sky and the far shore are scenery. They are unlit and
unlabelled, so they never look like a claim.

## What derives from what

```
projects.ts                 the claims, each one a line you can check
   │
   ├── Projects.tsx         the cards, client work first
   ├── pipeline.ts          nine stages, each naming the projects behind it
   │      ├── SystemSchematic       inline SVG, no JavaScript needed
   │      └── SignalPathScene       the same nine stages in 3D
   │
   └── architecture.ts      layers, parts, and the pipeline stages each implements
          └── harbour.ts    floors, bays and sites
                 └── HarbourScene   the 3D page
```

## Editing the content

| To change | Edit |
|---|---|
| A project, its numbers, links or screens | `src/lib/projects.ts`, and its layers in `src/lib/architecture.ts` |
| A picture or clip | put the file in `public/work/`, add it to that project's `media` |
| The CV | replace `public/Abdelrhman_Ahmed_AI_Engineer_CV.pdf`, keeping its name |
| Jobs | `src/sections/Experience.tsx` |
| Certificates | `src/sections/About.tsx` |

On the site itself, clients are described and never named.

## Ask it something

The `/ask` section is the same rule applied to text: a question is matched
against what the site already claims, and what comes back is those claims,
each linked to where it is made. There is no language model, which is the
design rather than a compromise — a model would write a nicer paragraph and
would also be the only thing on this page able to say something the data
does not support.

The corpus is generated from `projects.ts`, `pipeline.ts` and
`architecture.ts` — the same three files the diagram and the harbor are drawn
from. Nothing is written for it to say. Seventy-odd short documents, so retrieval
is BM25: lexical, deterministic, and small enough to run in the visitor's
browser. No endpoint, no key, no cost, nothing to rate limit, and it works
on a static host. The retriever is loaded on first use, so a visitor who
never asks anything pays nothing for it.

That is a measurement rather than a preference. `npm run eval:retrieval`
scores it against questions a visitor plausibly types, and the command
fails on a miss:

```
English   hit@1 28/29   hit@3 29/29
Arabic    hit@1 23/24   hit@3 24/24
```

Each result highlights the terms it was matched on, which is also where the
Arabic handling becomes visible: the question said "دوكر" and the match
happened on "docker".

Arabic is handled at the query, not in the index. The corpus stays English —
translating it would mean two sets of claims that can drift — so Arabic words
are folded to one spelling and mapped onto corpus vocabulary by an alias
table. A word missing from that table is a gap in the table, not an absence
in the corpus, and the box says which one it hit.

## Engineering constraints

These were treated as design constraints, not afterthoughts.

| | |
|---|---|
| **Initial JavaScript** | ~251 KB gzipped. Neither of the two heavy things is in it: `three` (230 KB gz) is fetched only when a device can actually use the 3D, and the corpus, the retriever and the Arabic table (6.4 KB gz) only when someone actually asks something. |
| **The 3D is never required** | The project cards carry everything the harbor shows. Its button appears only where WebGL2 exists, there are cores to spare and the connection is not in data-saver mode. If the graphics context is lost, the page says so and points back to the cards. |
| **Two qualities** | A phone gets the same harbor without bloom and at a lower resolution. A computer that cannot hold the frame rate is moved down while it runs. `?harbour=high` or `?harbour=low` in the address pins one for testing. |
| **Accessibility** | Every building and floor can be reached from the keyboard, and everything said in light is also said in words. The harbor is a real modal dialog: focus is trapped, the page behind is `inert`, and focus returns on close. |
| **Reduced motion** | The camera cuts instead of travelling, the beam and the water stand still, and frames are drawn only when something changes. |
| **Render budget** | No textures, no lights and no shadow maps. Rooms behind the glass, the sky, the water and the reflections are worked out in the shaders, so there is nothing to download but code. |

## Built with

Next.js 16 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS 4 ·
Three.js via react-three-fiber · Framer Motion

## Running it

```bash
npm install
npm run dev          # http://localhost:3000
```

The 3D harbor needs WebGL2 and works on phones. The small 3D rail over the
diagram also needs a viewport of 1024px or wider and system animations enabled;
below that you get the schematic.

```bash
npm run eval:retrieval    # scores retrieval; no key, no network, no server
```

The ask box needs no configuration at all — it is part of the static build.

## Deployment

Published to GitHub Pages by a workflow in
[`my-portfolio`](https://github.com/AbdoAhmed666/my-portfolio), which builds
this repository with `BASE_PATH=/my-portfolio`. The source is not duplicated
there.

---

📧 abdoibrahim122000@gmail.com · 💼 [LinkedIn](https://www.linkedin.com/in/abdelrhman-ahmed-92a432260)
