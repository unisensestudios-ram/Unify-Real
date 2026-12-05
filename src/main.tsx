import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { LanguageProvider } from './i18n/LanguageContext';

// Tier 1 Early Quota Detection for Google Maps JS API (runs before APIProvider loads)
if (typeof window !== 'undefined') {
  const win = window as any;
  const dispatchQuotaExceeded = () => {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  };

  const prevAuthFailure = win.gm_authFailure;
  win.gm_authFailure = () => {
    dispatchQuotaExceeded();
    if (typeof prevAuthFailure === 'function') {
      try {
        prevAuthFailure();
      } catch {}
    }
  };

  const origConsoleError = console.error.bind(console);
  console.error = (...args: unknown[]) => {
    const joined = args
      .map((a) => (typeof a === 'string' ? a : a instanceof Error ? a.message : ''))
      .join(' ');
    if (
      joined.includes('OverQuotaMapError') ||
      joined.includes('QuotaExceededError') ||
      joined.includes('quota exceeded')
    ) {
      dispatchQuotaExceeded();
    }
    origConsoleError(...args);
  };
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LanguageProvider>
      <App />
    </LanguageProvider>
  </StrictMode>,
);
