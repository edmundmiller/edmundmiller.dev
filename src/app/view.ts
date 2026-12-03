import * as stylex from '@stylexjs/stylex';
import { Head } from 'effect/ui';
import { Html, HtmlHead } from 'effect/ui/html';
import { Dialog } from 'effect/ui/kit';
import { menuLinks, siteConfig } from '../site.config';
import { styles as header } from '../components/layout/Header.stylex';
import { styles as search } from '../components/search.stylex';
import { styles as theme } from '../components/theme-toggle.stylex';
import { styles as skip } from '../components/skip-link.stylex';
import { styles as shell } from './shell.stylex';
import {
  Message,
  Site,
  init,
  update,
  subscriptions,
  ReadTheme,
  PageEffects,
  mainRef,
  type Model,
} from './model';
import { pageView, footerView, pageMetadata } from './pages';
import { metadataTags } from './metadata';
import { logoView } from './widgets';
import { searchView } from './search';

export const view = (h: Html.H<Message>, model: Model) => {
  const classes = (...styles: stylex.StyleXStyles[]) => stylex.props(...styles).className ?? '';
  const icon = (path: string, className: string | undefined) =>
    h.svg
      .class(className)
      .attrs({
        'aria-hidden': 'true',
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': '1.5',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      })
      .children(h.path.attr('d', path));
  return h.div
    .id('site-app')
    .class(classes(shell.root))
    .attr('data-ready', String(model.isReady))
    .children(
      h.a.class(classes(skip.link)).attr('href', '#main').children('skip to content'),
      h.header
        .id('main-header')
        .class(classes(header.header))
        .children(
          h.div.class(classes(header.identity)).children(
            h.a
              .class(classes(header.homeLink))
              .attr('href', '/')
              .attr('aria-current', model.pathname === '/' ? 'page' : 'false')
              .children(logoView(h), h.span.class(classes(header.name)).children(siteConfig.title)),
            h.nav
              .class(classes(header.navigation))
              .id('navigation-menu')
              .attr('aria-label', 'Main menu')
              .attr('data-open', String(model.isMenuOpen))
              .children(
                menuLinks.map((link) =>
                  h.a
                    .key(link.path)
                    .class(classes(header.menuLink))
                    .attr('href', link.path)
                    .attr('aria-current', model.pathname === link.path ? 'page' : 'false')
                    .children(link.title),
                ),
              ),
          ),
          h.div.class(classes(search.search)).children(
            Dialog(h, {
              key: 'site-search',
              props: { open: model.isSearchOpen, id: 'site-search-dialog' },
              onEmit: {
                RequestedOpen: () => Message.RequestedSearch(),
                RequestedClose: () => Message.RequestedCloseSearch(),
                Settled: () => undefined,
              },
              view: (dialog) =>
                h.div(
                  // A native opener lets shortcut opens return to the original
                  // focused control instead of the kit's registered trigger.
                  h.button
                    .class(classes(search.openButton))
                    .id('open-search')
                    .attr('type', 'button')
                    .attr('aria-label', 'Search')
                    .attr('aria-haspopup', 'dialog')
                    .attr('aria-expanded', model.isSearchOpen ? 'true' : 'false')
                    .attr('data-goatcounter-event', 'site-search-open')
                    .disabled(!model.isReady)
                    .on('click', Message.RequestedSearch())
                    .children(
                      icon(
                        'M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0M21 21l-6-6',
                        stylex.props(search.searchIcon).className,
                      ),
                    ),
                  dialog.portal(h.div)?.children(
                    dialog.backdrop(h.div.class(classes(search.backdrop))),
                    dialog.viewport(h.div.class(classes(search.viewport))).children(
                      dialog
                        .popup(h.div.class(classes(search.dialog)))
                        .attr('aria-labelledby', 'site-search-title')
                        .children(
                          h.div
                            .class(classes(search.dialogFrame))
                            .children(
                              dialog
                                .close(h.button.class(classes(search.closeButton)))
                                .children('Close'),
                              searchView(model, h),
                            ),
                        ),
                    ),
                  ),
                ),
            }),
          ),
          h.div.class(classes(theme.toggle)).children(
            h.button
              .class(classes(theme.button))
              .attr('type', 'button')
              .attr('role', 'switch')
              .attr('aria-label', 'Dark theme')
              .attr('aria-checked', model.theme === 'dark' ? 'true' : 'false')
              .disabled(!model.isReady)
              .on('click', Message.ClickedTheme())
              .children(
                icon(
                  'M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12M22 12h1M12 2V1M12 23v-1M20 20l-1-1M20 4l-1 1M4 20l1-1M4 4l1 1M1 12h1',
                  stylex.props(theme.icon, theme.sunIcon).className,
                ),
                icon(
                  'M12 3h.393a7.5 7.5 0 0 0 7.92 12.446A9 9 0 1 1 12 3M17 4a2 2 0 0 0 2 2 2 2 0 0 0-2 2 2 2 0 0 0-2-2 2 2 0 0 0 2-2M19 11h2m-1-1v2',
                  stylex.props(theme.icon, theme.moonIcon).className,
                ),
              ),
          ),
          h.button
            .class(classes(header.menuButton))
            .id('toggle-navigation-menu')
            .attr('type', 'button')
            .attr('aria-label', model.isMenuOpen ? 'Close main menu' : 'Open main menu')
            .attr('aria-expanded', model.isMenuOpen ? 'true' : 'false')
            .attr('aria-controls', 'navigation-menu')
            .disabled(!model.isReady)
            .on('click', Message.ClickedMenu())
            .children(
              icon(
                model.isMenuOpen ? 'M6 18L18 6M6 6l12 12' : 'M3.75 9h16.5m-16.5 6.75h16.5',
                stylex.props(header.menuIcon).className,
              ),
            ),
        ),
      h.main.id('main').ref(mainRef).attr('tabindex', '-1').children(pageView(model, h)),
      footerView(h),
    );
};

export const App = Site.make({
  init: ($) =>
    $.set(init($.props.pathname)).run(
      ReadTheme.make(),
      PageEffects.make({ scroll: false, track: false }),
    ),
  update: ($, message) => {
    const next = update($.model, message);
    return $.set(next.model).run(...(next.commands ?? []));
  },
  subscriptions,
  head: ({ model }) => {
    const canonical =
      pageMetadata(model.route).canonical ??
      new URL(model.pathname, 'https://edmundmiller.dev').href;
    return [
      Head.title(`${pageMetadata(model.route).title} | ${siteConfig.title}`),
      HtmlHead.lang(siteConfig.lang),
      HtmlHead.link({ rel: 'canonical', href: canonical }),
      HtmlHead.meta({ property: 'og:url', content: canonical }),
      ...Object.entries(metadataTags(model.pathname)).flatMap(([key, value]) =>
        value === undefined
          ? []
          : [
              HtmlHead.meta({
                ...(key.includes(':') ? { property: key } : { name: key }),
                content: value,
              }),
            ],
      ),
    ];
  },
  view,
});
