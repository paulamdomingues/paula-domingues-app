import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { FavoritesProvider } from './context/FavoritesContext';
import { NotificationsProvider } from './context/NotificationsContext';
import './index.css';

// 30/11/2026: corrige o relógio/status bar sobrepondo o cabeçalho do app
// (visto no teste do Appetize/TestFlight) — o CSS já reservava o respiro de
// segurança do notch/ilha dinâmica (`env(safe-area-inset-*)` em
// `index.css`), mas só dentro de `@media (display-mode: standalone)`, que
// detecta "instalado como PWA" (atalho na Tela de Início). O WebView nativo
// do Capacitor não reporta esse media feature do mesmo jeito (risco já
// previsto no próprio comentário do `index.css`) — por isso essa classe
// própria, ligada direto pelo Capacitor (`isNativePlatform()`, sem depender
// de media query nenhuma), garante o respiro sempre que o app estiver
// rodando de verdade como app nativo (iOS/Android), sem mexer no
// comportamento do site normal ou do PWA instalado via navegador.
if (Capacitor.isNativePlatform()) {
  document.documentElement.classList.add('capacitor-native');
}

// PWA "instalável" (21/08/2026) — registra o service worker mínimo em
// `public/sw.js`, que é um dos requisitos do Chrome/Android pra oferecer o
// botão "Instalar aplicativo" (ver comentário no próprio arquivo pra
// entender por que ele não faz cache de nada de propósito).
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Falha em registrar não deve quebrar o app — só significa que o
      // site continua funcionando normal, sem a opção de "instalar".
    });
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <FavoritesProvider>
          <NotificationsProvider>
            <App />
          </NotificationsProvider>
        </FavoritesProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);

// 13/09/2026: limpa a marca de "já tentei recarregar uma vez" (ver script no
// topo do <head> em `index.html`) assim que o app conseguir montar de
// verdade — senão essa marca ficaria presa no sessionStorage da aba e uma
// falha de carregamento genuína numa visita futura (mesma aba) não
// conseguiria mais disparar o recarregamento automático.
sessionStorage.removeItem('pd-reload-once-on-load-failure');
