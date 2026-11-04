// @brand-exempt: design-system documentation copy; it names products and packages in prose and carries no brand colour or domain literal.

/**
 * English — the source pack. Every other pack has exactly these keys and the
 * same `{slots}` in each message (`messages.test.ts`).
 *
 * Split by where it is read, so a client bundle does not carry page bodies:
 * `shell` (header, rails, footer, palette), `visuals` (the home page's live
 * pieces) and `pages` (server-rendered page bodies).
 *
 * Navigation labels are not here: their English lives in `lib/nav.ts`, which
 * the sidebar, the palette and llms.txt all read, and their Chinese in
 * `lib/i18n/nav.ts`, keyed by URL.
 */

export const shell = {
  skipToContent: "Skip to content",
  homeLink: "{site} — home",
  elsewhere: "Elsewhere",
  sections: "Sections",
  designSystem: "Design system",
  openNavigation: "Open navigation",
  readingDirection: "Reading direction",
  rtlLayout: "Right-to-left layout",
  toLtr: "Switch to left-to-right",
  toRtl: "Switch to right-to-left",
  home: "Home",
  overview: "Overview",
  onThisPage: "On this page",
  siteMap: "Site map",
  footerLine: "{site} · rendered from the packages it documents",
  english: {
    link: "(English page)",
    group: "(English pages)",
    legend: "Links marked {mark} go to pages that are in English for now.",
  },
  locale: {
    menu: "Site language",
    trigger: "Site language: {name}",
    row: "Language",
    /** Shown under a language the page has no version in, in that language: its reader reads it. */
    untranslated: "No English version of this page yet. Opens the English home page.",
  },
  /** The header's design-language menu. */
  designLanguage: {
    menu: "Design language",
    trigger: "Design language: {name}",
    shortcut: "Switch {key}",
  },
  /** A shell command's copy button (`CommandLine`). */
  command: {
    copy: "Copy command",
    copied: "Command copied",
  },
  /** The site's 404: every unmatched URL, `/zh` ones included, renders the root not-found. */
  notFound: {
    code: "Error 404",
    title: "We couldn't find that page.",
    description: "The address may be mistyped, or the page has moved.",
    home: "Go home",
  },
  search: {
    trigger: "Search the design system",
    field: "Search documentation…",
    placeholder: "Search components, tokens, templates, tools…",
    empty: "Nothing matches “{query}”.",
    template: "{title} template",
  },
  groups: {
    design: "Design",
    develop: "Develop",
    ecosystem: "Ecosystem",
    resources: "Resources",
  },
  footer: {
    principles: "Principles",
    color: "Color",
    type: "Type",
    motion: "Motion",
    tokenExport: "Token export",
    accessibility: "Accessibility",
    copywriting: "Copywriting",
    gettingStarted: "Getting started",
    components: "Components",
    mcpServer: "MCP server",
    showcase: "Showcase",
    patterns: "Patterns",
    adoption: "Adoption",
    changelog: "Changelog",
    overview: "Overview",
    proTemplates: "Pro templates",
    palette: "Palette",
    motionLab: "Motion Lab",
    iconBox: "IconBox",
    studio: "Sailor Studio",
    brand: "Brand",
    github: "GitHub",
    docs: "Docs",
    status: "Status",
  },
  status: {
    live: "Live",
    beta: "Beta",
    planned: "Planned",
  },
};

