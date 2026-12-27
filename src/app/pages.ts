import * as stylex from '@stylexjs/stylex';
import type { View } from 'effect/ui';
import type { Html } from 'effect/ui/html';
import content from '../generated/index.json';
import { talks, withBody, type Preview } from './route-content';
import type { ContentNode, ContentPage } from '../content/types';
import type { SiteMeta } from '../types';
import { menuLinks, siteConfig } from '../site.config';
import { getFormattedDate } from '../utils/date';
import { createAuthorInfo } from '../utils/github';
import { generateToc, type TocItem } from '../utils/generate-toc';
import landscape from '../assets/illustrations/sequence-landscape.webp?url';
import fieldNotes from '../assets/illustrations/field-notes.webp?url';
import { styles as home } from '../pages/_index.stylex';
import { styles as listing } from '../pages/posts/_posts.stylex';
import { styles as tagPage } from '../pages/tags/[tag]/_tag-posts.stylex';
import { styles as tagsStyle } from '../pages/tags/_index.stylex';
import { styles as preview } from '../components/blog/post-preview.stylex';
import { styles as paginator } from '../components/paginator.stylex';
import { styles as blog } from '../layouts/blog-post.stylex';
import { styles as about } from '../layouts/about.stylex';
import { styles as hero } from '../components/blog/hero.stylex';
import { styles as authorStyle } from '../components/author.stylex';
import { styles as toc } from '../components/blog/toc.stylex';
import { styles as tocHeading } from '../components/blog/toc-heading.stylex';
import { styles as callout } from '../components/admonition.stylex';
import { styles as footer } from '../components/layout/footer.stylex';
import { styles as speaking } from '../pages/_speaking.stylex';
import { styles as missing } from '../pages/_404.stylex';
import { styles as social } from '../components/social-list.stylex';
import { Message, type Model } from './model';
import type { Route } from './route';
import { cadenceView } from './widgets';
import { calloutPaths, socialPaths } from './page-icons';
import { styles as contentStyles } from './content.stylex';

type Child = View.Content<Message> | string;
type Styles = (stylex.CompiledStyles | boolean | null | undefined)[];

const { posts: allPosts, pages }: { posts: Preview[]; pages: Preview[] } = content;
const posts = allPosts
  .filter((post) => !import.meta.env.PROD || !post.draft)
  .sort(
    (a, b) =>
      new Date(b.updatedDate ?? b.publishDate ?? 0).valueOf() -
      new Date(a.updatedDate ?? a.publishDate ?? 0).valueOf(),
  );
const tags = [...new Set(posts.flatMap((post) => post.tags))];
const tagged = (tag: string) => posts.filter((post) => post.tags.includes(tag));
const paginationPath = (base: string, page: number) => `${base}${page === 1 ? '' : `${page}/`}`;
const paths = (base: string, count: number) =>
  Array.from({ length: Math.max(1, Math.ceil(count / 10)) }, (_, i) => paginationPath(base, i + 1));
export const prerenderPaths: readonly string[] = [
  '/',
  '/tags/',
  '/speaking/',
  ...pages.map((page) => `/${page.id}/`),
  ...paths('/posts/', posts.length),
  ...posts.map((post) => `/posts/${post.id}/`),
  ...tags.flatMap((tag) => paths(`/tags/${tag}/`, tagged(tag).length)),
  '/404.html',
];

