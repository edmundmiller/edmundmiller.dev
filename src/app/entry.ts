import { Effect, Layer } from 'effect';
import { HtmlHydrate } from 'effect/ui/html';
import '../styles/global.css';
import '../styles/prose.css';
import '../styles/logo.css';
import { App } from './view';
import { installAnalytics } from './analytics';
import { loadRouteContent } from './route-content';

await loadRouteContent(location.pathname);
const state = JSON.parse(document.getElementById('state')!.textContent!);
HtmlHydrate.hydrate(
  App,
  { pathname: location.pathname },
  document.getElementById('root')!,
  state,
).pipe(Layer.launch, Effect.runFork);
installAnalytics();
