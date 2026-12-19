import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import '@fontsource/barlow-condensed/latin-800.css';
import { WatchProvider } from './hooks/useWatch.tsx';
import './styles/base.css';
import './styles/navigation.css';
import './styles/scores.css';
import './styles/dashboard.css';
import './styles/details.css';
import './styles/research.css';
import './styles/mobile.css';
import './styles/tables.css';
import './styles/profile.css';
import './styles/games.css';
import './styles/analysis.css';
import App from './App.tsx';

createRoot(document.getElementById('root')!).render(
  <WatchProvider>
    <App />
  </WatchProvider>,
);
