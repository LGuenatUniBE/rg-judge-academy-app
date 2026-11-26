import type { Settings } from '../storage/progress';

/** Applies theme + text size. 'auto' follows the iPhone setting (prefers-color-scheme). */
export function applyTheme(s: Pick<Settings, 'theme' | 'fontScale'>) {
  const root = document.documentElement;
  if (s.theme === 'auto') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', s.theme);
  root.style.setProperty('--font-scale', String(s.fontScale || 1));
  const dark = s.theme === 'dark' || (s.theme === 'auto' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#12142b' : '#faf7f2');
}
