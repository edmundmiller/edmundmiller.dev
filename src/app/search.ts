import * as stylex from '@stylexjs/stylex';
import type { Html } from 'effect/ui/html';
import content from '../generated/content.json';
import { Message, searchInputRef, type Model } from './model';
import { styles } from './search.stylex';

const tags = [...new Set(content.posts.flatMap((post) => post.tags))].sort();

export function searchView(model: Model, h: Html.H<Message>, titleId = 'site-search-title') {
  const cls = (style: stylex.StyleXStyles) => stylex.props(style).className ?? '';
  return h.div
    .id('cactus__search')
    .class(cls(styles.root))
    .children(
      h.label.id(titleId).attr('for', 'site-search-input').children('Search'),
      h.input
        .id('site-search-input')
        .ref(searchInputRef)
        .attr('type', 'search')
        .value(model.searchQuery)
        .class(cls(styles.input))
        .attr('autocomplete', 'off')
        .attr('autofocus', '')
        .on('input', ({ value }) => Message.ChangedSearchQuery({ query: value })),
      h.label.attr('for', 'site-search-tag').children('Filter by tag'),
      h.select
        .id('site-search-tag')
        .class(cls(styles.input))
        .value(model.searchTag)
        .on('change', ({ value }) => Message.ChangedSearchTag({ tag: value }))
        .children(
          h.option.attr('value', '').children('All tags'),
          tags.map((tag) => h.option.key(tag).attr('value', tag).children(tag)),
        ),
      h.p
        .attr('hidden', import.meta.env.PROD ? '' : undefined)
        .children(
          'Search is available in production builds. Run pnpm build and pnpm preview to try it locally.',
        ),
      h.p
        .attr('role', 'status')
        .attr('aria-live', 'polite')
        .children(
          model.searchStatus === 'loading'
            ? 'Loading search…'
            : model.searchStatus === 'ready'
              ? `${model.searchTotal} results for ${model.searchQuery}`
              : '',
        ),
      h.p
        .attr('role', 'alert')
        .attr('hidden', model.searchStatus !== 'failed' ? '' : undefined)
        .children('Search could not load. Close and reopen to retry.'),
      h.ul.class(cls(styles.results)).children(
        model.searchResults.map((result) =>
          h.li
            .key(result.url)
            .class(cls(styles.result))
            .children(
              h.a.attr('href', result.url).class(cls(styles.link)).children(result.title),
              h.p
                .class(cls(styles.excerpt))
                .children(
                  result.excerpt.map((part) => (part.highlighted ? h.mark(part.text) : part.text)),
                ),
            ),
        ),
      ),
    );
}
