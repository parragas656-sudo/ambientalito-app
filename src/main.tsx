import { applyTema, loadTema } from "./lib/tema";
import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import '@fontsource-variable/figtree';
import './index.css';
import {setupAutoUpdate} from './lib/autoUpdate';

setupAutoUpdate();

applyTema(loadTema(), false);
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