const notFoundMeta: SiteMeta = {
  title: 'Oops! You found a missing page!',
  description:
    'This page was not found. Use the site navigation to find Edmund Miller posts, talks, and bioinformatics notes.',
  robots: 'noindex, follow',
};
export function pageMetadata(route: Route): SiteMeta {
  switch (route._tag) {
    case 'Home':
      return {
        title: 'Bioinformatics Engineer — Nextflow & nf-core',
        description: siteConfig.description,
      };
    case 'Posts':
      return {
        title: 'Posts',
        description:
          'Posts by Edmund Miller about bioinformatics, genomics, Nextflow, nf-core, software engineering, Nix, Emacs, and reproducible workflows.',
      };
    case 'Tags':
      return {
        title: 'All Tags',
        description: "A list of all the topics I've written about in my posts",
      };
    case 'Tag':
      return {
        title: `Tag: ${route.tag}`,
        description: `View all posts with the tag - ${route.tag}`,
      };
    case 'Speaking':
      return {
        title: 'Speaking',
        description:
          'Conference talks by Edmund Miller about bioinformatics, nf-core, Nextflow, functional genomics, and reproducible scientific workflows.',
      };
    case 'Post':
    case 'Page': {
      const page =
        route._tag === 'Post'
          ? posts.find((p) => p.id === route.slug)
          : pages.find((p) => p.id === route.id);
      if (!page) return notFoundMeta;
      const article = route._tag === 'Post' || page.id === 'admonitions-demo';
      const articleDate = page.updatedDate ?? page.publishDate;
      return {
        title: page.title,
        description: page.description,
        ...(page.canonical ? { canonical: page.canonical } : {}),
        ...(page.robots ? { robots: page.robots } : {}),
        ...(article
          ? {
              ogImage: page.ogImage ?? `/og-image/${page.id}.png`,
              ...(articleDate ? { articleDate } : {}),
              author: page.author,
            }
          : {}),
      };
    }
    case 'NotFound':
      return notFoundMeta;
  }
}

export function footerView(h: Html.H<Message>): View.Content<Message> {
  const c = (...s: Styles) => stylex.props(...s).className ?? '';
  return h.footer.class(c(footer.footer)).children([
    h.img
      .class(c(footer.illustration))
      .attr('src', fieldNotes)
      .attr('alt', '')
      .attr('loading', 'lazy'),
    h.div
      .class(c(footer.copyright))
      .children([
        `© ${siteConfig.author} ${new Date().getFullYear()}.`,
        h.span.class(c(footer.credit)).children([' Effect UI · Cactus']),
      ]),
    h.nav
      .class(c(footer.navigation))
      .attr('aria-label', 'More on this site')
      .children(
        menuLinks.map((link) =>
          h.a.class(c(footer.navigationLink)).attr('href', link.path).children([link.title]),
        ),
      ),
  ]);
}

