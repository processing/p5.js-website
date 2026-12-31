import type { JumpToState } from "@/src/globals/state";
import { nonDefaultSupportedLocales } from "./const";

/**
 * Adds the locale prefix to a root-relative link, e.g. "/reference/" becomes
 * "/es/reference/" when the locale is "es".
 *
 * The middleware uses this for links in the HTML the server sends. Components
 * that build links in the browser (like the Jump To menu and the reference
 * filter) must use it too, because the middleware never sees those links.
 *
 * Only root-relative links get a prefix. Everything else is returned as is:
 * "#anchors", "./" and "../" relative links (the browser resolves those from
 * the already localized page URL), protocol-relative "//host" links, and links
 * with a scheme such as "https:", "mailto:" or "tel:". Links that already
 * start with a locale are also left alone.
 *
 * @param href The link to localize
 * @param locale The current locale, e.g. "es". English ("en") and unknown
 *   locales leave the link unchanged.
 * @returns The link with the locale prefix, if it needs one
 */
export const localizeHref = (href: string, locale: string): string => {
  if (!nonDefaultSupportedLocales.includes(locale)) return href;
  if (!href.startsWith("/") || href.startsWith("//")) return href;

  const startsWithLocale = nonDefaultSupportedLocales.some((supportedLocale) =>
    href.startsWith(`/${supportedLocale}/`),
  );
  if (startsWithLocale) return href;

  return `/${locale}${href}`;
};

/**
 * Adds the locale prefix to every link in a Jump To menu.
 *
 * @param jumpToState The Jump To menu, or null/undefined for pages without one
 * @param locale The current locale, e.g. "es"
 * @returns A copy of the menu with localized links, or the same null/undefined
 */
export const localizeJumpToState = <T extends JumpToState | null | undefined>(
  jumpToState: T,
  locale: string,
): T => {
  if (!jumpToState?.links) return jumpToState;

  return {
    ...jumpToState,
    links: jumpToState.links.map((link) => ({
      ...link,
      url: localizeHref(link.url, locale),
    })),
  };
};
