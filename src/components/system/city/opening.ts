/**
 * When Am Sayed's Storehouse opens: January 10, 2027, in Egypt.
 *
 * Until then its building can be walked through, with a sign that names the
 * day and no way into the site itself. From that day the sign and the lines
 * about it are gone and the link is there, with nothing to publish again.
 */
const OPENING = Date.parse("2027-01-10T00:00:00+02:00");

export const storehouseOpen = Date.now() >= OPENING;
