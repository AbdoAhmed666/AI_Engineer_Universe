/**
 * Hero section.
 *
 * The opening statement: identity in the narrow left column; the headline,
 * the lead, the actions, three numbers and the way into the 3D harbour in
 * the wide right one. The work itself starts directly underneath.
 *
 * Still a server component. Its entrance is CSS — each block carries a
 * `motion-lift` class and its place in the schedule, so the heading, lead
 * and actions are readable and clickable from the first paint and move by
 * transform only.
 *
 * @example
 * import { Hero } from "@/sections";
 *
 * export default function Page() {
 *   return <Hero />;
 * }
 */

import Image from "next/image";
import { SectionContainer } from "@/components/common";
import { CityTour, WorldOverlay } from "@/components/system";
import { Button } from "@/components/ui";
import { siteConfig } from "@/lib/constants";
import { publicFile } from "@/lib/utils";
import { heroDelay, motionVars } from "@/lib/animations";

/**
 * Props for the {@link Hero} section.
 */
export interface HeroProps {
  /** Optional id for the section anchor. Defaults to `"home"`. */
  id?: string;
}

/** The three facts a visitor should leave with. Each one is on the CV. */
const proof = [
  { value: "2", label: "paying clients" },
  { value: "1,500+", label: "automated tests behind them" },
  { value: "350+", label: "people trained in applied AI" },
] as const;

/**
 * Social link descriptor derived from `siteConfig.social`.
 */
interface SocialLink {
  /** Visible label for the link. */
  label: string;
  /** Absolute URL or `mailto:` address the link points to. */
  href: string;
  /** Whether the link leaves the site. */
  external: boolean;
}

/**
 * Builds the list of social links from `siteConfig.social`, omitting any
 * entries that are not configured.
 */
function getSocialLinks(): SocialLink[] {
  const { social } = siteConfig;
  const links: SocialLink[] = [];
  if (social.github) {
    links.push({ label: "GitHub", href: social.github, external: true });
  }
  if (social.linkedin) {
    links.push({ label: "LinkedIn", href: social.linkedin, external: true });
  }
  if (social.email) {
    links.push({
      label: "Email",
      href: `mailto:${social.email}`,
      external: false,
    });
  }
  return links;
}

/**
 * Schedules one block of the Hero entrance.
 *
 * @param block - Zero-based index of the block, top to bottom.
 */
function entrance(block: number): React.CSSProperties {
  return motionVars(heroDelay(block)) as React.CSSProperties;
}

/**
 * Opening section of the portfolio.
 *
 * @param props - Hero section configuration.
 * @returns The rendered hero section.
 */
export function Hero({ id = "home" }: HeroProps): React.ReactElement {
  const socialLinks = getSocialLinks();

  return (
    <SectionContainer id={id} aria-label="Introduction" divider={false}>
      <div className="grid gap-x-12 gap-y-8 md:grid-cols-[3fr_7fr]">
        {/* ── Identity column ── */}
        <div className="motion-lift flex items-start gap-5 md:block md:pt-3" style={entrance(0)}>
          {/*
            The portrait leads the identity column so it is clear whose site
            this is before anything else is read. The file is already cropped
            to this 4:5 frame, so it needs no scaling here. On a phone it
            stands beside the name, which keeps the actions on the first screen.
          */}
          <div className="relative aspect-[4/5] w-24 shrink-0 overflow-hidden rounded-lg border border-line md:mb-5 md:w-32">
            <Image
              /*
                Prefixed by hand: `basePath` does not reach the `src` of an
                unoptimized image, and this build is served from a sub-path
                as well as from a domain root.
              */
              src={publicFile("/me.jpg")}
              alt={siteConfig.author.name}
              fill
              sizes="128px"
              priority
              className="object-cover"
            />
          </div>
          <div>
            <p className="font-mono text-small text-foreground">
              {siteConfig.author.name}
            </p>
            <p className="eyebrow mt-1">Alexandria, Egypt</p>
            <p className="mt-3 max-w-[34ch] text-small text-muted-foreground md:mt-5">
              Open to forward deployed and AI engineering roles, and to
              freelance client work.
            </p>
          </div>
        </div>

        {/* ── Statement column ── */}
        <div>
          <h1
            className="motion-lift text-display text-balance text-foreground"
            style={entrance(1)}
          >
            Forward Deployed AI&nbsp;Engineer
          </h1>

          <p
            className="motion-lift mt-7 max-w-[58ch] text-lead text-muted-foreground"
            style={entrance(2)}
          >
            I build LLM, RAG and machine learning systems inside companies,
            on their own data, and roll them out with the people who will use
            them. My clients are in Saudi Arabia and Egypt.
          </p>

          <div className="motion-lift mt-10 flex flex-wrap gap-3" style={entrance(3)}>
            <Button href="#projects" size="lg">
              See client work
            </Button>
            <Button href="#contact" variant="outline" size="lg">
              Get in touch
            </Button>
            {siteConfig.cv && (
              <Button
                href={publicFile(siteConfig.cv)}
                variant="outline"
                size="lg"
                download
              >
                Download CV
              </Button>
            )}
          </div>

          <dl
            className="motion-lift mt-12 grid max-w-[40rem] grid-cols-3 gap-6 border-t border-line pt-6"
            style={entrance(4)}
          >
            {proof.map((item) => (
              <div key={item.label} className="flex flex-col-reverse justify-end">
                <dt className="mt-2 text-small text-muted-foreground">
                  {item.label}
                </dt>
                <dd className="text-h2 text-foreground tabular-nums">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>

          {/*
            The way into the 3D harbour. Rendered only where the scene can
            actually run, so it never promises something the device cannot
            deliver — and the project cards carry the same work regardless.
          */}
          <div className="motion-lift mt-8 max-w-[40rem]" style={entrance(5)}>
            <WorldOverlay />
            <CityTour className="mt-4" />
          </div>

          {socialLinks.length > 0 && (
            <ul
              className="motion-lift mt-10 flex flex-wrap items-center gap-x-6 gap-y-2"
              style={entrance(6)}
            >
              {socialLinks.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    {...(link.external
                      ? { target: "_blank", rel: "noopener noreferrer" }
                      : {})}
                    className="font-mono text-small text-muted-foreground transition-colors hover:text-accent"
                  >
                    {link.label}
                    {link.external && <span aria-hidden="true"> ↗</span>}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </SectionContainer>
  );
}

export default Hero;
