import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { registerSW } from 'virtual:pwa-register';

// Offline: the service worker precaches the app shell, the content bundle and the pdf.js worker.
// New versions install in the background and activate on next launch (progress lives in IndexedDB, untouched).
registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
