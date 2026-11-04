/**
 * The IconBox's index: categories, search words and ranked search with facet counts.
 *
 * Kept free of React so it can be tested, and kept honest about where its data
 * comes from. The Geist source ships no categories, aliases or keywords, so all
 * three are derived here from the icon's own name: a rule per category, and two
 * tables of the words people type. The tests assert every icon lands in a
 * category, the catch-all stays a minority, and every table entry still names
 * an icon, so a regenerated set that outgrows these rules fails loudly.
 */

import type { DrawingKind } from "./icon-svg";

export type CategoryId =
  | "arrows"
  | "files"
  | "media"
  | "data"
  | "status"
  | "people"
  | "platform"
  | "layout"
  | "brands"
  | "interface";

export const CATEGORIES: readonly { id: CategoryId; label: string }[] = [
  { id: "arrows", label: "Arrows & navigation" },
  { id: "files", label: "Code, files & AI" },
  { id: "media", label: "Media & imagery" },
  { id: "data", label: "Data, time & money" },
  { id: "status", label: "Status & feedback" },
  { id: "people", label: "People & messages" },
  { id: "platform", label: "Infrastructure & security" },
  { id: "layout", label: "Layout & text" },
  { id: "brands", label: "Brands & logos" },
  { id: "interface", label: "Interface" },
];

export const DRAWINGS: readonly { id: DrawingKind; label: string; description: string }[] = [
  {
    id: "fill",
    label: "Filled",
    description: "Drawn as filled outlines. Size and colour apply; there is no stroke to change.",
  },
  {
    id: "stroke",
    label: "Stroked",
    description: "Drawn with strokes. Width, cap and join apply, except on brand marks.",
  },
  {
    id: "color",
    label: "Multicolour",
    description: "Carries its own colours. Only the parts drawn in currentColor take the colour.",
  },
];

/** `ArrowUpRight` → `arrow-up-right`; digits stay with their word (`forward10-seconds`). */
export function kebab(name: string): string {
  return name.replace(/([a-z0-9])([A-Z])/gu, "$1-$2").toLowerCase();
}

/** First match wins, so the order is part of the rule. Anything unmatched is "interface". */
const RULES: readonly [CategoryId, RegExp][] = [
  ["brands", /^(?:logo|browser)-|^(?:codepen|linkedin|postgres)$/u],
  [
    "media",
    /^(?:speaker|microphone|play|pause|stop(?!watch)|skip|rewind|forward|music|musical|video|webcam|camera|picture|shareplay|closed-captions|image|crop|droplet|blend|blob|prism|rainbow|spiral|preview)/u,
  ],
  [
    "files",
    /^(?:acronym|file|folder|code|git|branch|terminal|variable|api$|archive|notes|notebook|clipboard|scroll|bug|agent|agents|robot|brain|sparkles)/u,
  ],
  [
    "data",
    /^(?:chart|bar-chart|line-chart|analytics|gauge|data|percentage|calculator|delta|coins|dollar|credit-card|invoice|cart|store|stopwatch|clock|calendar|kv|cache|traces|logs|monitoring)/u,
  ],
  [
    "status",
    /^(?:check|cross|warning|information|question|status|bell|notification|face|thumb|heart|star|verified|loader|flag|lifebuoy|double-check)/u,
  ],
  [
    "people",
    /^(?:user|users|message|email|envelope|inbox|phone|headset|share|paper-airplane|paperclip|sign-in|logout)/u,
  ],
  [
    "platform",
    /^(?:lock|key|secure|fingerprint|shield|firewall|globe|cloud|servers|cpu|device|display|network|router|route|edge|serverless|middleware|microfrontends|fluid|sandbox|spaces|zero-config|workflow|hook|webhook|function|lambda|botid|canary|isr|vercel-agent|repositories|connection|power|tablet)/u,
  ],
  [
    "arrows",
    /^(?:arrow|chevron|corner|external|sort|compass|location|gps|crosshair|target|fullscreen|cursor)/u,
  ],
  ["layout", /^(?:text|alignment|layout|grid|sidebar|window|header|footer|tab|toolbar|list|menu)/u],
];

export function categoryOf(name: string): CategoryId {
  const slug = kebab(name);
  for (const [id, rule] of RULES) if (rule.test(slug)) return id;
  return "interface";
}

// ── what people type ────────────────────────────────────────────────────────

/**
 * Aliases: what other sets and other people call the same glyph. A typed word
 * maps to name fragments; an icon whose kebab name contains a fragment is found.
 */
