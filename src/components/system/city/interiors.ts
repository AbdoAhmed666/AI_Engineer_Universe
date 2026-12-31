/** The inside of every building, and where the guide stands in it. */

import type { BuildingId } from "./cityPlan";
import { createInterview, interviewMarks } from "./interview";
import { createLibrary, libraryMarks } from "./library";
import { createAcademy, academyMarks } from "./academy";
import { createHouse, houseMarks } from "./house";
import { createOffice, officeMarks } from "./office";
import { createStorehouse, storehouseMarks } from "./storehouse";
import { createTower, towerMarks } from "./tower";
import type { Interior, Marks, Tools } from "./rooms";
import { createShop, shopMarks } from "./shop";

export interface InteriorPlan {
  create(tools: Tools, name: string): Interior;
  readonly marks: Marks;
}

export const interiors: Record<BuildingId, InteriorPlan> = {
  "shop-assistant": { create: createShop, marks: shopMarks },
  "ai-interview-agent": { create: createInterview, marks: interviewMarks },
  academy: { create: createAcademy, marks: academyMarks },
  "gesture-smart-home": { create: createHouse, marks: houseMarks },
  storehouse: { create: createStorehouse, marks: storehouseMarks },
  office: { create: createOffice, marks: officeMarks },
  "ai-sales-assistant": { create: createTower, marks: towerMarks },
  "ai-internal-knowledge-assistant": { create: createLibrary, marks: libraryMarks },
};
