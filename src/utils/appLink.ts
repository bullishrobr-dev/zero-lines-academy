/**
 * A link to a screen of this app, for sending to somebody.
 *
 * Built from the address the app is open at. The build uses relative paths, so
 * import.meta.env.BASE_URL is './' and gluing that to the origin makes a link
 * that goes nowhere.
 */
export function appLink(route: string): string {
  return `${window.location.origin}${window.location.pathname}#${route}`;
}
