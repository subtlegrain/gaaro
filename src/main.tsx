import { render } from 'preact';
import '@fontsource/noto-sans-devanagari/devanagari-400.css';
import '@fontsource/noto-sans-devanagari/devanagari-700.css';
import './styles.css';
import { App } from './ui/app';
import { registerSW } from 'virtual:pwa-register';

render(<App />, document.getElementById('app')!);

try {
  registerSW({ immediate: true });
} catch {
  /* no service worker here (sandboxed iframe, old browser): the app still works online */
}
