import { Effect, Queue, Schema, Stream } from 'effect';
import { Command, Component, Renderer, Subscription, UiSchema } from 'effect/ui';
import { Html, HtmlSubscription } from 'effect/ui/html';
import { Route, decodeUrlPart, isPagePath, routeFromPath } from './route';
import { trackPageView } from './analytics';
import { loadRouteContent } from './route-content';

const Theme = Schema.Literals(['light', 'dark']);
const SearchResult = Schema.Struct({
  url: Schema.String,
  title: Schema.String,
  excerpt: Schema.Array(Schema.Struct({ text: Schema.String, highlighted: Schema.Boolean })),
});
export const Model = Schema.Struct({
  route: Route,
  pathname: Schema.String,
  scrollOnNavigation: Schema.Boolean,
  theme: Theme,
  followsSystemTheme: Schema.Boolean,
  isReady: Schema.Boolean,
  isMenuOpen: Schema.Boolean,
  isSearchOpen: Schema.Boolean,
  searchStatus: Schema.Literals(['idle', 'loading', 'ready', 'failed']),
  searchQuery: Schema.String,
  searchTag: Schema.String,
  searchResults: Schema.Array(SearchResult),
  searchTotal: Schema.Number,
  callouts: Schema.Record(Schema.String, Schema.Boolean),
  chartYear: Schema.NullOr(Schema.String),
  isHeroVisible: Schema.Boolean,
  copiedCode: Schema.NullOr(Schema.Struct({ id: Schema.String, succeeded: Schema.Boolean })),
});
export type Model = typeof Model.Type;

export const Message = UiSchema.TaggedEnum({
  ClickedLink: { href: Schema.String },
  ChangedUrl: { pathname: Schema.String },
  ClickedCallout: { id: Schema.String, expanded: Schema.Boolean },
  HoveredChartYear: { year: Schema.NullOr(Schema.String) },
  RequestedScrollTop: {},
  ChangedHeroVisibility: { visible: Schema.Boolean },
  ClickedCopyCode: { id: Schema.String, text: Schema.String },
  CompletedCopyCode: { id: Schema.String, succeeded: Schema.Boolean },
  ClickedMenu: {},
  PressedEscape: {},
  ClickedTheme: {},
  ChangedSystemTheme: { theme: Theme },
  CompletedReadTheme: { theme: Theme, followsSystemTheme: Schema.Boolean },
  RequestedSearch: {},
  RequestedCloseSearch: {},
  ChangedSearchQuery: { query: Schema.String },
  ChangedSearchTag: { tag: Schema.String },
  CompletedSearch: {
    query: Schema.String,
    tag: Schema.String,
    succeeded: Schema.Boolean,
    results: Schema.Array(SearchResult),
    total: Schema.Number,
  },
});
export type Message = typeof Message.Type;

export const mainRef = Html.ref('main', 'main');
export const searchInputRef = Html.ref('search-input', 'input');
export const FocusSearch = Command.make('FocusSearch', {}, () =>
  Effect.gen(function* () {
    const input = yield* (yield* Renderer.Refs).lookup(searchInputRef);
    if (input._tag === 'Some') input.value.focus();
    return Component.noop;
  }),
);

export const Navigate = Command.make('Navigate', { args: { href: Schema.String } }, ({ href }) =>
  Effect.sync(() => {
    history.pushState(null, '', href);
    window.dispatchEvent(new PopStateEvent('popstate'));
    return Component.noop;
  }),
);
const CopyCode = Command.make(
  'CopyCode',
  { args: { id: Schema.String, text: Schema.String } },
  ({ id, text }) =>
    Effect.tryPromise(() => navigator.clipboard.writeText(text)).pipe(
      Effect.match({
        onSuccess: () => Message.CompletedCopyCode({ id, succeeded: true }),
        onFailure: () => Message.CompletedCopyCode({ id, succeeded: false }),
      }),
    ),
);

export const PageEffects = Command.make(
  'PageEffects',
  { args: { scroll: Schema.Boolean, track: Schema.Boolean } },
  ({ scroll, track }) =>
    Effect.gen(function* () {
      // Ref lookup waits for this update's DOM and head to commit.
      yield* (yield* Renderer.Refs).lookup(mainRef);
      if (track) trackPageView();
      if (scroll) {
        const target = location.hash
          ? document.getElementById(decodeUrlPart(location.hash.slice(1)))
          : document.getElementById('main');
        if (location.hash) target?.scrollIntoView();
        else window.scrollTo({ top: 0, behavior: 'instant' });
        target?.focus({ preventScroll: true });
      }
      return Component.noop;
    }),
);

