import '@fontsource-variable/newsreader';
import '@fontsource-variable/dm-sans';
import '@fontsource-variable/inter';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import '@fontsource/ibm-plex-mono/600.css';
import '@fontsource-variable/reddit-mono';
import './components/ui/supply-ui.css';
import './index.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { themeAttributes } from './components/ui';
import App, { THEME } from './App';

const attrs = themeAttributes(THEME);
for (const [key, val] of Object.entries(attrs)) {
  document.documentElement.setAttribute(key, val);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