export const ALIASES: Readonly<Record<string, readonly string[]>> = {
  account: ["user"],
  add: ["plus"],
  attach: ["paperclip"],
  bin: ["trash"],
  bolt: ["lightning"],
  bot: ["robot"],
  building: ["buildings"],
  call: ["phone"],
  cancel: ["cross"],
  chip: ["cpu"],
  cli: ["terminal"],
  close: ["cross"],
  cog: ["settings-gear"],
  console: ["terminal"],
  db: ["database"],
  delete: ["trash"],
  directory: ["folder"],
  dismiss: ["cross"],
  duplicate: ["copy"],
  edit: ["pencil", "pen"],
  ellipsis: ["more-horizontal", "more-vertical"],
  exit: ["logout"],
  find: ["magnifying-glass"],
  flash: ["lightning"],
  funnel: ["filter"],
  gear: ["settings-gear"],
  hamburger: ["menu"],
  hashtag: ["hash"],
  house: ["home"],
  info: ["information"],
  kebab: ["more-vertical"],
  login: ["sign-in"],
  mail: ["envelope", "email"],
  meatballs: ["more-horizontal"],
  mic: ["microphone"],
  monitor: ["display", "device-desktop"],
  padlock: ["lock"],
  percent: ["percentage"],
  person: ["user"],
  plugin: ["puzzle"],
  pointer: ["cursor"],
  profile: ["user"],
  reload: ["refresh"],
  repo: ["repositories"],
  search: ["magnifying-glass"],
  send: ["paper-airplane"],
  server: ["servers"],
  shell: ["terminal"],
  signout: ["logout"],
  spinner: ["loader"],
  sync: ["refresh"],
  team: ["users"],
  tick: ["check"],
  timer: ["stopwatch"],
  undo: ["rotate-counter-clockwise"],
  redo: ["rotate-clockwise"],
  x: ["cross"],
  zoom: ["magnifying-glass-plus", "magnifying-glass-minus"],
};

/** Keywords: related ideas rather than other names. They rank below aliases. */
export const KEYWORDS: Readonly<Record<string, readonly string[]>> = {
  ai: ["sparkles", "robot", "brain", "agent"],
  alert: ["warning", "bell"],
  audio: ["speaker", "music", "microphone"],
  back: ["arrow-left", "chevron-left", "skip-back"],
  basket: ["cart"],
  card: ["credit-card"],
  chat: ["message"],
  collapse: ["fullscreen-close", "chevron-up"],
  colour: ["droplet", "blend-mode", "prism"],
  color: ["droplet", "blend-mode", "prism"],
  comment: ["message"],
  company: ["buildings", "briefcase"],
  dark: ["moon"],
  dashboard: ["layout", "gauge"],
  date: ["calendar"],
  debug: ["bug"],
  docs: ["book-open", "file-text"],
  document: ["file", "notes"],
  done: ["check"],
  error: ["warning", "cross-circle"],
  expand: ["fullscreen", "chevron-down"],
  experiment: ["beaker-flask"],
  export: ["download", "share"],
  favourite: ["star", "heart"],
  favorite: ["star", "heart"],
  graph: ["chart"],
  help: ["question", "lifebuoy"],
  hidden: ["eye-off"],
  hide: ["eye-off"],
  history: ["clock-rewind"],
  integration: ["puzzle", "webhook"],
  internet: ["globe"],
  keyboard: ["command", "option", "shift"],
  label: ["tag"],
  language: ["globe"],
  light: ["sun"],
  like: ["heart", "thumb-up"],
  loading: ["loader", "refresh"],
  magic: ["sparkles"],
  map: ["location", "pin", "compass"],
  maximize: ["fullscreen"],
  minimize: ["fullscreen-close"],
  money: ["dollar", "coins"],
  move: ["arrow-move"],
  mute: ["speaker-off", "microphone-off"],
  next: ["arrow-right", "chevron-right", "skip-forward"],
  notification: ["bell"],
  open: ["external"],
  password: ["key", "lock", "user-passkey"],
  paste: ["clipboard"],
  payment: ["credit-card", "invoice"],
  performance: ["gauge", "stopwatch-fast"],
  photo: ["image", "camera"],
  previous: ["arrow-left", "chevron-left", "skip-back"],
  protect: ["shield"],
  rating: ["star"],
  reminder: ["bell"],
  report: ["flag"],
  save: ["floppy-disk", "bookmark"],
  schedule: ["calendar"],
  security: ["shield", "lock", "fingerprint"],
  shop: ["store", "cart"],
  shortcut: ["command"],
  show: ["eye"],
  sound: ["speaker"],
  stats: ["chart", "analytics"],
  success: ["check"],
  support: ["lifebuoy", "headset"],
  test: ["beaker-flask"],
  theme: ["sun", "moon"],
  time: ["clock"],
  tool: ["wrench"],
  trend: ["chart-trending"],
  url: ["link"],
  view: ["eye", "preview"],
  visible: ["eye"],
  volume: ["speaker-volume"],
  world: ["globe"],
};

