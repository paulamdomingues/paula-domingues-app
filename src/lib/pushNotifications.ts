import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { supabase } from './supabaseClient';

/**
 * Registro de push notification de verdade (APNs/tela de bloqueio) —
 * 29/11/2026, pedido da Amanda: avisar a pessoa quando uma loja/fornecedor
 * novo ou uma story nova for cadastrada, além da lista de notificações já
 * existente dentro do app (`notifications`/`notification_reads`, que
 * continuam do jeito que estavam).
 *
 * Só roda em build NATIVO (Capacitor/iOS) — o PWA no navegador não tem
 * acesso à Push API da Apple por esse caminho, por isso o guard
 * `Capacitor.isNativePlatform()` logo no início.
 *
 * Chamada só DEPOIS do login (ver `AuthContext.tsx`), nunca na abertura do
 * app — a própria Apple recomenda só pedir permissão de notificação quando
 * fizer sentido pro usuário entender o motivo, não de cara na primeira
 * tela.
 *
 * O token do aparelho é salvo em `device_push_tokens` (migração
 * `create_device_push_tokens`) — é o que a Edge Function
 * `send-push-notification` usa pra mandar o push de verdade via APNs
 * quando o trigger de banco disparar (loja/story nova).
 */
let listenersAttached = false;

export async function registerPushNotifications(userId: string) {
  if (!Capacitor.isNativePlatform()) return;

  try {
    const permStatus = await PushNotifications.checkPermissions();
    let granted = permStatus.receive === 'granted';

    if (permStatus.receive === 'prompt' || permStatus.receive === 'prompt-with-rationale') {
      const requested = await PushNotifications.requestPermissions();
      granted = requested.receive === 'granted';
    }

    if (!granted) return;

    // Evita registrar os listeners mais de uma vez (ex: logout e login de
    // novo com outra conta, sem recarregar o app inteiro) — o registro em
    // si (`PushNotifications.register()`) pode rodar de novo à vontade, só
    // os listeners é que não devem se acumular.
    if (!listenersAttached) {
      listenersAttached = true;

      PushNotifications.addListener('registration', async (token) => {
        const { error } = await supabase
          .from('device_push_tokens')
          .upsert({ user_id: userId, token: token.value, platform: Capacitor.getPlatform() }, { onConflict: 'token' });
        if (error) {
          console.error('Falha ao salvar token de push:', error.message);
        }
      });

      PushNotifications.addListener('registrationError', (err) => {
        console.error('Erro ao registrar push notification:', err);
      });
    }

    await PushNotifications.register();
  } catch (err) {
    // Nunca deixa um erro de push quebrar o resto do app (login, etc).
    console.error('Falha ao configurar push notifications:', err);
  }
}
