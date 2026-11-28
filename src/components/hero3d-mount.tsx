import { createRoot } from 'react-dom/client';
import Hero3D from './Hero3D';

/** Mounts the WebGL hero into `target`; `host` is the hero box used for scroll + visibility. */
export function mountHero3D(target: HTMLElement, host: HTMLElement) {
  const root = createRoot(target);
  root.render(<Hero3D host={host} onReady={() => target.setAttribute('data-ready', '')} />);
  return () => root.unmount();
}