export const visuals = {
  scene: {
    rail: {
      overview: "Overview",
      deployments: "Deployments",
      keys: "API keys",
      domains: "Domains",
      settings: "Settings",
    },
    view: "Product view",
    searchDeployments: "Search deployments",
    newDeployment: "New deployment",
    newShort: "New",
    deployment: "Deployment",
    environment: "Environment",
    branch: "Branch",
    age: "Age",
    production: "Production",
    preview: "Preview",
    noMatch: "Nothing matches “{query}”.",
    approvalOn: "Approval on",
    approvalOff: "Off",
    approvalNote: "New keys need an admin to approve them.",
    createKey: "Create key",
    name: "Name",
    scope: "Scope",
    lastUsed: "Last used",
    readWrite: "Read and write",
    readOnly: "Read only",
    keyCopied: "{name} key copied",
    copyKey: "Copy key",
    minutes: "{n}m",
    hours: "{n}h",
    days: "{n}d",
    /** A deployment's age in its column: bare in English, "…前" in Chinese. */
    ageValue: "{time}",
    ago: "{time} ago",
    /** A deployment's state beside its dot; the dot itself is decoration. */
    state: {
      READY: "Ready",
      BUILDING: "Building",
      ERROR: "Error",
    },
  },
  strip: {
    legend: "Design language",
    same: "Same product, {count} languages · press {key}",
  },
  install: {
    copy: "Copy",
    copied: "Copied",
    copyCommand: "Copy {command}",
    announced: "Install command copied",
  },
  product: {
    why: "Why {status}:",
    open: "Open {name}",
    live: "Live.",
  },
  captions: {
    studio: "Pick a language here and the whole page changes with it; the header agrees.",
    palette: "A 12-step ladder generated in your browser from the hue you set.",
    icons: "{shown} of the {total} icons, imported from @nebutra/icons. Click one to copy its JSX.",
    motionLab: "The entrance presets AnimateIn ships, run on real elements.",
    templates: "The template's own preview route, framed at 1280 by 800 in the current look.",
    mcp: "A real request to /mcp from this page, sent only when you press the button.",
    tokenExport:
      "Read from this page's computed styles; change the language or the mode and it follows.",
  },
  studio: {
    languages: "Design language",
    invite: "Invite to Acme",
    seats: "3 of 10 seats left on the plan",
    email: "Email address",
    inviteButton: "Invite",
    owner: "Owner",
    admin: "Admin",
    member: "Member",
  },
  palette: {
    hue: "Seed hue",
    steps: "Twelve steps, {mode} mode",
    light: "light",
    dark: "dark",
    sample: "Payment received",
    sampleNote: "Step 12 for the title and 11 for the line under it, both on step 2.",
    pair: "Step {text} on {on}",
    below: "Below AA",
  },
  icons: {
    search: "Search these icons",
    placeholder: "Search {shown} of {total}",
    copy: "Copy <{name} />",
    none: "None of these match “{query}”. IconBox searches all {total}.",
    copied: "Copied",
    hint: "Point at an icon for its import; click to copy its JSX.",
    announced: "Copied <{name} />",
  },
  motion: {
    preset: "Entrance preset",
    replay: "Replay",
    reduced:
      "Your system asks for reduced motion, so every preset plays as a short fade with no travel. That is what AnimateIn does for your visitors too.",
  },
  templates: {
    label: "Template",
    open: "Open {title}",
    frame: "{title} template preview",
  },
  mcp: {
    list: "List the tools",
    requests: "Requests",
    initialize: "Agree a protocol version and open a session.",
    initialized: "Tell the server the client is ready.",
    toolsList: "Ask for the tools and what each one takes.",
    waiting: "Waiting",
    notSent: "Not sent",
    idle: "Nothing is sent until you press the button. Then this page makes the same three requests and lists the tools the server answers with.",
    toolOne: "{count} tool in the reply",
    toolMany: "{count} tools in the reply",
    httpError: "{method} was answered with HTTP {status}.",
    incomplete: "The request did not complete.",
    failed:
      "{reason} The server did not complete the handshake from this page, so no tools are listed. Setup and status are on the MCP server page.",
    listed: "{count} tools listed",
  },
  tokens: {
    format: "File format",
    copyAs: "Copy as {format}",
    copied: "Tokens copied",
    note: "Eight of the variables, as this page resolves them right now.",
  },
};

