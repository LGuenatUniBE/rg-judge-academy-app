import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/jost/latin-400.css';
import '@fontsource/jost/latin-500.css';
import '@fontsource/jost/latin-600.css';
import '@fontsource/cormorant-garamond/latin-600.css';
import '@fontsource/cormorant-garamond/latin-700.css';
import '@fontsource/cormorant-garamond/latin-600-italic.css';
import './index.css';
import App from './App';
import { registerSW } from 'virtual:pwa-register';

// Offline: the service worker precaches the app shell, the content bundle and the pdf.js worker.
// New versions install in the background and the page reloads itself once they are active
// (progress lives in IndexedDB, untouched). An installed iPhone app is often resumed rather than relaunched,
// so we also look for an update each time the app comes back to the foreground, and every hour.
registerSW({
  immediate: true,
  onRegisteredSW(_url, reg) {
    if (!reg) return;
    const check = () => { if (navigator.onLine) reg.update().catch(() => {}); };
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
    setInterval(check, 60 * 60 * 1000);
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