function wordsMatching(table: Readonly<Record<string, readonly string[]>>, slug: string): string[] {
  return Object.entries(table)
    .filter(([, fragments]) => fragments.some((fragment) => slug.includes(fragment)))
    .map(([word]) => word)
    .sort();
}

/** The words that find an icon without being part of its name, for the detail panel. */
export function wordsFor(name: string): { aliases: string[]; keywords: string[] } {
  const slug = kebab(name);
  return { aliases: wordsMatching(ALIASES, slug), keywords: wordsMatching(KEYWORDS, slug) };
}

// ── search ──────────────────────────────────────────────────────────────────

export interface CatalogEntry {
  name: string;
  slug: string;
  /** The slug with hyphens removed, for queries typed without them. */
  compact: string;
  tokens: readonly string[];
  category: CategoryId;
  drawing: DrawingKind;
  /** Package order, the tiebreak that keeps results stable. */
  index: number;
}

export function buildCatalog(
  icons: readonly { name: string; drawing: DrawingKind }[],
): CatalogEntry[] {
  return icons.map(({ name, drawing }, index) => {
    const slug = kebab(name);
    return {
      name,
      slug,
      compact: slug.replaceAll("-", ""),
      tokens: slug.split("-"),
      category: categoryOf(name),
      drawing,
      index,
    };
  });
}

/** Optimal string alignment distance: Levenshtein plus adjacent transpositions, capped. */
function distance(a: string, b: string, cap: number): number {
  if (Math.abs(a.length - b.length) > cap) return cap + 1;
  const rows: number[][] = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const row = rows[i] as number[];
      const up = rows[i - 1] as number[];
      let best = Math.min(
        (up[j] as number) + 1,
        (row[j - 1] as number) + 1,
        (up[j - 1] as number) + cost,
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        best = Math.min(best, ((rows[i - 2] as number[])[j - 2] as number) + 1);
      }
      row[j] = best;
    }
  }
  return (rows[a.length] as number[])[b.length] as number;
}

/** In-order characters of `needle` in `haystack`, scored 0–1 by how tightly they sit; -1 if absent or loose. */
function subsequence(haystack: string, needle: string): number {
  let at = -1;
  let first = -1;
  for (const char of needle) {
    at = haystack.indexOf(char, at + 1);
    if (at === -1) return -1;
    if (first === -1) first = at;
  }
  const spread = at - first + 1;
  // "arwup" spans 7 of "arrowup"; a needle smeared across a long name is noise.
  if (spread > needle.length + 3) return -1;
  return needle.length / spread;
}

/** Fragments a word reaches through a table, by how it reached them. */
interface TableReach {
  exact: readonly string[];
  prefix: readonly string[];
  typo: readonly string[];
}

function reach(table: Readonly<Record<string, readonly string[]>>, word: string): TableReach {
  const keys = Object.keys(table);
  const pick = (match: (key: string) => boolean) =>
    keys.filter(match).flatMap((key) => table[key] ?? []);
  return {
    exact: table[word] ?? [],
    prefix: word.length >= 3 ? pick((key) => key !== word && key.startsWith(word)) : [],
    typo: word.length >= 4 ? pick((key) => key !== word && distance(key, word, 1) <= 1) : [],
  };
}

const within = (slug: string, fragments: readonly string[]) =>
  fragments.some((fragment) => slug.includes(fragment));

/**
 * Everything about a query word that does not depend on the icon, worked out
 * once per search rather than once per icon: which table fragments it reaches
 * and which name words it is one typo away from. Per icon, what is left is
 * substring checks.
 */
interface PreparedWord {
  word: string;
  bare: string;
  alias: TableReach;
  keyword: TableReach;
  typoTokens: ReadonlySet<string>;
}

const VOCABULARY = new WeakMap<readonly CatalogEntry[], readonly string[]>();

function vocabulary(catalog: readonly CatalogEntry[]): readonly string[] {
  let tokens = VOCABULARY.get(catalog);
  if (!tokens) {
    tokens = [...new Set(catalog.flatMap((entry) => entry.tokens))];
    VOCABULARY.set(catalog, tokens);
  }
  return tokens;
}

