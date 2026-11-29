import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { refreshStreams } from './data/countries.ts';
import { I18nProvider } from './i18n/I18nContext.tsx';
import './styles.css';

// Pick up the newest video IDs before the first render; on failure or timeout the bundled list is used.
refreshStreams().finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <I18nProvider>
        <App />
      </I18nProvider>
    </StrictMode>,
  );
});
