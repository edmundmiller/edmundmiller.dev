import { Effect } from 'effect';
import { Component } from 'effect/ui';
import { HtmlLocator as L, HtmlScene } from 'effect/ui/html/testing';
import { Story } from 'effect/ui/testing';
import { Dialog, DialogEvents } from 'effect/ui/kit';
import { expect, test } from 'vitest';
import { ApplyTheme, init, Message, PageEffects } from './model';
import { Route } from './route';
import { App } from './view';
import { MountLogo } from './widgets';

const pathname = '/posts/seqera-containers-part-1/';
const initial = { ...init(pathname), isReady: true };

test('menu and search controls coordinate opening, closing, and query preservation', () =>
  Effect.gen(function* () {
    const s = yield* HtmlScene.make(App, { pathname });
    s.given({ ...initial, searchQuery: 'nextflow' })
      .expectMount(MountLogo())
      .click(L.role('button', { name: 'Open main menu' }))
      .expect(L.role('button', { name: 'Close main menu' }))
      .toHaveAttribute('aria-expanded', 'true')
      .fireDocument('keydown', { key: 'Escape' })
      .expect(L.role('button', { name: 'Open main menu' }))
      .toHaveAttribute('aria-expanded', 'false')
      .expectNone()
      .click(L.role('button', { name: 'Open main menu' }))
      .click(L.role('button', { name: 'Search' }))
      .expect(L.role('button', { name: 'Open main menu' }))
      .toHaveAttribute('aria-expanded', 'false')
      .expect(L.role('searchbox', { name: 'Search' }))
      .toHaveValue('nextflow')
      .childEmit(Dialog, 'site-search', DialogEvents.RequestedClose({ reason: 'close-press' }))
      .expect(L.role('searchbox', { name: 'Search' }))
      .toBeAbsent()
      .click(L.role('button', { name: 'Search' }))
      .expect(L.role('searchbox', { name: 'Search' }))
      .toHaveValue('nextflow')
      .childEmit(Dialog, 'site-search', DialogEvents.RequestedClose({ reason: 'escape-key' }))
      .expect(L.role('searchbox', { name: 'Search' }))
      .toBeAbsent();
  }).pipe(Effect.scoped, Effect.runPromise));

test('callouts survive shell changes and same-page navigation but reset on leaving the page', () =>
  Effect.gen(function* () {
    const s = yield* Story.make(App, { pathname });
    s.given(initial).send(Message.ClickedCallout({ id: 'timeline', expanded: false }));
    s.send(Message.ClickedTheme()).resolve(ApplyTheme, Component.noop);
    expect(s.model.callouts.timeline).toBe(false);
    s.send(Message.ChangedUrl({ pathname }))
      .expectExact(PageEffects.make({ scroll: false, track: false }))
      .resolve(PageEffects, Component.noop);
    expect(s.model.callouts.timeline).toBe(false);
    s.send(Message.ClickedMenu())
      .send(Message.ChangedUrl({ pathname: '/about/' }))
      .expectExact(PageEffects.make({ scroll: false, track: true }))
      .resolve(PageEffects, Component.noop);
    expect(s.model.route).toEqual(Route.Page({ id: 'about' }));
    expect(s.model.isMenuOpen).toBe(false);
    expect(s.model.theme).toBe('dark');
    s.send(Message.RequestedSearch())
      .send(Message.ChangedUrl({ pathname }))
      .expectExact(PageEffects.make({ scroll: false, track: true }))
      .resolve(PageEffects, Component.noop);
    expect(s.model.isSearchOpen).toBe(false);
    expect(s.model.callouts).toEqual({});
    s.send(Message.PressedEscape()).expectNone();
  }).pipe(Effect.scoped, Effect.runPromise));
