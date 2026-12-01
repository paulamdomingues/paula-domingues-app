import { supabase } from './supabaseClient';

/**
 * Bunny Stream (vídeos dos Stories) — diferente do `bunnyStorage.ts` (que é
 * pra Pull Zone de imagem/CDN direta). O Library ID NÃO é segredo (ele
 * aparece publicamente em qualquer URL de embed), então pode ficar aqui,
 * hardcoded, sem problema — quem é secreto de verdade é a AccessKey da API,
 * que mora só no servidor (Edge Function `bunny-video-upload`, secret
 * `BUNNY_STREAM_API_KEY`).
 */
export const BUNNY_STREAM_LIBRARY_ID = '732490';

/**
 * Detecta iOS (iPhone/iPad/iPod — inclui iPadOS 13+, que se identifica como
 * "Macintosh" no user agent mas tem tela sensível ao toque) só pra decidir
 * se o embed precisa forçar `muted=true` — ver comentário em
 * `getBunnyEmbedUrl` logo abaixo. `typeof navigator === 'undefined'` é só
 * defensivo (mesmo padrão do `typeof window` em `ensurePlayerJsLoaded`
 * abaixo); esse app é só client-side, então na prática sempre roda no
 * navegador de verdade.
 */
function isIOSDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

/**
 * Monta a URL de embed (iframe) de um vídeo da Bunny Stream a partir do
 * `videoId` (guid) salvo em `stories.video_path`. `null`/`undefined` →
 * `null`, pra tela mostrar o estado de "vídeo ainda não disponível".
 *
 * BUG corrigido em 05/09/2026 (Amanda, relatado só no iPhone/Safari — no
 * Android tocava normal): o autoplay silenciosamente falhava e o vídeo
 * ficava parado, mostrando o play da própria Bunny. Causa: o WebKit (motor
 * do Safari, usado em TODO navegador no iOS — inclusive Chrome/Firefox lá,
 * que são só uma casca por cima do Safari) bloqueia autoplay de vídeo COM
 * SOM sem um toque direto no elemento de mídia; autoplay MUDO, por outro
 * lado, é sempre permitido. O Chrome no Android é mais permissivo com som,
 * por isso funcionava sem esse ajuste lá.
 *
 * Correção: pede autoplay sem som (`muted=true`) só quando `isIOSDevice()`
 * — assim o vídeo volta a tocar sozinho no iPhone (igual já acontecia no
 * Android), sem mudar o comportamento COM som que já funciona no Android.
 * `playsinline=true` fica sempre ligado (em qualquer aparelho): sem isso o
 * iOS pode tentar abrir o vídeo no player nativo de tela cheia do sistema,
 * que quebraria o layout vertical 9:16 do story. Os dois parâmetros são
 * documentados oficialmente em https://bunny.net/docs/stream/embedding.
 *
 * Isso resolve o autoplay em si, mas não é a causa completa do relato da
 * Amanda ("nem clicando no play resolve") — havia um segundo bug, corrigido
 * em `StoryPlayerOverlay.tsx`, onde os botões invisíveis de navegação
 * (avançar/voltar story) tapavam o iframe inteiro e engoliam qualquer toque
 * que devia chegar no botão de play da própria Bunny.
 */
export function getBunnyEmbedUrl(videoId?: string | null): string | null {
  if (!videoId) return null;
  const params = new URLSearchParams({ autoplay: 'true', playsinline: 'true' });
  if (isIOSDevice()) {
    params.set('muted', 'true');
  }
  return `https://iframe.mediadelivery.net/embed/${BUNNY_STREAM_LIBRARY_ID}/${videoId}?${params.toString()}`;
}

/**
 * CDN hostname (Pull Zone) da library de Stream — visível em
 * dash.bunny.net/stream/{libraryId}/api, campo "CDN hostname". Diferente do
 * `BUNNY_CDN_BASE_URL` de `bunnyStorage.ts` (aquele é a Pull Zone de
 * imagem/CDN comum, essa aqui é específica da library de vídeo). Não é
 * segredo — aparece publicamente em qualquer URL de vídeo/thumbnail.
 */
const BUNNY_STREAM_CDN_HOSTNAME = 'vz-f3b8608e-b55.b-cdn.net';

/**
 * Thumbnail (21/08/2026, a pedido da Amanda): a Bunny Stream já gera uma
 * miniatura automaticamente pra todo vídeo enviado (`thumbnail.jpg`), sem
 * precisar configurar nada — só montar a URL a partir do `videoId`. Usada no
 * mini-player da Home (`HighlightBanner`) e nos cards de story do painel
 * admin (`AdminStories.tsx`), no lugar do placeholder neutro que tinha antes.
 */
export function getBunnyThumbnailUrl(videoId?: string | null): string | null {
  if (!videoId) return null;
  return `https://${BUNNY_STREAM_CDN_HOSTNAME}/${videoId}/thumbnail.jpg`;
}

/**
 * BUG corrigido em 21/08/2026: excluir um story no painel admin (ou ele
 * expirar depois de 24h) só apagava/escondia a linha do Supabase — o vídeo
 * continuava pra sempre na Bunny Stream, acumulando espaço/custo mesmo sem
 * nunca mais aparecer em lugar nenhum do app. Esta função chama a Edge
 * Function `bunny-video-delete` (mesmo padrão de permissão/CORS do
 * `bunny-video-upload`) pra apagar o vídeo de verdade na Bunny. Usada tanto
 * na exclusão manual quanto na limpeza automática de expirados, ambas em
 * `AdminStories.tsx`.
 */