export const pages = {
  home: {
    description:
      "The {brand} design system as a product surface — live tokens, live components, generated from the source.",
    releaseNotes: "Release notes",
    title: "{site} is the design system every {brand} product is built from.",
    lead: "Tokens, components and {languages} design languages, published as the packages you install. Everything on this site renders from them: pick a language below and the whole page, product included, changes with it.",
    getStarted: "Get started",
    browse: "Browse components",
    scene: "A product built from the library, in the active design language",
    resources: {
      title: "Resources",
      lead: "The same system from two sides: what a screen is made of, and how to put it in an app.",
    },
    designPanel: {
      title: "Design resources",
      lead: "Foundations to read, tools to work out a look, and files to take with you.",
      hub: "Design hub",
    },
    developPanel: {
      title: "Develop resources",
      lead: "Install, components, whole pages to start from, and what changed in each release.",
      hub: "Develop hub",
    },
    foundations: {
      label: "Foundations",
      body: "Colour, type, shape, elevation and motion, as the tokens the components read.",
    },
    tokenExport: {
      label: "Token export",
      body: "The tokens as a file, for a design tool or another codebase.",
    },
    palette: {
      label: "Palette",
      body: "A twelve-step colour ladder from one seed, with its contrast measured.",
    },
    icons: {
      label: "IconBox",
      body: "All {count} icons in @nebutra/icons, searchable, with the import to copy.",
    },
    patterns: {
      label: "Patterns",
      body: "{count} composition decisions: which surface to open, how a form fails.",
    },
    brand: {
      label: "Brand",
      body: "The mark, the wordmark and the rules for placing them.",
    },
    gettingStarted: {
      label: "Getting started",
      body: "Install the package, import a component, and pick a layer.",
    },
    components: {
      label: "Components",
      body: "{count} catalog components with their props, states and live examples.",
    },
    templates: {
      label: "Templates",
      body: "Whole product pages built only from the library, to start a screen from.",
    },
    mcp: {
      label: "MCP server",
      body: "Read-only tools an agent can call to look up components and tokens.",
    },
    changelog: {
      label: "Changelog",
      body: "Release notes for @nebutra/ui, tokens, theme and icons.",
    },
    registry: {
      label: "Registry",
      body: "Every catalog demo as a shadcn-format registry item, in JSON.",
    },
    ecosystem: {
      title: "Around the library",
      lead: "{count} products built on the same packages. Each tab is the product itself, working, at a smaller size.",
      all: "Everything, with status",
      tabs: "Ecosystem products",
    },
    principles: {
      title: "What it holds to",
      all: "Principles in full",
      quiet: {
        title: "Quiet first, then one accent",
        body: "Surfaces and text are grayscale; one blue marks focus and selection, so it means something when it appears.",
      },
      switch: {
        title: "A language is a switch, not a rewrite",
        body: "Components read semantic tokens, so a language re-skins a product without touching it. {live} of {dimensions} dimensions move today.",
      },
      contrast: {
        title: "Contrast is measured, not promised",
        pass: "Every declared text and surface pairing is checked against its bar at build time. None falls below it.",
        fail: "Every declared pairing is checked at build time; {count} fall below their bar and are listed.",
      },
      motion: {
        title: "Motion explains a change",
        body: "Things move to show where they came from or went. Entrances share a few presets, and nothing moves to be noticed.",
      },
    },
    proof: {
      color: "Color",
      switchability: "Switchability",
      accessibility: "Accessibility",
      motion: "Motion",
    },
    start: {
      title: "Start from what you do",
      designer: "I am a designer",
      designerTitle: "Take the look with you",
      designerBody:
        "Download the tokens for a design tool or another codebase, or set a whole look in Studio and hand developers one preset instead of a spec.",
      download: "Download tokens",
      studio: "Open Studio",
      engineer: "I am an engineer",
      engineerTitle: "Install it and import a component",
      engineerBody:
        "One package for the components; it brings the tokens and icons with it. Import its stylesheet once at the root and the rest is imports.",
      setup: "Setup, imports and the three layers",
      agent: "Working with an agent? Point it at {llms} or connect it to the {mcp} at {path}.",
      mcpServer: "MCP server",
    },
    numbers: {
      title: "What is behind it",
      documented: "of {total} exports documented",
      stable: "stable of {total} catalog components",
      tokens: "design tokens per mode",
      icons: "icons in @nebutra/icons",
      languages: "design languages",
      failing: "colour pairings below their contrast bar",
      note: "Counted when the site is built, from the token source, the component barrels and the catalog. {readers} files across the products read the dimensions a language switch moves.",
    },
  },
  design: {
    title: "Design",
    description:
      "How {site} products are meant to look and behave, and where to find the tokens, patterns and tools to design them.",
    lead: "What a {brand} product should look like and how it should behave, and the tokens, patterns and tools to get there. Each principle links to the page that measures it.",
    principles: {
      title: "Principles",
      quiet: {
        title: "Quiet first, then one accent",
        body: "Surfaces and text are grayscale. One blue marks focus and selection and is used sparingly, so when it appears it means something.",
      },
      switch: {
        title: "A language is a switch, not a rewrite",
        body: "Components read semantic tokens, so changing the design language re-skins a product without touching it. {live} of {dimensions} dimensions move today.",
      },
      contrast: {
        title: "Contrast is measured, not promised",
        pass: "Every declared text and surface pairing is measured against its bar at build time, and none falls below it.",
        fail: "Every declared pairing is measured at build time; {count} currently fall below their bar, and the accessibility page lists them.",
      },
      motion: {
        title: "Motion explains a change",
        body: "Things move to show where they came from or went. Entrances share a few presets, and nothing moves just to be noticed.",
      },
    },
    foundations: {
      title: "Foundations",
      note: "The values behind every screen. Each page renders the tokens from the source files in both modes, so what you read is what ships.",
      color: "Grayscale first, one blue for focus and selection.",
      type: "A display face, a text face and a code face.",
      shape: "Radii that a design language can change in one place.",
      elevation: "One shadow ramp; a hover moves one step up it.",
      motion: "Durations and easings, and where each is used.",
      layers: "What sits above what, and why.",
      switchability: "Which dimensions a language switch moves.",
      traps: "The mistakes that look right and are not.",
    },
    patterns: {
      title: "Patterns",
      note: "Composition decisions: which surface to open, how a form fails, what an empty state says. {count} patterns, each naming the components it uses.",
    },
    tools: {
      title: "Tools",
      note: "Tools for working on a look before it becomes code. Each one says how finished it is.",
    },
    resources: {
      title: "Resources",
      note: "Assets and references to take with you.",
      brand: "The mark, the wordmark and the rules for placing them.",
      copywriting: "How product text is written.",
      llms: "This site as one plain-text index, for tools and agents.",
      landing: "The company site, where these systems ship.",
    },
  },
  develop: {
    title: "Develop",
    description:
      "Install {site}, import a component, and choose between the Core, Patterns and Expressive layers.",
    lead: "Add the library to a React app, import a component, and know which of the three layers a piece of UI belongs to. Everything on this page is checked against the package source when the site is built.",
    install: {
      title: "Install",
      note: "Tailwind v4 apps import one stylesheet. Without Tailwind, import {path} once at the root for the CSS variables.",
    },
    use: {
      title: "Use a component",
      note: "Core components come from {path}, and the rest of the library is a sibling import. Every component page lists its props, variants and states.",
      rendered: "Rendered from the library",
      deploy: "Deploy",
      ready: "Ready",
    },
    look: {
      title: "Start from a look",
      note: "A new project does not have to start in the default look. Pass a design language, or a preset code from {studio}, and the scaffold is generated in that look.",
    },
    layers: {
      title: "Layers",
      note: "The catalog sorts every component into a category. These layers group the categories by how much a product should lean on them. The counts are the catalog's own; {stable} means something outside the library already imports it.",
      stableWord: "stable",
      layer: "Layer",
      importFrom: "Import from",
      components: "Components",
      use: "Reach for it when",
      avoid: "Not when",
      stableCount: "{count} stable",
      core: {
        name: "Core",
        use: "Every working screen: settings, tables, forms, dialogs. Quiet by default, and the first place to look.",
        avoid: "Nothing — start here before reaching for anything else.",
      },
      patterns: {
        name: "Patterns",
        use: "Compositions you would otherwise rebuild: charts, maps, chat and agent surfaces.",
        avoid: "When a Core component with a prop already does it.",
      },
      expressive: {
        name: "Expressive",
        use: "Landing pages and a single moment of emphasis in a product.",
        avoid: "The chrome of a working screen. Motion and effects there compete with the data.",
      },
    },
    packages: {
      title: "Packages",
      note: "The library is split so an app imports only what it renders. {count} components have a documented page, grouped as {groups}.",
      package: "Package",
      version: "Version",
      role: "What it is",
      ui: "Components, layouts, patterns and hooks.",
      tokens: "Runtime CSS variables, the theme provider and fonts.",
      icons: "The icon set, tree-shaken per glyph.",
      theme: "The design languages and the control that switches them.",
      brand: "The mark, the wordmark and brand metadata.",
      createSailor: "Scaffolds a project, optionally in a chosen look.",
    },
    next: {
      title: "Next",
      components: "Every export, with its states.",
      templates: "Whole pages built only from the library.",
      mcp: "Read-only tools an agent can call for components and tokens.",
      showcase: "Components at the size they render.",
      adoption: "What the {brand} products use.",
      changelog: "What changed in each release of the four design packages.",
      note: "The packages are published as foundation-stage libraries: they are used across the {brand} products, and their own metadata does not yet mark them production-ready.",
    },
  },
  ecosystem: {
    title: "Ecosystem",
    description: "The tools and surfaces around {site}, each marked live, beta or planned.",
    lead: "The library is one piece of a set. Here is everything around it and exactly how finished each piece is: {live} live, {beta} in beta and {planned} planned.",
    products: {
      title: "Products",
      note: "The {count} you can open today, each working here at a smaller size. The preview is the product, not a picture of it.",
    },
    labels: {
      title: "What the labels mean",
      count: "{count} of {total}",
      live: "Use it today from its link.",
      beta: "It exists and is changing. Expect rough edges.",
      planned:
        "Not built. Listed so you can see where this is going; there is nothing to link to yet.",
    },
    audiences: {
      design: {
        title: "For designers",
        note: "Choose a look, build a palette, check motion and find an icon.",
      },
      develop: {
        title: "For engineers",
        note: "The packages, the registry and the data behind adoption.",
      },
      agent: {
        title: "For agents",
        note: "An MCP server, machine-readable indexes and the skills that teach a coding agent the stack.",
      },
    },
    footnote:
      "Statuses are edited by hand in one file and each carries the reason it holds. A {planned} item never has a link.",
  },
};

/** Every message as `string`, so another pack can say something else in the same shape. */
type Widen<T> = { [K in keyof T]: T[K] extends string ? string : Widen<T[K]> };

export type ShellMessages = Widen<typeof shell>;
export type VisualMessages = Widen<typeof visuals>;
export type PageMessages = Widen<typeof pages>;
