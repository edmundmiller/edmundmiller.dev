# Edmund Miller's personal site

A native [Effect UI](https://effect.website/blog/releases/effect/42) application, prerendered with Vite and served by a Cloudflare
Worker. Effect UI owns every page and interactive state. No Astro, React, JSX runtime, or component
islands remain. The Cactus visual design and existing public URLs are retained.

## Development

```bash
mise trust
mise run setup
pnpm dev
```

`pnpm build` compiles content, prerenders every route into `dist/`, generates RSS, sitemaps, social
images and agent-readable Markdown, then builds Pagefind's index. `pnpm preview` serves the result.
Search needs a production build. Development includes drafts; production excludes them.

### Amp orbs

`.pnpmfile.mjs` enables pnpm's global virtual store only when `AMP_ORB=1`. The package manager,
resolved versions, build-script allowlist, release-age policy, and store-integrity checks stay unchanged.
CI and local machines keep their existing configuration.

Amp snapshots retain both `node_modules` and the pnpm store. Matching snapshots skip setup;
stale snapshots rerun `.agents/setup` against the restored dependencies and cache. The global
store speeds up rebuilding a missing dependency tree from that cache, not a fully cold install.
Keep the backing store while using its linked `node_modules`; do not copy the dependency tree
alone to another machine. `.agents/resume` checks the toolchain and reapplies the orb memory
setting below; it never installs packages.

The setup and resume hooks set `vm.overcommit_memory=1` inside the orb so Oxlint's JavaScript
plugins can reserve large virtual-memory arenas without allocating that much physical memory.
This works around [Oxlint #20331](https://github.com/oxc-project/oxc/issues/20331). These hooks do
not run as part of ordinary local development or CI commands.

## One application, explicit state

- `src/app/model.ts`: schema-backed Model/Messages, pure update, Effect Commands and Subscriptions.
  Routing, theme, search query/results/tag filter, callouts, code-copy feedback, and chart selection
  are visible here. Browser APIs run in Commands, not the view.
- `src/app/route.ts`: typed routes and URL parsing. Internal page links use scoped Effect UI navigation subscriptions that preserve trailing slashes;
  assets and feeds use document loads. Fragment links scroll to their target.
- `src/app/view.ts` and `pages.ts`: shell and page views, shared by server rendering and hydration.
- `src/app/widgets.ts`: native Effect UI chart and logo. Canvas drawing uses scoped Mount resources;
  cleanup cancels frames and disconnects observers. No independent application roots.
- `src/entry.server.ts`: HTTP rendering and prerender paths. The application's `head` uses Effect UI's Head/HtmlHead with `metadata.ts` for SEO metadata on the server and on navigation. `src/app/entry.ts` hydrates the server-rendered application.
- `vite.config.ts`: Effect UI's bundled Vite integration builds and prerenders using `index.html` as the document template.

To add behavior, add a Message, handle it in update, and render from Model. Use Commands for
one-shot effects, Subscriptions for events, and Mount for resources tied to a DOM node's lifetime.
Keep init deterministic: the server does not execute browser effects.

## Content is data

`scripts/compile-content.ts` parses Markdown into `ContentNode` data rendered by Effect UI. It supports
GFM, footnotes, reference links, trusted static HTML, highlighted code, local images, nested
callouts and YouTube directives. Frontmatter and slug rules live in `src/content.config.ts`.

Posts remain in `src/content/post/`; standalone prose is in `src/pages/*.mdx`. Legacy `.mdx`
extensions are accepted as Markdown, **not executable MDX**. Imports, JSX and scripts fail the
build. See `src/content/AGENTS.md` for directive syntax. The custom compiler retains the site's content contract independently of the UI runtime.

`src/generated/`, `public/generated/`, `.output/` and `dist/` are ignored build output. Never edit
them. HTML, feeds and agent exports all consume the same validated production collection. The
current application bundles its compiled content eagerly for synchronous navigation; split loading
only if the site's growth justifies an asynchronous page state.

## Verification

```bash
pnpm format:check
pnpm lint
pnpm lint:stylex
pnpm check
pnpm test:lint
pnpm test:content
pnpm test:app
pnpm build
pnpm exec playwright install chromium # once per machine
pnpm test:site
```

To reuse an installed Chromium, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`. `mise run test` also
runs prose-rule and closeout-hook tests. `DESIGN.md` and `docs/stylex.md` govern styling.

See [anti-slop tooling](docs/anti-slop.md) for approved staged activation: normal offline lint,
the explicit strict proposal, semantic opt-ins, and disclosure scope. Full strict adoption remains pending.

`test:app` runs Effect UI Story and HtmlScene tests colocated in
`src/app/`. Story checks state transitions and Command arguments; Scene drives the real search
and shell views, including menus, callouts, and state across route changes. Neither executes
Command Effects or starts a browser. Vitest compiles real StyleX styles and enables the
production search branch.

Keep browser-only contracts in `test:site`: hydration, focus, keyboard subscriptions, history,
theme persistence, clipboard, actual Pagefind loading/filtering, and published RSS/sitemap/Markdown/OG
outputs. Put compiler contracts such as footnote accessibility in `test:content`. Prefer extending
these journeys over adding a test per handler. Performance comparisons, full cross-browser checks,
and Worker parity remain on-demand audits, not duplicated per-change test matrices.

For a migration audit, build the comparison revision in a separate checkout, then compare its
output with the current production build:

```bash
pnpm test:parity --baseline /path/to/baseline/dist --report /tmp/parity.json
```

This checks every HTML route's prose, headings, ordered lists and links, code text and markers,
images, video IDs, and callouts. It also checks internal links, anchors, and local image files.
Removing a paragraph and link from parsed HTML must trigger its built-in mutation controls.
`--json` emits machine-readable results; `--current` selects a different current build directory.
Exit 1 means differences need review, including intentional changes; there is no silent allowlist.
Exit 0 proves only these static contracts, not browser interactions, Worker behavior, accessibility,
image equivalence, or performance. Keep `test:site` and the before/after browser audit alongside it.
Node 24 runs this script directly so browser callbacks are not rewritten by a TypeScript bundler.

`effect` is pinned to npm `4.2.0`; core UI, HTML host, kit, testing, SSR and Vite integration are bundled subpaths, with no separate UI package. UI APIs are unstable across minor releases. Consult `node_modules/effect/AGENTS.md` and the installed guides under `node_modules/effect/ai-docs/src/90_ui/` before upgrading, and rerun hydration tests. TypeScript uses `strict` and `exactOptionalPropertyTypes` as required by those guides.

## Deployment

`pnpm deploy` builds and deploys with Wrangler; publishing requires authorization. The existing
Worker retains Markdown content negotiation and agent-discovery headers. Cloudflare serves the
prerendered HTML, including `404.html`, from `dist/`.

The design derives from [Astro Cactus](https://github.com/chrismwilliams/astro-theme-cactus),
inspired by [Hexo Theme Cactus](https://github.com/probberechts/hexo-theme-cactus). MIT license.