export async function deleteBunnyVideo(videoId: string): Promise<{ error: string | null }> {
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session?.access_token) {
    return { error: 'Sessão expirada — faça login de novo.' };
  }

  const { data, error } = await supabase.functions.invoke<{ success?: boolean; error?: string }>(
    'bunny-video-delete',
    { body: { videoId } }
  );

  if (error || !data?.success) {
    return { error: data?.error || error?.message || 'Não foi possível excluir o vídeo na Bunny.' };
  }
  return { error: null };
}

/**
 * BUG corrigido em 21/08/2026: o player de stories do app CLIENTE
 * (`StoryPlayerOverlay.tsx`) tocava vídeo com uma tag `<video src=...>`
 * apontando pra Bunny Storage/CDN (`resolveBunnyVideoUrl`), tratando
 * `video_path` como se fosse um arquivo hospedado lá. Só que `video_path`
 * sempre foi o videoId da Bunny STREAM (confirmado pelo próprio preview do
 * admin, `StoryPreviewModal.tsx`, que já usava `getBunnyEmbedUrl` certo) —
 * um produto diferente da Bunny, servido só via iframe de embed, sem URL de
 * arquivo direto. Resultado: todo vídeo real cadastrado dava 404 silencioso
 * pro usuário final.
 *
 * A correção troca a tag `<video>` por um `<iframe>` (igual o admin já
 * fazia), mas isso tira o acesso direto aos eventos nativos de vídeo do
 * DOM (`onTimeUpdate`/`onEnded`) que a barrinha de progresso/avanço
 * automático do player dependiam. A Bunny Stream resolve isso com suporte a
 * Player.js (https://docs.bunny.net/stream/playback-api) — um script global
 * que expõe eventos `ready`/`timeupdate`/`ended` via postMessage a partir do
 * próprio iframe, sem precisar reimplementar nada do player.
 */
// 01/12/2026, BUG encontrado (Amanda: "stories não tocam no app nativo, mas
// tocam no PWA"): essa URL era "protocol-relative" (começava com `//`, sem
// `https:` na frente) — um atalho que só funciona quando a própria página já
// está sendo servida via `https://` (caso do PWA: o navegador completa
// sozinho pra `https://assets.mediadelivery.net/...`). O app nativo (via
// Capacitor) NÃO serve a página em `https://` — ele usa um esquema próprio
// (`capacitor://localhost` no iOS), então esse mesmo atalho virava
// `capacitor://assets.mediadelivery.net/...` por baixo dos panos: o
// WebView tentava resolver isso como se fosse um arquivo interno do próprio
// app (não uma requisição de rede de verdade pro CDN da Bunny), e o
// carregamento do Player.js falhava silenciosamente só no nativo. Sem o
// Player.js, a barrinha de progresso trava em 0% e o botão de som fica
// sempre desabilitado — corrigido deixando o `https:` explícito, que
// funciona igual em qualquer protocolo de página (PWA ou nativo).
const PLAYER_JS_SCRIPT_URL = 'https://assets.mediadelivery.net/playerjs/playerjs-latest.min.js';

let playerJsLoadPromise: Promise<void> | null = null;

/**
 * Garante que o script global do Player.js foi injetado e carregado (só uma
 * vez, mesmo abrindo vários stories em sequência — reaproveita a mesma
 * promise enquanto ela não resolve/rejeita). Necessário antes de instanciar
 * `new window.playerjs.Player(iframe)` em `StoryPlayerOverlay`.
 */
export function ensurePlayerJsLoaded(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.playerjs) return Promise.resolve();
  if (playerJsLoadPromise) return playerJsLoadPromise;

  playerJsLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${PLAYER_JS_SCRIPT_URL}"]`
    );
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Falha ao carregar o Player.js da Bunny.')));
      return;
    }
    const script = document.createElement('script');
    script.src = PLAYER_JS_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Falha ao carregar o Player.js da Bunny.'));
    document.head.appendChild(script);
  }).catch((err) => {
    // Não deixa uma falha de carregamento "travar" tentativas futuras nessa
    // mesma sessão de página — reseta pra próxima chamada tentar de novo.
    playerJsLoadPromise = null;
    throw err;
  });
  return playerJsLoadPromise;
}

/** Payload do evento `timeupdate` do Player.js. */
export interface PlayerJsTimeUpdateData {
  seconds: number;
  duration: number;
}

/**
 * Superfície mínima do Player.js que `StoryPlayerOverlay` usa.
 *
 * `mute`/`unmute` (05/09/2026): API documentada em
 * https://bunny.net/docs/stream/playback-api — usada pelo botão de som do
 * player pra desfazer manualmente o `muted=true` forçado no iOS (ver
 * `getBunnyEmbedUrl` acima). Sem `setMuted`/toggle único na API da Bunny —
 * só os dois métodos separados mesmo.
 */
export interface PlayerJsPlayer {
  on(event: 'ready' | 'ended', callback: () => void): void;
  on(event: 'timeupdate', callback: (data: PlayerJsTimeUpdateData) => void): void;
  mute(): void;
  unmute(): void;
}

declare global {
  interface Window {
    /** Injetado pelo script carregado em `ensurePlayerJsLoaded`. */
    playerjs?: {
      Player: new (iframe: HTMLIFrameElement) => PlayerJsPlayer;
    };
  }
}