function prepare(word: string, tokens: readonly string[]): PreparedWord {
  const bare = word.replaceAll("-", "");
  return {
    word,
    bare,
    alias: reach(ALIASES, word),
    keyword: reach(KEYWORDS, word),
    typoTokens: new Set(
      bare.length >= 4
        ? tokens.filter((token) => token !== bare && distance(token, bare, 1) <= 1)
        : [],
    ),
  };
}

/**
 * One query word against one icon. Tiers, highest first, so a weaker kind of
 * match never beats a stronger one:
 *
 *   10  a whole word of the name ("up" in ArrowUp)
 *    9  an alias ("close" for Cross)
 *    8  the start of a word of the name ("chev" in ChevronDown)
 *    7  anywhere in the name ("rowu" in ArrowUp)
 *    6  the start of an alias
 *    5  a keyword ("success" for Check); 4 for its start
 *    3  one typo in a word of the name; 2.5 in an alias or keyword
 *  1–2  a tight subsequence of the name ("arwup" in ArrowUp)
 */
function wordScore(entry: CatalogEntry, prepared: PreparedWord): number {
  const { word, bare, alias, keyword } = prepared;
  if (!bare) return 0;
  if (entry.tokens.includes(word) || entry.compact === bare) return 10;
  if (within(entry.slug, alias.exact)) return 9;
  if (entry.tokens.some((token) => token.startsWith(word))) return 8;
  if (entry.slug.includes(word) || entry.compact.includes(bare)) return 7;
  if (within(entry.slug, alias.prefix)) return 6;
  if (within(entry.slug, keyword.exact)) return 5;
  if (within(entry.slug, keyword.prefix)) return 4;
  if (entry.tokens.some((token) => prepared.typoTokens.has(token))) return 3;
  if (within(entry.slug, alias.typo) || within(entry.slug, keyword.typo)) return 2.5;
  if (bare.length >= 3) {
    const tight = subsequence(entry.compact, bare);
    if (tight >= 0) return 1 + tight;
  }
  return -1;
}

/** Words of a query: lower-cased, split on spaces and commas, stripped of punctuation. */
function wordsOf(query: string): string[] {
  return query
    .toLowerCase()
    .split(/[\s,]+/u)
    .map((word) => word.replace(/[^a-z0-9-]/gu, ""))
    .filter(Boolean);
}

/** -1 when any word misses; otherwise the summed tiers, nudged towards the shorter name. */
function matchScore(entry: CatalogEntry, words: readonly PreparedWord[], joined: string): number {
  let total = 0;
  for (const word of words) {
    const score = wordScore(entry, word);
    if (score < 0) return -1;
    total += score;
  }
  const exact = joined === entry.compact ? 2 : 0;
  // Under one point, so length breaks ties inside a tier and never jumps one.
  return total + exact + 1 / (1 + entry.compact.length);
}

export interface Filters {
  category: CategoryId | "all";
  drawing: DrawingKind | "all";
}

export interface SearchResult {
  results: CatalogEntry[];
  /** Per category under the query and the drawing filter (not the category filter). */
  categories: Record<CategoryId | "all", number>;
  /** Per drawing under the query and the category filter (not the drawing filter). */
  drawings: Record<DrawingKind | "all", number>;
}

/**
 * Ranked results plus facet counts. Each facet is counted with every filter
 * except its own, so a count says what choosing that option would show.
 */
export function searchCatalog(
  catalog: readonly CatalogEntry[],
  query: string,
  filters: Filters,
): SearchResult {
  const tokens = vocabulary(catalog);
  const words = wordsOf(query).map((word) => prepare(word, tokens));
  const joined = words.map((word) => word.bare).join("");
  const scored: { entry: CatalogEntry; score: number }[] = [];
  for (const entry of catalog) {
    const score = words.length === 0 ? 0 : matchScore(entry, words, joined);
    if (score >= 0) scored.push({ entry, score });
  }
  if (words.length > 0) {
    scored.sort((a, b) => b.score - a.score || a.entry.index - b.entry.index);
  }

  const categories = { all: 0 } as Record<CategoryId | "all", number>;
  for (const category of CATEGORIES) categories[category.id] = 0;
  const drawings = { all: 0, fill: 0, stroke: 0, color: 0 } as Record<DrawingKind | "all", number>;
  const results: CatalogEntry[] = [];

  for (const { entry } of scored) {
    const inCategory = filters.category === "all" || entry.category === filters.category;
    const inDrawing = filters.drawing === "all" || entry.drawing === filters.drawing;
    if (inDrawing) {
      categories[entry.category] += 1;
      categories.all += 1;
    }
    if (inCategory) {
      drawings[entry.drawing] += 1;
      drawings.all += 1;
    }
    if (inCategory && inDrawing) results.push(entry);
  }

  return { results, categories, drawings };
}
