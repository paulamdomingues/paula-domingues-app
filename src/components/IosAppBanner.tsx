import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';

const APP_STORE_URL = 'https://apps.apple.com/us/app/namoda-paula-domingues/id6840689745';
const DISMISS_KEY = 'pd-ios-app-banner-dismissed-at';
const DISMISS_DAYS = 14;

function isIosDevice() {
  const ua = window.navigator.userAgent;
  const isIphoneOrIpod = /iPhone|iPod/.test(ua);
  // iPad "de verdade" só aparece na UA assim em versões antigas do iPadOS —
  // a partir do iPadOS 13 ele se identifica como "MacIntel" igual um Mac de
  // mesa, então a forma de diferenciar é checando suporte a touch (nenhum
  // Mac de verdade tem `maxTouchPoints > 1`).
  const isIpad = /iPad/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return isIphoneOrIpod || isIpad;
}

/**
 * 08/12/2026 (Amanda): agora que o app oficial já está na App Store, esse
 * aviso aparece SÓ pra quem está acessando pelo navegador/PWA num
 * iPhone/iPad — nunca dentro do app nativo instalado (`Capacitor.
 * isNativePlatform()` já cobre isso, mesmo guard usado em
 * `pushNotifications.ts`). Convida a baixar o app de verdade sem nunca
 * aparecer pra quem já está nele.
 *
 * Fica fora do fluxo normal (não é `fixed`) de propósito — assim nunca
 * disputa espaço com a `BottomNav` (que já é `fixed` lá embaixo); só empurra
 * o conteúdo da página um pouco pra baixo, igual um header a mais.
 *
 * Dispensável: ao fechar, não volta a aparecer por 14 dias (localStorage).
 * Se o localStorage não estiver disponível (aba anônima, por ex.), o aviso
 * só reaparece a cada visita — não quebra nada, só perde a memória do "já
 * vi isso".
 */
export default function IosAppBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (Capacitor.isNativePlatform()) return;
    if (!isIosDevice()) return;

    try {
      const dismissedAt = localStorage.getItem(DISMISS_KEY);
      if (dismissedAt) {
        const elapsedDays = (Date.now() - Number(dismissedAt)) / (1000 * 60 * 60 * 24);
        if (elapsedDays < DISMISS_DAYS) return;
      }
    } catch {
      // localStorage indisponível — mostra o aviso mesmo assim.
    }

    setVisible(true);
  }, []);

  function handleDismiss() {
    setVisible(false);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // ignora — só significa que o aviso pode voltar a aparecer antes dos 14 dias.
    }
  }

  if (!visible) return null;

  return (
    <div className="flex items-center gap-3 border-b-2 border-main-red-500 bg-base-black px-4 py-3 text-base-white">
      <img src="/icons/icon-192.png" alt="" className="h-11 w-11 shrink-0 rounded-[20%]" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] font-semibold leading-tight">Baixe o app oficial da Namoda</p>
        <p className="truncate text-[12px] text-gray-200">Mais rápido e com notificações, direto na App Store</p>
      </div>
      <a
        href={APP_STORE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="shrink-0 rounded-full bg-main-red-500 px-4 py-2 text-[13px] font-semibold text-base-white"
      >
        Abrir
      </a>
      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Fechar aviso"
        className="shrink-0 text-xl leading-none text-gray-300"
      >
        ×
      </button>
    </div>
  );
}
