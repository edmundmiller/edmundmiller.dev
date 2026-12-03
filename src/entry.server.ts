import { Effect } from 'effect';
import { HttpRouter, HttpServerResponse } from 'effect/http';
import { HtmlServer } from 'effect/ui/html';
import { document } from 'virtual:effect/ui/document';
import { App } from './app/view';
import { routeFromPath } from './app/route';

export { prerenderPaths as prerender } from './app/pages';

// Do not normalize URLs: published paths and canonicals retain their slashes.
export default HttpRouter.use((router) =>
  router.add('GET', '*', (request) => {
    const pathname = new URL(request.url, 'https://edmundmiller.dev').pathname;
    return HtmlServer.renderToHtml(App, { pathname }).pipe(
      Effect.map((rendered) =>
        HttpServerResponse.text(document(rendered), {
          contentType: 'text/html',
          status: rendered.failures.length
            ? 500
            : routeFromPath(pathname)._tag === 'NotFound'
              ? 404
              : 200,
        }),
      ),
    );
  }),
);