export function pageView(model: Model, h: Html.H<Message>): View.Content<Message> {
  const c = (...s: Styles) => stylex.props(...s).className ?? '';
  const semantic = (name: string, ...s: Styles) => `${name} ${stylex.props(...s).className ?? ''}`;
  const lineIcon = (path: string, style: stylex.CompiledStyles) =>
    h.svg
      .class(c(style))
      .attr('viewBox', '0 0 24 24')
      .attr('aria-hidden', 'true')
      .attr('fill', 'none')
      .attr('stroke', 'currentColor')
      .attr('stroke-width', '1.5')
      .attr('stroke-linecap', 'round')
      .attr('stroke-linejoin', 'round')
      .children([h.path.attr('d', path)]);
  const tagIcon = (style: stylex.CompiledStyles) =>
    lineIcon(
      'M7.859 6H5.025A2.025 2.025 0 0 0 3 8.025v2.834c0 .537 .213 1.052 .593 1.432l6.116 6.116a2.025 2.025 0 0 0 2.864 0l2.834-2.834a2.025 2.025 0 0 0 0-2.864L9.29 6.593A2.025 2.025 0 0 0 7.859 6M17.573 18.407l2.834-2.834a2.025 2.025 0 0 0 0-2.864L13.29 5.593M6 9h-.01',
      style,
    );
  const icon = (path: string, style: stylex.CompiledStyles) =>
    h.svg
      .class(c(style))
      .attr('viewBox', '0 0 24 24')
      .attr('fill', 'currentColor')
      .attr('aria-hidden', 'true')
      .children([h.path.attr('d', path)]);
  const date = (value: string, long = false) =>
    h.time
      .attr('datetime', value)
      .children([getFormattedDate(value, long ? { month: 'long' } : undefined)]);
  const codeText = (body: readonly ContentNode[]): string =>
    body
      .map((node) =>
        node.type === 'text'
          ? node.value
          : codeText(node.children) +
            (node.type === 'element' && node.attributes.class?.split(' ').includes('ec-line')
              ? '\n'
              : ''),
      )
      .join('');
  const nodes = (body: readonly ContentNode[], path = ''): Child[] =>
    body.map((node, index): Child => {
      if (node.type === 'text') return node.value;
      const nodePath = `${path}.${index}`;
      if (node.type === 'element') {
        const pre =
          node.tag === 'figure'
            ? node.children.find((child) => child.type === 'element' && child.tag === 'pre')
            : undefined;
        const id = `${model.pathname}:${nodePath}`;
        return h
          .el(node.tag)
          .key(String(index))
          .attrs(node.attributes)
          .children([
            ...nodes(node.children, nodePath),
            ...(pre
              ? [
                  h.button
                    .class(c(contentStyles.copy))
                    .attr('type', 'button')
                    .attr('aria-label', 'Copy code')
                    .disabled(!model.isReady)
                    .on('click', Message.ClickedCopyCode({ id, text: codeText([pre]) }))
                    .children([
                      model.copiedCode?.id === id
                        ? model.copiedCode.succeeded
                          ? 'Copied'
                          : 'Copy failed'
                        : 'Copy code',
                    ]),
                ]
              : []),
          ]);
      }
      const expanded =
        !model.isReady || !node.collapsible || (model.callouts[node.id] ?? !node.collapsed);
      const title = node.title || node.kind.charAt(0).toUpperCase() + node.kind.slice(1);
      return h.div
        .class(c(callout.container, callout[`${node.kind}Container`]))
        .attr('data-type', node.kind)
        .children([
          h.div.class(c(callout.header)).children([
            h.div
              .class(c(callout.icon, callout[`${node.kind}Icon`]))
              .children([icon(calloutPaths[node.kind], callout.iconGraphic)]),
            h.div.class(c(callout.body)).children([
              node.collapsible
                ? h.button
                    .class(c(callout.toggle, callout[`${node.kind}Title`]))
                    .attr('type', 'button')
                    .attr('aria-expanded', expanded ? 'true' : 'false')
                    .attr('aria-controls', node.id)
                    .disabled(!model.isReady)
                    .on('click', Message.ClickedCallout({ id: node.id, expanded: !expanded }))
                    .children([
                      title,
                      h.svg
                        .class(c(callout.chevron))
                        .attr('data-expanded', String(expanded))
                        .attr('viewBox', '0 0 24 24')
                        .attr('aria-hidden', 'true')
                        .children([
                          h.path
                            .attr('d', 'm6 9 6 6 6-6')
                            .attr('fill', 'none')
                            .attr('stroke', 'currentColor'),
                        ]),
                    ])
                : h.div
                    .class(c(callout.staticTitle, callout[`${node.kind}Title`]))
                    .children([title]),
              h.div
                .id(node.id)
                .class(c(callout.content, node.collapsible && callout.contentCollapsible))
                .attr('data-expanded', String(expanded))
                .children([h.div.class('prose').children(nodes(node.children, nodePath))]),
            ]),
          ]),
        ]);
    });
  const postPreview = (post: Preview, heading = true) => [
    h.time
      .class(semantic('dt-published', preview.date))
      .attr('datetime', post.updatedDate ?? post.publishDate ?? '')
      .children([getFormattedDate(post.updatedDate ?? post.publishDate ?? '')]),
    h
      .el(heading ? 'h2' : 'div')
      .key(String(post.id))
      .children([
        ...(post.draft ? [h.span.class(c(preview.draft)).children(['(Draft) '])] : []),
        h.a
          .class(semantic('p-name', preview.titleLink))
          .attr('href', `/posts/${post.id}/`)
          .children([post.title]),
      ]),
    h.q.class(semantic('p-summary', preview.description)).children([post.description]),
  ];
  const pagination = (base: string, page: number, count: number, isTag: boolean) =>
    h.nav
      .class(c(paginator.navigation))
      .attr('aria-label', 'Pagination')
      .children([
        ...(page > 1
          ? [
              h.a
                .class(c(paginator.previousLink))
                .attr('href', paginationPath(base, page - 1))
                .children([`← Previous ${isTag ? 'Tags' : 'Posts'}`]),
            ]
          : []),
        ...(page * 10 < count
          ? [
              h.a
                .class(c(paginator.nextLink))
                .attr('href', paginationPath(base, page + 1))
                .children([`Next ${isTag ? 'Tags' : 'Posts'} →`]),
            ]
          : []),
      ]);
  const tocItem = (item: TocItem): View.Content<Message> =>
    h.li.class(c(item.depth > 2 && tocHeading.childItem)).children([
      h.a
        .class(
          c(tocHeading.anchor, item.depth > 2 ? tocHeading.childAnchor : tocHeading.sectionAnchor),
        )
        .attr('href', `#${item.slug}`)
        .attr('aria-label', `Scroll to section: ${item.text}`)
        .children([h.span.class(c(tocHeading.marker)).children(['#']), item.text]),
      ...(item.children.length ? [h.ul.children(item.children.map(tocItem))] : []),
    ]);
  const article = (page: ContentPage, isPost: boolean): View.Content<Message> => {
    const headings = isPost ? generateToc(page.headings) : [];
    return h.div.children([
      h.div.class(c(blog.shell)).children([
        ...(headings.length
          ? [
              h.aside
                .class(c(toc.navigation))
                .children([
                  h.h2.class(c(toc.heading)).children(['Table of Contents']),
                  h.ul.class(c(toc.sectionList)).children(headings.map(tocItem)),
                ]),
            ]
          : []),
        h.article
          .class(semantic('h-entry', blog.article))
          .attr('data-pagefind-body', '')
          .children([
            h.div.id('blog-hero').children([
              ...(page.coverImage
                ? [
                    h.div
                      .class(c(hero.cover))
                      .children([
                        h.img
                          .class(c(hero.coverImage))
                          .attr('src', page.coverImage.src)
                          .attr('alt', page.coverImage.alt)
                          .attr('width', String(page.coverImage.width))
                          .attr('height', String(page.coverImage.height)),
                      ]),
                  ]
                : []),
              h.h1.class(semantic('p-name', hero.title)).children([page.title]),
              h.div
                .class(c(hero.metaRow))
                .children([
                  h.p
                    .class(c(hero.published))
                    .children([
                      ...(page.publishDate ? [date(page.publishDate, true)] : []),
                      ...(isPost ? [` / ${page.readingTime}`] : []),
                    ]),
                  ...(page.updatedDate
                    ? [
                        h.span
                          .class(c(hero.updated))
                          .children(['Last Updated: ', date(page.updatedDate, true)]),
                      ]
                    : []),
                ]),
              ...(page.author.length
                ? [
                    h.div.class(c(hero.authors)).children([
                      lineIcon(
                        'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M16 7a4 4 0 1 0-8 0 4 4 0 0 0 8 0',
                        hero.authorIcon,
                      ),
                      h.span
                        .class(c(hero.authorLabel))
                        .children([page.author.length === 1 ? 'Author:' : 'Authors:']),
                      h.div.class(c(hero.authorList)).children(
                        page.author.map((username, i) => {
                          const author = createAuthorInfo(username);
                          return h.div.class(c(hero.authorItem)).children([
                            h.div.class(c(authorStyle.author)).children([
                              h.a
                                .class(c(authorStyle.profileLink, authorStyle.textSmall))
                                .attr('href', author.githubUrl)
                                .attr('target', '_blank')
                                .attr('rel', 'noopener noreferrer')
                                .children([`@${username}`]),
                              ...(author.displayName !== username
                                ? [
                                    h.span
                                      .class(c(authorStyle.displayName, authorStyle.textSmall))
                                      .children([`(${author.displayName})`]),
                                  ]
                                : []),
                            ]),
                            ...(i < page.author.length - 1
                              ? [
                                  h.span
                                    .class(c(hero.conjunction))
                                    .children([
                                      page.author.length === 2
                                        ? 'and'
                                        : i === page.author.length - 2
                                          ? ', and'
                                          : ',',
                                    ]),
                                ]
                              : []),
                          ]);
                        }),
                      ),
                    ]),
                  ]
                : []),
              ...(page.canonical
                ? [
                    h.div.class(c(hero.canonical)).children([
                      lineIcon(
                        'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71',
                        hero.authorIcon,
                      ),
                      h.span.class(c(hero.canonicalText)).children([
                        'Originally published at: ',
                        h.a
                          .class(c(hero.cactusLink))
                          .attr('href', page.canonical)
                          .attr('target', '_blank')
                          .attr('rel', 'noopener noreferrer')
                          .children([new URL(page.canonical).hostname]),
                      ]),
                    ]),
                  ]
                : []),
              ...(page.tags.length
                ? [
                    h.div
                      .class(c(hero.tags))
                      .children([
                        tagIcon(hero.tagIcon),
                        ...page.tags.flatMap((tag, i) => [
                          h.a
                            .class(semantic('p-category', hero.tagLink))
                            .attr('href', `/tags/${tag}/`)
                            .attr('data-pagefind-filter', 'tag')
                            .children([tag]),
                          ...(i < page.tags.length - 1 ? [', '] : []),
                        ]),
                      ]),
                  ]
                : []),
            ]),
            h.div
              .class(`prose ${stylex.props(blog.prose).className ?? ''}`)
              .children([h.div.class('e-content').children(nodes(page.body))]),
          ]),
      ]),
      h.button
        .class(c(blog.backToTop))
        .id('to-top-btn')
        .attr('data-show', String(!model.isHeroVisible))
        .attr('aria-label', 'Back to Top')
        .attr('type', 'button')
        .disabled(!model.isReady)
        .on('click', Message.RequestedScrollTop())
        .children([icon('m4.5 15.75 7.5-7.5 7.5 7.5-1.5 1.5-6-6-6 6z', blog.backToTopIcon)]),
    ]);
  };
  const route = model.route;
  switch (route._tag) {
    case 'Home': {
      const years = new Map<string, number>();
      posts.forEach((post) => {
        const year = String(new Date(post.publishDate ?? '').getFullYear());
        years.set(year, (years.get(year) ?? 0) + 1);
      });
      return h.div.children([
        h.section.children([
          h.h1
            .class(c(home.introductionTitle))
            .children(['Bioinformatics engineer working on Nextflow & nf-core']),
          h.p
            .class(c(home.introductionParagraph))
            .children([
              "Hello — I'm ",
              h.a
                .attr('href', 'https://edmundmiller.dev/')
                .class('h-card')
                .attr('rel', 'me')
                .children(['Edmund Miller']),
              ", a Bioinformatics Engineer at Seqera and nf-core core team member. I earned a PhD in Molecular and Cell Biology (functional genomics) at UT Dallas. I got into bioinformatics after realizing I didn't have golden hands at the bench during undergrad.",
            ]),
          h.p
            .class(c(home.introductionParagraph))
            .children([
              'That taste of programming got me dabbling in writing smart contracts and web apps. Through my research experience I acquired a taste for processing data with reproducible, high-throughput workflows.',
            ]),
          h.p
            .class(c(home.introductionClosing))
            .children([
              'I saw the light in March 2020 when I found ',
              h.a.attr('href', 'https://nf-co.re/').children(['nf-core']),
              ' and tossed aside the reptilian workflow manager for ',
              h.a.attr('href', 'https://www.nextflow.io/').children(['Nextflow']),
              ". I love a good crossover episode of technologies and I'm always trying to push the envelope.",
            ]),
          socialView(h),
        ]),
        h.img
          .class(c(home.illustration))
          .attr('src', landscape)
          .attr(
            'alt',
            'Colorful genomic reads and coverage peaks becoming Texas hills and a limestone creek.',
          ),
        h.section
          .class(c(home.startHere))
          .attr('aria-labelledby', 'start-here')
          .children([
            h.h2.class(c(home.sectionTitle)).id('start-here').children(['Start here']),
            h.p
              .class(c(home.startHereDescription))
              .children([
                "If you're here for bioinformatics tooling, reproducible workflows, or Emacs-shaped developer ergonomics, these are the best next steps.",
              ]),
            h.div.class(c(home.startHereLinks)).children(
              (
                [
                  ['posts', 'Read the technical posts'],
                  ['speaking', 'See conference talks'],
                  ['about', "Learn what I'm working on"],
                ] as const
              ).map(([id, text]) =>
                h.a
                  .class(c(home.cactusLink))
                  .attr('href', `/${id}/`)
                  .attr('data-goatcounter-event', `home-start-${id}`)
                  .children([text]),
              ),
            ),
          ]),
        h.section
          .class(c(home.posts))
          .attr('aria-label', 'Blog post list')
          .children([
            h.h2.class(c(home.sectionTitle)).children(['Posts']),
            h.figure.class(c(home.cadence)).children([
              h.figcaption
                .class(c(home.cadenceCaption))
                .children(['Writing cadence · posts per year']),
              cadenceView(
                [...years]
                  .map(([year, count]) => ({ year, posts: count }))
                  .sort((a, b) => a.year.localeCompare(b.year)),
                model.chartYear,
                h,
              ),
            ]),
            h.ul
              .class(c(home.postList))
              .children(
                posts
                  .slice(0, 10)
                  .map((post) => h.li.class(c(home.post)).children(postPreview(post, false))),
              ),
            h.a
              .class(c(home.cactusLink, home.allPostsLink))
              .attr('href', '/posts/')
              .children(['View all posts ', h.span.attr('aria-hidden', 'true').children(['→'])]),
          ]),
        h.section.class(c(home.openringSpacing)).children([]),
      ]);
    }
    case 'Posts':
    case 'Tag': {
      const isTag = route._tag === 'Tag';
      const data = isTag ? tagged(route.tag) : posts;
      const base = isTag ? `/tags/${route.tag}/` : '/posts/';
      if (
        !Number.isInteger(route.page) ||
        route.page < 1 ||
        route.page > Math.max(1, Math.ceil(data.length / 10)) ||
        (isTag && !tags.includes(route.tag))
      )
        break;
      const list = h.section
        .attr('aria-label', 'Blog post list')
        .class('h-feed')
        .children([
          h.ul
            .class(c(isTag ? tagPage.postList : listing.postList))
            .children(
              data
                .slice((route.page - 1) * 10, route.page * 10)
                .map((post) =>
                  h.li.class(c(isTag ? tagPage.post : listing.post)).children(postPreview(post)),
                ),
            ),
          pagination(base, route.page, data.length, isTag),
        ]);
      return h.div.children([
        h.h1
          .class(c(isTag ? tagPage.pageTitle : listing.pageTitle))
          .children(
            isTag
              ? [
                  h.a.class(c(tagPage.tagsLink)).attr('href', '/tags/').children(['Tags']),
                  h.span.class(c(tagPage.separator)).children(['→']),
                  h.span.class(c(tagPage.tagName)).children([`#${route.tag}`]),
                ]
              : ['Posts'],
          ),
        isTag
          ? list
          : h.div
              .class(c(listing.pageGrid))
              .children([
                list,
                h.aside.children([
                  h.h2
                    .class(c(listing.sidebarHeading))
                    .children([tagIcon(listing.tagIcon), 'Tags']),
                  h.ul
                    .class(c(listing.tagList))
                    .children(
                      tags.map((tag) =>
                        h.li.children([
                          h.a
                            .class(c(listing.tagLink))
                            .attr('href', `/tags/${tag}/`)
                            .attr('aria-label', `View all posts with the tag: ${tag}`)
                            .children([tag]),
                        ]),
                      ),
                    ),
                  h.span
                    .class(c(listing.allTags))
                    .children([
                      h.a
                        .class(c(listing.allTagsLink))
                        .attr('href', '/tags/')
                        .children(['View all →']),
                    ]),
                ]),
              ]),
      ]);
    }
    case 'Tags':
      return h.div.children([
        h.h1.class(c(tagsStyle.pageTitle)).children(['Tags']),
        h.ul.class(c(tagsStyle.tagList)).children(
          [...tags]
            .sort((a, b) => tagged(b).length - tagged(a).length)
            .map((tag) =>
              h.li.class(c(tagsStyle.tag)).children([
                h.a
                  .class(c(tagsStyle.tagLink))
                  .attr('href', `/tags/${tag}/`)
                  .attr('title', `View posts with the tag: ${tag}`)
                  .children([`#${tag}`]),
                h.span
                  .class(c(tagsStyle.count))
                  .children([`- ${tagged(tag).length} Post${tagged(tag).length > 1 ? 's' : ''}`]),
              ]),
            ),
        ),
      ]);
    case 'Post': {
      const post = posts.find((p) => p.id === route.slug);
      if (post) return article(withBody(post), true);
      break;
    }
    case 'Page': {
      const page = pages.find((p) => p.id === route.id);
      if (page)
        return page.id === 'admonitions-demo'
          ? article(withBody(page), false)
          : h.div
              .class(c(about.content))
              .children([
                h.div
                  .class(`prose ${stylex.props(about.prose).className ?? ''}`)
                  .children(nodes(withBody(page).body)),
              ]);
      break;
    }
    case 'Speaking':
      return h.div.class(c(speaking.page)).children([
        h.div.class(c(speaking.content)).children([
          h.div.children([
            h.h1.class(c(speaking.pageTitle)).children(['My Conference Talks']),
            h.p
              .class(c(speaking.introduction))
              .children(["A collection of talks I've given at various conferences."]),
          ]),
          h.section
            .attr('aria-label', 'Talk list')
            .class('h-feed')
            .children([
              h.div.class(c(speaking.talkList)).children(
                [...talks]
                  .sort((a, b) => new Date(b.date).valueOf() - new Date(a.date).valueOf())
                  .map((talk) =>
                    h.div.class(c(speaking.talk)).children([
                      h.div.class(c(speaking.talkMeta)).children([
                        h.time
                          .class(c(speaking.metadata))
                          .attr('datetime', talk.date)
                          .children([getFormattedDate(talk.date)]),
                        ...(talk.videoHref
                          ? [
                              h.a
                                .class(c(speaking.videoLink))
                                .attr('href', talk.videoHref)
                                .children(['Watch Video']),
                            ]
                          : []),
                      ]),
                      h.div
                        .class(c(speaking.talkContent))
                        .children([
                          h.h2
                            .class(c(speaking.talkTitle, !talk.href && speaking.talkTitleText))
                            .children(
                              talk.href
                                ? [
                                    h.a
                                      .class(c(speaking.talkTitleLink))
                                      .attr('href', talk.href)
                                      .children([talk.title]),
                                  ]
                                : [talk.title],
                            ),
                          h.p
                            .class(c(speaking.event))
                            .children([`${talk.event}, ${talk.location}`]),
                          ...(talk.desc
                            ? [h.p.class(c(speaking.description)).children([talk.desc])]
                            : []),
                        ]),
                    ]),
                  ),
              ),
            ]),
        ]),
      ]);
    case 'NotFound':
      break;
  }
  return h.div.children([
    h.h1.class(c(missing.pageTitle)).children(['404 | Oops something went wrong']),
    h.p.class(c(missing.guidance)).children(['Please use the navigation to find your way back']),
    h.div
      .class(c(missing.imageContainer))
      .children([
        h.img
          .attr('src', 'https://libraryofjuggling.com/JugglingGifs/3balltricks/bostonmess.gif')
          .attr('alt', 'A juggler doing the boston mess pattern')
          .attr('loading', 'eager'),
      ]),
  ]);
}

