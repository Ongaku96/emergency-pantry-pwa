import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { registerSW } from 'virtual:pwa-register';

// Register PWA Service Worker for offline caching and Web Push
registerSW({
  immediate: true,
  onNeedRefresh() {
    console.log('Sentinel Pantry update ready.');
  },
  onOfflineReady() {
    console.log('Sentinel Pantry offline cache primed.');
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
