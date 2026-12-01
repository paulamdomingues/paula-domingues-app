import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { EnvelopeIcon, EyeIcon, EyeSlashIcon, LockIcon } from '../../components/icons';
import Logo from '../../components/Logo';
import AuthTextField from '../../components/auth/AuthTextField';
import AuthPrimaryButton from '../../components/auth/AuthPrimaryButton';
import AuthShowcasePanel from '../../components/auth/AuthShowcasePanel';
import TermsFooter from '../../components/auth/TermsFooter';
import { useAuth } from '../../context/AuthContext';

export default function Login() {
  const { signIn } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setLoading(true);
    const { error: signInError } = await signIn(email, password);
    setLoading(false);

    if (signInError) {
      setError('Não foi possível entrar. Confira o e-mail e a senha e tente novamente.');
      return;
    }
    navigate('/', { replace: true });
  };

  return (
    <div className="flex min-h-screen w-full items-stretch bg-screen-bg lg:mx-auto lg:max-w-[1440px]">
      {/* 04/09/2026 (Amanda): lados invertidos no desktop — a foto
          (`AuthShowcasePanel`) vem primeiro agora (fica à esquerda), o
          formulário depois (fica à direita). No mobile não muda nada, o
          painel já é `lg:hidden` por dentro. */}
      <AuthShowcasePanel />
      {/* 01/12/2026: breakpoint acompanha o do `AuthShowcasePanel` (subiu de
          `lg:` pra `xl:` — ver comentário grande lá, sobre o corte de texto
          na foto em telas por volta de 1024px, como um iPad em retrato). */}
      <div className="flex w-full flex-col items-center justify-center gap-8 px-6 py-10 xl:w-1/2 xl:max-w-[720px] xl:px-[156px]">
        {/* 05/09/2026 (Amanda): logo cresce proporcional, só a LARGURA no
            mobile vai pra 300px — desktop mantém exatamente o tamanho de
            sempre (o clamp padrão do componente). */}
        <Logo className="h-auto w-[300px] xl:w-[clamp(120px,24vw,179px)]" />

        <form onSubmit={handleSubmit} className="flex w-full flex-col gap-6">
        <div className="flex w-full flex-col items-start">
          {/* 05/09/2026 (Amanda): título 48px → 32px, subtítulo 16px → 14px (mobile). */}
          <h1 className="w-full font-display text-[32px] font-extrabold tracking-[1.44px] text-main-red-600">
            Entrar
          </h1>
          <p className="w-full font-body text-[14px] tracking-[0.8px] text-gray-500">
            Acesse sua conta
          </p>
        </div>

        <div className="flex w-full flex-col gap-[44px]">
          <div className="flex w-full flex-col items-end gap-2">
            <div className="flex w-full flex-col gap-4">
              <AuthTextField
                label="Email"
                placeholder="Ex: mariadasilva@gmail.com"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value.toLowerCase())}
                icon={<EnvelopeIcon className="size-full" />}
              />
              <AuthTextField
                label="Senha"
                placeholder="digite sua senha"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                icon={<LockIcon className="size-full" />}
                rightIcon={showPassword ? <EyeIcon className="size-full" /> : <EyeSlashIcon className="size-full" />}
                onRightIconClick={() => setShowPassword((v) => !v)}
              />
            </div>
            <Link to="/esqueci-senha" className="font-body text-[14px] tracking-[0.7px] text-main-red-700">
              Esqueceu sua senha ?
            </Link>
          </div>

          {error && <p className="w-full text-center font-body text-[13px] text-main-red-800">{error}</p>}

          <div className="flex w-full flex-col items-center gap-[44px]">
            <AuthPrimaryButton loading={loading}>Entrar</AuthPrimaryButton>
            <TermsFooter prefix="Ao continuar você concorda com os" />
            {/* 05/09/2026 (Amanda): esse link desceu pra depois do
                TermsFooter e perdeu prioridade visual (texto menor/mais
                claro, era o mesmo peso do resto). A frase "Primeira vez
                aqui?" também saiu — em algum momento TODO mundo já vai ter
                acessado antes, e a redação antiga dava a entender que só
                valia pro primeiro acesso, o que arriscava confundir e levar
                a pessoa a criar uma conta duplicada. */}
            <p className="w-full text-center font-body text-[12px] tracking-[0.36px] text-gray-500">
              Ainda não tem conta?{' '}
              <Link to="/criar-conta" className="text-main-red-600 underline">
                Criar Conta
              </Link>
            </p>
          </div>
        </div>
        </form>
      </div>
    </div>
  );
}