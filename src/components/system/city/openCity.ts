/**
 * Opens the city from anywhere on the page.
 *
 * There is one tour, and it belongs to `CityTour`. The menu, the button that
 * stays at the foot of the screen and the harbor only knock on its door.
 *
 * Call it from the press itself: a browser lets the guide's voice start only
 * inside one, and an event is heard before the press is over.
 */

export const OPEN_CITY = "city:open";

export function openCity(): void {
  window.dispatchEvent(new Event(OPEN_CITY));
}
