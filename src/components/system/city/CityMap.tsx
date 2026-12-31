/**
 * The street on one page: every building, and what each floor holds.
 *
 * Opens over the 3D street as a map, and is the whole tour for a visitor
 * whose device cannot draw it.
 */

import { cn } from "@/lib/utils";
import { cityBuildings, firstStopOn, floorButton, tour } from "./cityPlan";
import { turnsOf, type Language } from "./script";
import { words } from "./words";

export interface CityMapProps {
  readonly language: Language;
  /** Goes to a stop. Left out where there is no 3D street to go to. */
  onVisit?(stop: number): void;
  /** Includes everything the guide says, for reading instead of walking. */
  readonly full?: boolean;
}

export function CityMap({ language, onVisit, full = false }: CityMapProps): React.ReactElement {
  const t = (text: Readonly<Record<Language, string>>) => text[language];
  return (
    <div className="mx-auto grid max-w-5xl gap-4 sm:grid-cols-2">
      {cityBuildings.map((building) => (
        <article
          key={building.id}
          className={cn(
            "flex flex-col rounded-xl border p-5",
            building.open ? "border-accent bg-accent/10" : "border-line-strong bg-background/60",
            full && building.open && "sm:col-span-2"
          )}
        >
          <h3 className="text-h3 text-foreground">{t(building.name)}</h3>
          <p className="text-small text-muted-foreground">
            {t(building.place)}
            {building.open ? "" : `. ${t(words.later)}`}
          </p>
          {building.note && <p className="mt-2 text-small font-medium text-accent">{t(building.note)}</p>}
          <p className="mt-2 text-small text-foreground/85">{t(building.about)}</p>
          {/* What he says before the first floor. */}
          {full &&
            tour
              .filter((stop) => stop.building === building.id && typeof stop.place === "string")
              .map((stop) => (
                <p key={stop.id} className="mt-3 max-w-[65ch] text-small text-muted-foreground">
                  {t(stop.say)}
                </p>
              ))}
          {/* On the map, top floor first, the way a building stands. To read,
              from the ground up, the way he tells it. */}
          <ol className={cn("mt-4 flex", full ? "flex-col" : "flex-col-reverse")}>
            {building.floors.map((floor, level) => (
              <li key={floor.id} className="border-t border-line-strong py-2.5">
                <div className="flex items-baseline gap-3">
                  <span className="w-5 shrink-0 font-mono text-small text-muted-foreground">
                    {floorButton(level)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-small text-foreground">{t(floor.label)}</p>
                    <p className="text-small text-muted-foreground">
                      {floor.holds.map(t).join(language === "ar" ? "، " : ", ")}
                    </p>
                  </div>
                  {building.open && onVisit && (
                    <button
                      type="button"
                      onClick={() => onVisit(firstStopOn(building.id, level))}
                      className="min-h-10 shrink-0 rounded-md border border-line-strong px-3 text-small text-foreground transition-colors hover:border-accent hover:text-accent"
                    >
                      {t(words.visit)}
                      <span className="sr-only"> {t(floor.label)}</span>
                    </button>
                  )}
                </div>
                {full &&
                  tour
                    .filter((stop) => stop.building === building.id && stop.place === level)
                    .map((stop) => (
                      <div key={stop.id} className="mt-3 ps-8">
                        <p className="text-small text-foreground">{t(stop.title)}</p>
                        {turnsOf(stop.id, stop).map((turn) => (
                          <p key={turn.name} className="mt-1 max-w-[65ch] text-small text-muted-foreground">
                            {stop.turns && <span className="font-medium text-foreground">{t(words[turn.who])}: </span>}
                            {t(turn.say)}
                          </p>
                        ))}
                      </div>
                    ))}
              </li>
            ))}
          </ol>
        </article>
      ))}
    </div>
  );
}
