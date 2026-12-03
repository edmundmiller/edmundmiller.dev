import { Effect } from 'effect';
import { Component } from 'effect/ui';
import { Story } from 'effect/ui/testing';
import { expect, test } from 'vitest';
import { ApplyTheme, init, Message } from './model';
import { App } from './view';

const initial = init('/');

test('system theme follows preferences until a manual choice overrides it', () =>
  Effect.gen(function* () {
    const s = yield* Story.make(App, { pathname: '/' });
    s.given(initial)
      .send(Message.ChangedSystemTheme({ theme: 'dark' }))
      .expectExact(ApplyTheme.make({ theme: 'dark', persist: false }))
      .resolve(ApplyTheme, Component.noop);
    expect(s.model.theme).toBe('dark');
    expect(s.model.followsSystemTheme).toBe(true);
    s.send(Message.ClickedTheme())
      .expectExact(ApplyTheme.make({ theme: 'light', persist: true }))
      .resolve(ApplyTheme, Component.noop)
      .send(Message.ChangedSystemTheme({ theme: 'dark' }))
      .expectNone();
    expect(s.model.theme).toBe('light');
    expect(s.model.followsSystemTheme).toBe(false);
  }).pipe(Effect.scoped, Effect.runPromise));

test.each([
  { query: 'emacs', tag: 'nixos' },
  { query: 'nextflow', tag: 'emacs' },
])('ignores a stale search response for $query / $tag', ({ query, tag }) =>
  Effect.gen(function* () {
    const current = {
      ...initial,
      searchQuery: 'nextflow',
      searchTag: 'nixos',
      searchStatus: 'loading' as const,
    };
    const results = [
      {
        url: '/posts/example/',
        title: 'Current result',
        excerpt: [{ text: 'Matching text', highlighted: false }],
      },
    ];
    const s = yield* Story.make(App, { pathname: '/' });
    s.given(current).send(
      Message.CompletedSearch({ query, tag, results, total: 1, succeeded: true }),
    );
    expect(s.model).toEqual(current);
    s.send(
      Message.CompletedSearch({
        query: 'nextflow',
        tag: 'nixos',
        results,
        total: 1,
        succeeded: true,
      }),
    );
    expect(s.model.searchStatus).toBe('ready');
    expect(s.model.searchResults).toEqual(results);
    expect(s.model.searchTotal).toBe(1);
  }).pipe(Effect.scoped, Effect.runPromise),
);