export const ReadTheme = Command.make('ReadTheme', {}, () =>
  Effect.sync(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem('theme');
    } catch {
      /* Storage may be unavailable. */
    }
    const followsSystemTheme = saved !== 'light' && saved !== 'dark';
    const theme =
      saved === 'light' || saved === 'dark'
        ? saved
        : matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light';
    return Message.CompletedReadTheme({ theme, followsSystemTheme });
  }),
);

export const ApplyTheme = Command.make(
  'ApplyTheme',
  { args: { theme: Theme, persist: Schema.Boolean } },
  ({ theme, persist }) =>
    Effect.sync(() => {
      document.documentElement.dataset.theme = theme;
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute(
          'content',
          `hsl(${getComputedStyle(document.body).getPropertyValue('--theme-bg')})`,
        );
      if (persist) {
        try {
          localStorage.setItem('theme', theme);
        } catch {
          /* The document still changes. */
        }
      }
      return Component.noop;
    }),
);

const PagefindData = Schema.Struct({
  url: Schema.String,
  meta: Schema.Struct({ title: Schema.String }),
  excerpt: Schema.String,
});
interface Pagefind {
  search(
    query: string,
    options: { filters: Record<string, string> },
  ): Promise<{
    results: { data(): Promise<typeof PagefindData.Type> }[];
  }>;
}
export const Search = Command.make(
  'Search',
  { args: { query: Schema.String, tag: Schema.String } },
  ({ query, tag }) =>
    Effect.tryPromise(async () => {
      const path = '/pagefind/pagefind.js';
      const pagefind: Pagefind = await import(/* @vite-ignore */ path);
      const response = await pagefind.search(query, { filters: tag ? { tag } : {} });
      const results = await Promise.all(
        response.results.map(async (result) => {
          const data = Schema.decodeUnknownSync(PagefindData)(await result.data());
          // Decode Pagefind's escaped text and highlights once, outside the view.
          const excerpt = Array.from(
            new DOMParser().parseFromString(data.excerpt, 'text/html').body.childNodes,
            (node) => ({ text: node.textContent ?? '', highlighted: node.nodeName === 'MARK' }),
          );
          return { url: data.url, title: data.meta.title, excerpt };
        }),
      );
      return Message.CompletedSearch({
        query,
        tag,
        results,
        total: results.length,
        succeeded: true,
      });
    }).pipe(
      Effect.catch(() =>
        Effect.succeed(
          Message.CompletedSearch({ query, tag, results: [], total: 0, succeeded: false }),
        ),
      ),
    ),
);

export const init = (pathname: string): Model => ({
  route: routeFromPath(pathname),
  pathname,
  scrollOnNavigation: false,
  theme: 'light',
  followsSystemTheme: true,
  isReady: false,
  isMenuOpen: false,
  isSearchOpen: false,
  searchStatus: 'idle',
  searchQuery: '',
  searchTag: '',
  searchResults: [],
  searchTotal: 0,
  callouts: {},
  chartYear: null,
  isHeroVisible: true,
  copiedCode: null,
});

type UpdateResult = {
  model: Model;
  commands?: readonly Command.Command<Message | Component.Noop>[];
};
function searchUpdate(model: Model, query: string, tag: string): UpdateResult {
  const shouldSearch = import.meta.env.PROD && query.trim().length > 0;
  return {
    model: {
      ...model,
      searchQuery: query,
      searchTag: tag,
      searchStatus: shouldSearch ? 'loading' : 'idle',
      searchResults: [],
      searchTotal: 0,
    },
    commands: shouldSearch ? [Search.make({ query, tag })] : [],
  };
}

