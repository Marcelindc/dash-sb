import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './robos.css';

createRoot(document.getElementById('raiz')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// PWA: instalar o app Robôs SB no celular (só no site publicado). Service worker próprio, só para /robos/.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/robos/sw.js', { scope: '/robos/' }).catch((erro) => console.warn('Service Worker não registrado:', erro));
  });
}
