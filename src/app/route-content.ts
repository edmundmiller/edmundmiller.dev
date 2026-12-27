import type { ContentPage } from '../content/types';
import type { ContentItem } from '../data/content.json';
import content from '../generated/index.json';
import { routeFromPath } from './route';

export type Preview = Omit<ContentPage, 'body' | 'headings'> & { hash: string };
type Article = Pick<ContentPage, 'body' | 'headings'>;
const cache = new Map<string, Article>();
const loaders = import.meta.glob<Article>('../generated/bodies/*.json', { import: 'default' });
export let talks: readonly ContentItem[] = [];

export function withBody(preview: Preview): ContentPage {
  const details = cache.get(preview.hash);
  if (!details) throw new Error(`Content not loaded: ${preview.id}`);
  return { ...preview, ...details };
}

async function loadBody({ id, hash }: Preview) {
  if (cache.has(hash)) return;
  const load = loaders[`../generated/bodies/${hash}.json`];
  if (!load) throw new Error(`Missing compiled article: ${id}`);
  cache.set(hash, await load());
}

async function loadTalks() {
  talks = (await import('../data/content.json')).contentData;
}

// Synchronous views need all routes for prerendering, but only the current one for hydration.
if (import.meta.env.SSR) {
  const entries = [...content.posts, ...content.pages];
  await Promise.all([loadTalks(), ...entries.map(loadBody)]);
}

export async function loadRouteContent(pathname: string) {
  const route = routeFromPath(pathname);
  if (route._tag === 'Speaking') return loadTalks();
  if (route._tag !== 'Post' && route._tag !== 'Page') return;
  const preview =
    route._tag === 'Post'
      ? content.posts.find((entry) => entry.id === route.slug)
      : content.pages.find((entry) => entry.id === route.id);
  if (preview) await loadBody(preview);
}
