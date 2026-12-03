import { Effect } from 'effect';
import { HtmlLocator as L, HtmlScene } from 'effect/ui/html/testing';
import { afterEach, beforeEach, test, vi } from 'vitest';
import { init, Message, Search, Site, update } from './model';
import { searchView } from './search';

beforeEach(() => vi.stubEnv('PROD', true));
afterEach(() => vi.unstubAllEnvs());

const SearchControls = Site.make({
  init: ($) => $.set(init($.props.pathname)),
  update: ($, message) => {
    const next = update($.model, message);
    return $.set(next.model).run(...(next.commands ?? []));
  },
  view: (h, model) => searchView(model, h),
});

test('search controls render results, filtered empty state, failure, and recovery', () =>
  Effect.gen(function* () {
    const s = yield* HtmlScene.make(SearchControls, { pathname: '/' });
    s.type(L.label('Search'), 'nextflow')
      .expectExact(Search.make({ query: 'nextflow', tag: '' }))
      .expect(L.role('status'))
      .toHaveText('Loading search…')
      .resolve(
        Search,
        Message.CompletedSearch({
          query: 'nextflow',
          tag: '',
          succeeded: true,
          total: 1,
          results: [
            {
              url: '/posts/emacs-nextflow/',
              title: 'Nextflow Emacs Workflow',
              excerpt: [{ text: 'Workflow', highlighted: true }],
            },
          ],
        }),
      )
      .expect(L.role('link', { name: 'Nextflow Emacs Workflow' }))
      .toHaveAttribute('href', '/posts/emacs-nextflow/')
      .expect(L.role('status'))
      .toHaveText('1 results for nextflow')
      .change(L.label('Filter by tag'), 'nixos')
      .expectExact(Search.make({ query: 'nextflow', tag: 'nixos' }))
      .expect(L.role('link', { name: 'Nextflow Emacs Workflow' }))
      .toBeAbsent()
      .resolve(
        Search,
        Message.CompletedSearch({
          query: 'nextflow',
          tag: 'nixos',
          succeeded: true,
          results: [],
          total: 0,
        }),
      )
      .expect(L.role('status'))
      .toHaveText('0 results for nextflow')
      .type(L.label('Search'), 'emacs')
      .expectExact(Search.make({ query: 'emacs', tag: 'nixos' }))
      .resolve(
        Search,
        Message.CompletedSearch({
          query: 'emacs',
          tag: 'nixos',
          succeeded: false,
          results: [],
          total: 0,
        }),
      )
      .expect(L.role('alert'))
      .toHaveAttribute('hidden', false)
      .type(L.label('Search'), 'nextflow')
      .resolve(
        Search,
        Message.CompletedSearch({
          query: 'nextflow',
          tag: 'nixos',
          succeeded: true,
          results: [],
          total: 0,
        }),
      )
      .expect(L.role('alert', { hidden: true }))
      .toHaveAttribute('hidden')
      .type(L.label('Search'), '   ')
      .expectNone()
      .expect(L.role('status'))
      .toHaveText('')
      .expect(L.label('Filter by tag'))
      .toHaveValue('nixos');
  }).pipe(Effect.scoped, Effect.runPromise));
