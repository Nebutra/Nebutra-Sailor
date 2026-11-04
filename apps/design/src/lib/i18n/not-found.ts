import { type Locale, localizePath } from "./locale";
import { shellMessages } from "./messages";

/** The 404's copy in `locale`, with its way back to that language's home page. */
export function notFoundStatus(locale: Locale) {
  const { notFound } = shellMessages(locale);
  return {
    code: notFound.code,
    title: notFound.title,
    description: notFound.description,
    primaryAction: { label: notFound.home, href: localizePath("/", locale) },
  };
}
