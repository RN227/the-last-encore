export const SITE_URL = "https://thelastencore.com";
export const SITE_NAME = "The Last Encore";
export const SITE_TAGLINE = "Before the amps go quiet.";
export const SITE_TITLE = `${SITE_NAME} · ${SITE_TAGLINE}`;
export const SITE_DESCRIPTION =
  "Live 2027 tour dates & reunion whispers for classic-rock legends across the EU, UK, and US.";

export function absoluteUrl(pathname: string): string {
  if (pathname === "/") return SITE_URL;
  return `${SITE_URL}${pathname.startsWith("/") ? pathname : `/${pathname}`}`;
}

export function bandUrl(slug: string): string {
  return absoluteUrl(`/band/${slug}`);
}
