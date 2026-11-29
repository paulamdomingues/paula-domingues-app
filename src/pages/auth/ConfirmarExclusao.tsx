import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Logo from '../../components/Logo';
import AuthPrimaryButton from '../../components/auth/AuthPrimaryButton';
import { supabase } from '../../lib/supabaseClient';

/**
 * Tela de destino do e-mail de confirmação de exclusão de conta pedida
 * PELO SITE (pauladomingues.com/excluir-conta/, formulário do Elementor ->
 * Edge Function `request-account-deletion`), 29/11/2026 — diferente da
 * exclusão de dentro do app já logado (`Perfil.tsx` ->
 * `DeleteAccountConfirmModal` -> `AuthContext.deleteAccount()`), que
 * continua existindo e funcionando do jeito que já estava.
 *
 * Por quê essa tela existe: quem pede a exclusão pelo site pode nem estar
 * logada no app (perdeu acesso, trocou de celular, etc) — não tem sessão
 * do Supabase aqui. A segurança vem só do `token` da URL (gerado e
 * mandado por e-mail pela Edge Function acima, só pro dono do e-mail).
 *
 * DE PROPÓSITO não dispara nada sozinha ao carregar — só ao clicar no
 * botão "Confirmar exclusão" é que chama `confirm-account-deletion`. Isso
 * evita que scanners de link de alguns provedores de e-mail (que abrem o
 * link sozinhos, por segurança) acabem disparando a exclusão sem a pessoa
 * ter feito nada.
 */
export default function ConfirmarExclusao() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleConfirm = async () => {
    if (!token) return;
    setSubmitting(true);
    setError(null);

    const { data, error: invokeError } = await supabase.functions.invoke('confirm-account-deletion', {
      body: { token },
    });

    setSubmitting(false);

    if (invokeError || !data?.success) {
      setError(
        (data as { error?: string } | null)?.error ??
          'Não foi possível confirmar a exclusão. Tente novamente ou fale com o suporte.'
      );
      return;
    }

    setSuccess(true);
  };

  if (!token) {
    return (
      <div className="flex min-h-screen w-full flex-col items-center justify-center gap-6 bg-main-dark-50 px-6 py-10 text-center">
        <Logo />
        <div className="flex w-full max-w-[420px] flex-col gap-2">
          <h1 className="font-display text-[26px] font-bold tracking-[0.78px] text-main-red-800">
            Link inválido
          </h1>
          <p className="font-body text-[15px] tracking-[0.75px] text-gray-500">
            Esse link de confirmação de exclusão não é válido. Peça a exclusão novamente pelo site.
          </p>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="flex min-h-screen w-full flex-col items-center justify-center gap-6 bg-main-dark-50 px-6 py-10 text-center">
        <Logo />
        <div className="flex w-full max-w-[420px] flex-col gap-2">
          <h1 className="font-display text-[26px] font-bold tracking-[0.78px] text-main-red-600">
            Conta excluída
          </h1>
          <p className="font-body text-[15px] tracking-[0.75px] text-gray-500">
            Sua conta e seus dados foram apagados permanentemente. Sentiremos sua falta!
          </p>
        </div>
        <AuthPrimaryButton onClick={() => navigate('/login', { replace: true })}>
          Voltar ao início
        </AuthPrimaryButton>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-main-dark-50 px-6 py-10">
      <div className="flex w-full max-w-[480px] flex-col items-center gap-8 text-center">
        <Logo />
        <div className="flex w-full flex-col gap-2">
          <h1 className="font-display text-[28px] font-bold tracking-[0.84px] text-main-red-800">
            Confirmar exclusão da conta
          </h1>
          <p className="font-body text-[15px] tracking-[0.75px] text-gray-500">
            Essa ação é <strong>permanente</strong>: seus favoritos e dados pessoais serão apagados e seu login será
            removido. Só confirme se foi você quem pediu isso pelo site.
          </p>
        </div>

        {error && <p className="w-full text-center font-body text-[13px] text-main-red-800">{error}</p>}

        <AuthPrimaryButton type="button" loading={submitting} onClick={handleConfirm}>
          Sim, excluir minha conta
        </AuthPrimaryButton>
      </div>
    </div>
  );
}