export const update = (model: Model, message: Message): UpdateResult =>
  Message.match(message, {
    ClickedLink: ({ href }) => ({
      model: { ...model, scrollOnNavigation: true },
      commands: [Navigate.make({ href })],
    }),
    ChangedUrl: ({ pathname }) => ({
      model: {
        ...model,
        route: routeFromPath(pathname),
        pathname,
        isSearchOpen: false,
        isMenuOpen: false,
        scrollOnNavigation: false,
        callouts: pathname === model.pathname ? model.callouts : {},
        chartYear: null,
        isHeroVisible: pathname === model.pathname ? model.isHeroVisible : true,
        copiedCode: null,
      },
      commands: [
        PageEffects.make({ scroll: model.scrollOnNavigation, track: pathname !== model.pathname }),
      ],
    }),
    ClickedCallout: ({ id, expanded }) => ({
      model: { ...model, callouts: { ...model.callouts, [id]: expanded } },
    }),
    HoveredChartYear: ({ year }) => ({ model: { ...model, chartYear: year } }),
    ChangedHeroVisibility: ({ visible }) => ({
      model: visible === model.isHeroVisible ? model : { ...model, isHeroVisible: visible },
    }),
    ClickedCopyCode: ({ id, text }) => ({ model, commands: [CopyCode.make({ id, text })] }),
    CompletedCopyCode: ({ id, succeeded }) => ({
      model: { ...model, copiedCode: { id, succeeded } },
    }),
    RequestedScrollTop: () => ({
      model: { ...model, scrollOnNavigation: true },
      commands: [Navigate.make({ href: model.pathname })],
    }),
    ClickedMenu: () => ({ model: { ...model, isMenuOpen: !model.isMenuOpen } }),
    PressedEscape: () => ({ model: { ...model, isMenuOpen: false } }),
    CompletedReadTheme: ({ theme, followsSystemTheme }) => ({
      model: { ...model, theme, followsSystemTheme, isReady: true },
      commands: [ApplyTheme.make({ theme, persist: false })],
    }),
    ClickedTheme: () => {
      const theme: typeof Theme.Type = model.theme === 'light' ? 'dark' : 'light';
      return {
        model: { ...model, theme, followsSystemTheme: false },
        commands: [ApplyTheme.make({ theme, persist: true })],
      };
    },
    ChangedSystemTheme: ({ theme }) =>
      model.followsSystemTheme
        ? { model: { ...model, theme }, commands: [ApplyTheme.make({ theme, persist: false })] }
        : { model },
    RequestedSearch: () =>
      model.isSearchOpen
        ? { model, commands: [FocusSearch.make()] }
        : {
            model: { ...model, isSearchOpen: true, isMenuOpen: false },
            commands:
              model.searchStatus === 'failed'
                ? [Search.make({ query: model.searchQuery, tag: model.searchTag })]
                : [],
          },
    RequestedCloseSearch: () => ({ model: { ...model, isSearchOpen: false } }),
    ChangedSearchQuery: ({ query }) => searchUpdate(model, query, model.searchTag),
    ChangedSearchTag: ({ tag }) => searchUpdate(model, model.searchQuery, tag),
    CompletedSearch: ({ query, tag, succeeded, results, total }): UpdateResult =>
      query === model.searchQuery && tag === model.searchTag
        ? {
            model: {
              ...model,
              searchStatus: succeeded ? 'ready' : 'failed',
              searchResults: results,
              searchTotal: total,
            },
          }
        : { model },
  });

export const Site = Html.component({
  name: 'Site',
  props: Schema.Struct({ pathname: Schema.String }),
  model: Model,
  message: Message,
});

export const subscriptions = () => [
  // Preserve existing URLs, including trailing slashes. Route.union normalizes
  // them away; these scoped subscriptions leave assets and external links native.
  Subscription.make('links', [], () =>
    Stream.callback<Message>((queue) => {
      const click = (event: MouseEvent) => {
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        )
          return;
        const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null;
        if (
          !(anchor instanceof HTMLAnchorElement) ||
          anchor.hasAttribute('target') ||
          anchor.hasAttribute('download') ||
          anchor.relList.contains('external')
        )
          return;
        const url = new URL(anchor.href);
        if (
          url.origin !== location.origin ||
          !/^https?:$/.test(url.protocol) ||
          !isPagePath(url.pathname)
        )
          return;
        // Cancellation must happen during dispatch, before the stream runs.
        event.preventDefault();
        Queue.offerUnsafe(queue, Message.ClickedLink({ href: url.href }));
      };
      return Effect.acquireRelease(
        Effect.sync(() => document.addEventListener('click', click)),
        () => Effect.sync(() => document.removeEventListener('click', click)),
      );
    }),
  ),
  Subscription.make('history', [], () =>
    Stream.merge(
      Stream.fromEventListener(window, 'popstate'),
      Stream.fromEventListener(window, 'hashchange'),
    ).pipe(
      Stream.switchMap(() => {
        const { pathname } = location;
        return Stream.fromEffect(Effect.tryPromise(() => loadRouteContent(pathname))).pipe(
          Stream.map(() => Message.ChangedUrl({ pathname })),
          // A stale chunk after deployment can still be read as prerendered HTML.
          Stream.catch(() => Stream.fromEffectDrain(Effect.sync(() => location.reload()))),
        );
      }),
    ),
  ),
  Subscription.make('scroll', [], () =>
    Stream.fromEventListener(window, 'scroll').pipe(
      Stream.map(() =>
        Message.ChangedHeroVisibility({
          visible: (document.getElementById('blog-hero')?.getBoundingClientRect().bottom ?? 1) > 0,
        }),
      ),
    ),
  ),
  HtmlSubscription.keySequences([
    { key: '/', message: Message.RequestedSearch(), whileModal: true },
    { key: 'Escape', message: Message.PressedEscape(), whileTyping: true },
  ]),
  HtmlSubscription.onMediaQuery('(prefers-color-scheme: dark)', (dark) =>
    Message.ChangedSystemTheme({ theme: dark ? 'dark' : 'light' }),
  ),
];