function socialView(h: Html.H<Message>): View.Content<Message> {
  const c = (...s: Styles) => stylex.props(...s).className ?? '';
  const links = [
    ['GitHub', 'https://github.com/edmundmiller', true],
    ['Mastodon', 'https://genomic.social/@emiller', true],
    ['Matrix', 'https://matrix.to/#/@emiller:beeper.com', false],
    ['Discord', 'https://discordapp.com/users/EdmundM', false],
    ['email', 'mailto:hello@edmundmiller.dev', true],
  ] as const;
  return h.div.class(c(social.socialList)).children([
    h.p.children(['Find me on']),
    h.ul.class(c(social.links)).children(
      links.map(([name, url, me]) =>
        h.li.class(c(social.item)).children([
          h.a
            .class(c(social.link))
            .attr('href', url)
            .attr('target', '_blank')
            .attr('rel', `noopener noreferrer ${me ? 'me authn' : ''}`)
            .attr('data-goatcounter-event', `social-${name.toLowerCase()}`)
            .children([
              h.svg
                .class(c(social.icon))
                .attr('viewBox', '0 0 24 24')
                .attr('aria-hidden', 'true')
                .children([h.path.attr('fill', 'currentColor').attr('d', socialPaths[name])]),
              h.span.class(c(social.accessibleLabel)).children([name]),
            ]),
        ]),
      ),
    ),
  ]);
}
