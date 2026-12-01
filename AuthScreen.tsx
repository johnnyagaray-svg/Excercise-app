import { useEffect, useId, useState } from 'react';
import type { FormEvent } from 'react';
import {
  Activity, AlertCircle, ArrowLeft, ArrowRight, CheckCircle2,
  Eye, EyeOff, KeyRound, Lock, Mail, User
} from 'lucide-react';
import { authClient } from './auth-client';
import { AUTH_TEXT, formatOAuthUrlError } from './i18n';
import type { Lang } from './i18n';

export { formatOAuthUrlError };

export type AuthMode = 'sign-in' | 'sign-up' | 'forgot-password' | 'reset-password';

type SocialProviderId = 'google' | 'facebook' | 'apple';
type EnabledSocialProviders = Record<SocialProviderId, boolean>;

type AuthErrorKey =
  | 'errEnterEmailPassword'
  | 'errInvalidCredentials'
  | 'errEnterFullName'
  | 'errEnterEmail'
  | 'errInvalidEmail'
  | 'errPasswordLength'
  | 'errNewPasswordLength'
  | 'errPasswordsMismatch'
  | 'errCreateAccount'
  | 'errUserAlreadyExists'
  | 'errForgotRequest'
  | 'errMissingResetToken'
  | 'errResetFailed'
  | 'errResetInvalidToken'
  | 'errServerUnreachable'
  | 'errSocialStartFailed'
  | 'errEmailNotVerified'
  | 'errResendVerificationFailed';

type AuthErrorState =
  | { kind: 'text'; message: string }
  | { kind: 'key'; key: AuthErrorKey }
  | { kind: 'oauth'; errorCode: string | null; authErrorProvider: string | null }
  | { kind: 'providerUnconfigured'; providerName: string; envHintEn: string; envHintEs: string }
  | null;

const DEFAULT_SOCIAL_PROVIDERS: EnabledSocialProviders = {
  google: false,
  facebook: false,
  apple: false
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const PROVIDER_META: readonly {
  id: SocialProviderId;
  name: string;
  envHintEn: string;
  envHintEs: string;
}[] = [
  {
    id: 'google',
    name: 'Google',
    envHintEn: 'GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET',
    envHintEs: 'GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET'
  },
  {
    id: 'apple',
    name: 'Apple',
    envHintEn: 'APPLE_CLIENT_ID and APPLE_CLIENT_SECRET',
    envHintEs: 'APPLE_CLIENT_ID y APPLE_CLIENT_SECRET'
  },
  {
    id: 'facebook',
    name: 'Facebook',
    envHintEn: 'FACEBOOK_CLIENT_ID and FACEBOOK_CLIENT_SECRET',
    envHintEs: 'FACEBOOK_CLIENT_ID y FACEBOOK_CLIENT_SECRET'
  }
];

function SocialProviderIcon({ provider }: { provider: SocialProviderId }) {
  if (provider === 'google') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0">
        <path
          fill="#4285F4"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1Z"
        />
        <path
          fill="#34A853"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z"
        />
        <path
          fill="#FBBC05"
          d="M5.84 14.09A6.97 6.97 0 0 1 5.48 12c0-.72.13-1.43.36-2.09V7.07H2.18A11.01 11.01 0 0 0 1 12c0 1.77.43 3.45 1.18 4.93l2.85-2.22.81-.62Z"
        />
        <path
          fill="#EA4335"
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53Z"
        />
      </svg>
    );
  }
  if (provider === 'apple') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0 fill-current text-white">
        <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43Zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45Z" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0">
      <circle cx="12" cy="12" r="11" fill="#1877F2" />
      <path
        fill="#FFFFFF"
        d="M15.12 15.17 15.6 12h-3.04V9.95c0-.87.42-1.71 1.79-1.71h1.38V5.54s-1.25-.21-2.45-.21c-2.5 0-4.14 1.52-4.14 4.26V12H6.36v3.17h2.78v7.67a11.07 11.07 0 0 0 3.42 0v-7.67h2.56Z"
      />
    </svg>
  );
}

export type AuthScreenProps = {
  lang?: Lang;
  onChangeLang?: (lang: Lang) => void;
  initialMode?: AuthMode;
  initialResetToken?: string | null;
  initialResetError?: string | null;
  sessionNotice?: string | null;
  onDismissSessionNotice?: () => void;
  onAuthenticated?: () => Promise<void> | void;
  onResetComplete?: () => void;
};

function readUrlResetParams() {
  if (typeof window === 'undefined') {
    return {
      isResetRoute: false,
      token: null as string | null,
      error: null as string | null,
      oauthErrorCode: null as string | null,
      oauthAuthError: null as string | null
    };
  }
  const params = new URLSearchParams(window.location.search);
  const token = params.get('token');
  const error = params.get('error');
  const authError = params.get('authError');
  const isResetRoute = window.location.pathname === '/reset-password' || token !== null;
  return {
    isResetRoute,
    token,
    error: isResetRoute ? error : null,
    oauthErrorCode: isResetRoute ? null : error,
    oauthAuthError: isResetRoute ? null : authError
  };
}

function cleanResetUrl() {
  if (typeof window === 'undefined') return;
  if (
    window.location.pathname === '/reset-password' ||
    window.location.search.includes('token=') ||
    window.location.search.includes('error=')
  ) {
    window.history.replaceState({}, '', '/');
  }
}

function describeResetError(errorCode: string | null, hasToken: boolean, lang: Lang): string | null {
  const t = AUTH_TEXT[lang];
  if (errorCode === 'INVALID_TOKEN') {
    return t.errResetInvalidToken;
  }
  if (errorCode) {
    return t.errResetCode(errorCode);
  }
  if (!hasToken) {
    return t.errResetMissingTokenUrl;
  }
  return null;
}

function resolveAuthError(state: AuthErrorState, lang: Lang): string | null {
  if (!state) return null;
  const t = AUTH_TEXT[lang];
  switch (state.kind) {
    case 'text':
      return state.message;
    case 'key':
      return t[state.key];
    case 'oauth':
      return formatOAuthUrlError(state.errorCode, state.authErrorProvider, lang);
    case 'providerUnconfigured':
      return t.providerUnconfigured(
        state.providerName,
        lang === 'es' ? state.envHintEs : state.envHintEn
      );
  }
}

export function AuthScreen({
  lang,
  onChangeLang,
  initialMode,
  initialResetToken,
  initialResetError,
  sessionNotice,
  onDismissSessionNotice,
  onAuthenticated,
  onResetComplete
}: AuthScreenProps) {
  const [internalLang, setInternalLang] = useState<Lang>(lang ?? 'en');
  const activeLang: Lang = lang ?? internalLang;
  const t = AUTH_TEXT[activeLang];

  function handleLangSelect(nextLang: Lang) {
    setInternalLang(nextLang);
    onChangeLang?.(nextLang);
  }

  const urlReset = readUrlResetParams();
  const resolvedInitialToken = initialResetToken !== undefined ? initialResetToken : urlReset.token;
  const resolvedInitialError = initialResetError !== undefined ? initialResetError : urlReset.error;
  const resolvedInitialMode: AuthMode = initialMode ?? (
    resolvedInitialToken !== null || urlReset.isResetRoute
      ? 'reset-password'
      : 'sign-in'
  );

  const [mode, setMode] = useState<AuthMode>(resolvedInitialMode);
  const [resetToken, setResetToken] = useState<string | null>(resolvedInitialToken);
  const [resetError, setResetError] = useState<string | null>(resolvedInitialError);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [errorState, setErrorState] = useState<AuthErrorState>(() =>
    !sessionNotice && (urlReset.oauthErrorCode || urlReset.oauthAuthError)
      ? {
          kind: 'oauth',
          errorCode: urlReset.oauthErrorCode,
          authErrorProvider: urlReset.oauthAuthError
        }
      : null
  );
  const [submitting, setSubmitting] = useState(false);
  const [socialProviders, setSocialProviders] = useState<EnabledSocialProviders>(DEFAULT_SOCIAL_PROVIDERS);
  const [socialLoading, setSocialLoading] = useState<SocialProviderId | null>(null);
  const [forgotSent, setForgotSent] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);
  const [verificationPendingEmail, setVerificationPendingEmail] = useState<string | null>(null);
  const [resendingVerification, setResendingVerification] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);

  const nameId = useId();
  const emailId = useId();
  const passwordId = useId();
  const confirmPasswordId = useId();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (window.location.pathname !== '/reset-password' && params.get('token') === null && (params.has('error') || params.has('authError'))) {
      window.history.replaceState({}, '', '/');
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    async function loadProviders() {
      try {
        const response = await fetch('/api/auth-providers', {
          credentials: 'same-origin',
          signal: controller.signal
        });
        if (!response.ok) return;
        const body = (await response.json()) as { providers?: Partial<EnabledSocialProviders> };
        if (controller.signal.aborted || !body?.providers) return;
        setSocialProviders({
          google: Boolean(body.providers.google),
          facebook: Boolean(body.providers.facebook),
          apple: Boolean(body.providers.apple)
        });
      } catch {
        // Leave providers false if offline/unreachable; click shows helpful guidance.
      }
    }
    void loadProviders();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (initialResetToken !== undefined) setResetToken(initialResetToken);
    if (initialResetError !== undefined) setResetError(initialResetError);
    if (initialMode !== undefined) {
      setMode(initialMode);
    } else if (initialResetToken || initialResetError) {
      setMode('reset-password');
    }
  }, [initialMode, initialResetToken, initialResetError]);

  async function handleSocialSignIn(provider: SocialProviderId) {
    setErrorState(null);
    onDismissSessionNotice?.();
    const meta = PROVIDER_META.find(item => item.id === provider)!;
    if (!socialProviders[provider]) {
      setErrorState({
        kind: 'providerUnconfigured',
        providerName: meta.name,
        envHintEn: meta.envHintEn,
        envHintEs: meta.envHintEs
      });
      return;
    }

    setSocialLoading(provider);
    try {
      const result = await authClient.signIn.social({
        provider,
        callbackURL: window.location.origin,
        errorCallbackURL: `${window.location.origin}/?authError=${provider}`
      });
      if (result.error) {
        const msg = result.error.message || result.error.statusText;
        setErrorState(msg ? { kind: 'text', message: msg } : { kind: 'key', key: 'errSocialStartFailed' });
        setSocialLoading(null);
      }
    } catch {
      setErrorState({ kind: 'key', key: 'errServerUnreachable' });
      setSocialLoading(null);
    }
  }

  function switchMode(nextMode: AuthMode, options?: { clearResetState?: boolean }) {
    if (options?.clearResetState) {
      cleanResetUrl();
      setResetToken(null);
      setResetError(null);
      onResetComplete?.();
    }
    setMode(nextMode);
    setErrorState(null);
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setForgotSent(false);
    setResetSuccess(false);
    setVerificationPendingEmail(null);
    setResendSuccess(false);
  }

  async function handleResendVerification(targetEmail: string) {
    const trimmed = targetEmail.trim();
    if (!trimmed) return;
    setResendingVerification(true);
    setResendSuccess(false);
    try {
      const result = await authClient.sendVerificationEmail({
        email: trimmed,
        callbackURL: `${window.location.origin}/?verified=1`
      });
      if (result.error) {
        setErrorState({ kind: 'key', key: 'errResendVerificationFailed' });
        return;
      }
      setResendSuccess(true);
    } catch {
      setErrorState({ kind: 'key', key: 'errServerUnreachable' });
    } finally {
      setResendingVerification(false);
    }
  }

  async function handleSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorState(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorState({ kind: 'key', key: 'errEnterEmailPassword' });
      return;
    }
    if (!EMAIL_RE.test(trimmedEmail)) {
      setErrorState({ kind: 'key', key: 'errInvalidEmail' });
      return;
    }

    setSubmitting(true);
    try {
      const result = await authClient.signIn.email({
        email: trimmedEmail,
        password
      });
      if (result.error) {
        const rawMsg = result.error.message || result.error.statusText;
        if (
          result.error.code === 'EMAIL_NOT_VERIFIED' ||
          result.error.status === 403 ||
          rawMsg?.toLowerCase().includes('not verified')
        ) {
          setVerificationPendingEmail(trimmedEmail);
          setResendSuccess(false);
          setErrorState({ kind: 'key', key: 'errEmailNotVerified' });
        } else if (
          result.error.code === 'INVALID_EMAIL_OR_PASSWORD' ||
          !rawMsg ||
          rawMsg.toLowerCase() === 'invalid email or password'
        ) {
          setErrorState({ kind: 'key', key: 'errInvalidCredentials' });
        } else {
          setErrorState({ kind: 'text', message: rawMsg });
        }
        return;
      }
      await onAuthenticated?.();
    } catch {
      setErrorState({ kind: 'key', key: 'errServerUnreachable' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignUp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorState(null);
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    if (!trimmedName) {
      setErrorState({ kind: 'key', key: 'errEnterFullName' });
      return;
    }
    if (!trimmedEmail) {
      setErrorState({ kind: 'key', key: 'errEnterEmail' });
      return;
    }
    if (!EMAIL_RE.test(trimmedEmail)) {
      setErrorState({ kind: 'key', key: 'errInvalidEmail' });
      return;
    }
    if (password.length < 8) {
      setErrorState({ kind: 'key', key: 'errPasswordLength' });
      return;
    }
    if (password !== confirmPassword) {
      setErrorState({ kind: 'key', key: 'errPasswordsMismatch' });
      return;
    }

    setSubmitting(true);
    try {
      const result = await authClient.signUp.email({
        name: trimmedName,
        email: trimmedEmail,
        password,
        callbackURL: `${window.location.origin}/?verified=1`
      });
      if (result.error) {
        const msg = result.error.message || result.error.statusText;
        if (
          result.error.code === 'USER_ALREADY_EXISTS' ||
          result.error.code === 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL' ||
          msg?.toLowerCase().includes('already exists')
        ) {
          setErrorState({ kind: 'key', key: 'errUserAlreadyExists' });
        } else {
          setErrorState(msg ? { kind: 'text', message: msg } : { kind: 'key', key: 'errCreateAccount' });
        }
        return;
      }
      if (!result.data?.token) {
        setVerificationPendingEmail(trimmedEmail);
        setResendSuccess(false);
        setPassword('');
        setConfirmPassword('');
        return;
      }
      await onAuthenticated?.();
    } catch {
      setErrorState({ kind: 'key', key: 'errServerUnreachable' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleForgotPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorState(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorState({ kind: 'key', key: 'errEnterEmail' });
      return;
    }
    if (!EMAIL_RE.test(trimmedEmail)) {
      setErrorState({ kind: 'key', key: 'errInvalidEmail' });
      return;
    }

    setSubmitting(true);
    try {
      const redirectTo = `${window.location.origin}/reset-password`;
      const result = await authClient.requestPasswordReset({
        email: trimmedEmail,
        redirectTo
      });
      if (result.error) {
        const msg = result.error.message || result.error.statusText;
        setErrorState(msg ? { kind: 'text', message: msg } : { kind: 'key', key: 'errForgotRequest' });
        return;
      }
      setForgotSent(true);
    } catch {
      setErrorState({ kind: 'key', key: 'errServerUnreachable' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorState(null);
    if (!resetToken) {
      setErrorState({ kind: 'key', key: 'errMissingResetToken' });
      return;
    }
    if (password.length < 8) {
      setErrorState({ kind: 'key', key: 'errNewPasswordLength' });
      return;
    }
    if (password !== confirmPassword) {
      setErrorState({ kind: 'key', key: 'errPasswordsMismatch' });
      return;
    }

    setSubmitting(true);
    try {
      const result = await authClient.resetPassword({
        newPassword: password,
        token: resetToken
      });
      if (result.error) {
        const msg = result.error.message || result.error.statusText;
        if (result.error.code === 'INVALID_TOKEN' || msg?.toLowerCase().includes('invalid token')) {
          setErrorState({ kind: 'key', key: 'errResetInvalidToken' });
        } else {
          setErrorState(msg ? { kind: 'text', message: msg } : { kind: 'key', key: 'errResetFailed' });
        }
        return;
      }
      cleanResetUrl();
      setResetToken(null);
      setResetError(null);
      setPassword('');
      setConfirmPassword('');
      setShowPassword(false);
      setResetSuccess(true);
    } catch {
      setErrorState({ kind: 'key', key: 'errServerUnreachable' });
    } finally {
      setSubmitting(false);
    }
  }

  const error = resolveAuthError(errorState, activeLang);
  const invalidResetMessage = mode === 'reset-password' && !resetSuccess
    ? describeResetError(resetError, Boolean(resetToken), activeLang)
    : null;

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center px-4 py-8 overflow-x-hidden">
      <div className="w-full max-w-md space-y-4">
        {/* Language Switcher Row */}
        <div className="flex justify-end">
          <div
            role="group"
            aria-label={t.languageLabel}
            className="inline-flex items-center rounded-xl border border-slate-800 bg-slate-900 p-0.5 text-[11px] font-bold"
          >
            {(['en', 'es'] as const).map(code => (
              <button
                key={code}
                type="button"
                aria-pressed={activeLang === code}
                onClick={() => handleLangSelect(code)}
                className={`whitespace-nowrap rounded-lg px-2.5 py-1 uppercase transition-colors ${
                  activeLang === code
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {code.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Brand Header */}
        <div className="flex flex-col items-center text-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/25">
            <Activity className="text-white" size={26} />
          </div>
          <div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">MUSCLE HOUSE PRO</h1>
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30">
                {t.planBadge}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              {t.headerSubtitle}
            </p>
          </div>
        </div>

        {/* Optional Session Notice */}
        {sessionNotice && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-2xl border border-amber-500/40 bg-slate-900 px-4 py-3 text-xs sm:text-sm text-amber-200 shadow-lg"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <AlertCircle size={17} className="text-amber-400 shrink-0 mt-0.5" />
              <span>{sessionNotice}</span>
            </div>
            {onDismissSessionNotice && (
              <button
                type="button"
                onClick={onDismissSessionNotice}
                className="text-xs font-bold text-amber-300 hover:text-amber-100 shrink-0"
              >
                {t.dismiss}
              </button>
            )}
          </div>
        )}

        {/* Auth Card */}
        <section className="rounded-3xl border border-slate-800 bg-slate-900/95 p-6 sm:p-8 shadow-2xl space-y-5">
          {(mode === 'sign-in' || mode === 'sign-up') && (
            <div className="grid grid-cols-2 rounded-2xl border border-slate-800 bg-slate-950 p-1">
              <button
                type="button"
                aria-pressed={mode === 'sign-in'}
                onClick={() => switchMode('sign-in')}
                className={`rounded-xl py-2 text-xs sm:text-sm font-bold transition-all ${
                  mode === 'sign-in'
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/20'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.signInTab}
              </button>
              <button
                type="button"
                aria-pressed={mode === 'sign-up'}
                onClick={() => switchMode('sign-up')}
                className={`rounded-xl py-2 text-xs sm:text-sm font-bold transition-all ${
                  mode === 'sign-up'
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/20'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.signUpTab}
              </button>
            </div>
          )}

          {mode === 'forgot-password' && (
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-blue-400 text-xs font-bold uppercase tracking-wider">
                <KeyRound size={15} /> {t.forgotHeading}
              </div>
              <h2 className="text-lg font-black text-white">{t.forgotTitle}</h2>
              <p className="text-xs text-slate-400">
                {t.forgotSubtitle}
              </p>
            </div>
          )}

          {mode === 'reset-password' && (
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-blue-400 text-xs font-bold uppercase tracking-wider">
                <KeyRound size={15} /> {t.resetHeading}
              </div>
              <h2 className="text-lg font-black text-white">{t.resetTitle}</h2>
              <p className="text-xs text-slate-400">
                {t.resetSubtitle}
              </p>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="space-y-2.5 rounded-2xl border border-rose-500/40 bg-rose-950/30 px-4 py-3 text-xs sm:text-sm text-rose-200"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle size={17} className="text-rose-400 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
              {errorState?.kind === 'key' &&
                errorState.key === 'errEmailNotVerified' &&
                verificationPendingEmail && (
                  <div className="pt-1 space-y-2">
                    <button
                      type="button"
                      disabled={resendingVerification}
                      onClick={() => void handleResendVerification(verificationPendingEmail)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-blue-500/40 bg-blue-600/20 hover:bg-blue-600/30 px-3 py-1.5 text-xs font-bold text-blue-200 transition-colors disabled:opacity-50"
                    >
                      <Mail size={14} />
                      <span>
                        {resendingVerification
                          ? t.resendingVerification
                          : t.resendVerificationButton}
                      </span>
                    </button>
                    {resendSuccess && (
                      <p className="text-xs font-semibold text-emerald-300">
                        {t.resendVerificationSuccess}
                      </p>
                    )}
                  </div>
                )}
            </div>
          )}

          {(mode === 'sign-in' || mode === 'sign-up') &&
            PROVIDER_META.some(provider => socialProviders[provider.id]) && (
            <div className="space-y-3">
              <div className="space-y-2.5">
                {PROVIDER_META.filter(provider => socialProviders[provider.id]).map(provider => {
                  const isBusy = socialLoading === provider.id;
                  return (
                    <button
                      key={provider.id}
                      type="button"
                      disabled={submitting || socialLoading !== null}
                      onClick={() => void handleSocialSignIn(provider.id)}
                      className="flex w-full items-center justify-center gap-2.5 rounded-2xl border border-slate-700/80 bg-slate-950 px-4 py-2.5 text-sm font-bold text-slate-100 transition-colors hover:border-slate-600 hover:bg-slate-800/80 disabled:opacity-50"
                    >
                      <SocialProviderIcon provider={provider.id} />
                      <span>{isBusy ? t.redirecting : t.providerLabels[provider.id]}</span>
                    </button>
                  );
                })}
              </div>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-slate-800" />
                <span className="mx-3 shrink-0 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {t.orContinueWithEmail}
                </span>
                <div className="flex-grow border-t border-slate-800" />
              </div>
            </div>
          )}

          {/* SIGN IN */}
          {mode === 'sign-in' && (
            <form noValidate onSubmit={handleSignIn} className="space-y-4">
              <div>
                <label htmlFor={emailId} className="mb-1.5 block text-xs font-bold text-slate-300">
                  {t.emailLabel}
                </label>
                <div className="relative">
                  <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    id={emailId}
                    type="email"
                    required
                    autoComplete="email"
                    placeholder={t.emailPlaceholder}
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="w-full min-w-0 rounded-2xl border border-slate-800 bg-slate-950 pl-10 pr-4 py-2.5 text-sm font-medium text-white placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label htmlFor={passwordId} className="text-xs font-bold text-slate-300">
                    {t.passwordLabel}
                  </label>
                  <button
                    type="button"
                    onClick={() => switchMode('forgot-password')}
                    className="text-xs font-bold text-blue-400 hover:text-blue-300"
                  >
                    {t.forgotPasswordLink}
                  </button>
                </div>
                <div className="relative">
                  <Lock size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    id={passwordId}
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    placeholder={t.passwordPlaceholder}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full min-w-0 rounded-2xl border border-slate-800 bg-slate-950 pl-10 pr-11 py-2.5 text-sm font-medium text-white placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? t.hidePasswordAria : t.showPasswordAria}
                    onClick={() => setShowPassword(previous => !previous)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || socialLoading !== null}
                className="w-full rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 px-4 py-3 text-sm font-black text-white shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
              >
                <span>{submitting ? t.signingIn : t.signInButton}</span>
                {!submitting && <ArrowRight size={16} />}
              </button>

              <p className="text-center text-xs text-slate-400 pt-1">
                {t.newToApp}{' '}
                <button
                  type="button"
                  onClick={() => switchMode('sign-up')}
                  className="font-bold text-blue-400 hover:text-blue-300"
                >
                  {t.createAnAccount}
                </button>
              </p>
            </form>
          )}

          {/* SIGN UP */}
          {mode === 'sign-up' && verificationPendingEmail ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/25 p-4 space-y-2">
                <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold uppercase tracking-wider">
                  <CheckCircle2 size={16} /> {t.verifyEmailHeading}
                </div>
                <h2 className="text-lg font-black text-white">{t.verifyEmailTitle}</h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {t.verifyEmailBodyBefore}
                  <strong className="text-white">{verificationPendingEmail}</strong>
                  {t.verifyEmailBodyAfter}
                </p>
                {resendSuccess && (
                  <p className="text-xs font-bold text-emerald-300 pt-1">
                    {t.resendVerificationSuccess}
                  </p>
                )}
              </div>

              <button
                type="button"
                disabled={resendingVerification}
                onClick={() => void handleResendVerification(verificationPendingEmail)}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 hover:bg-blue-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition-colors disabled:opacity-50"
              >
                <Mail size={16} />
                <span>
                  {resendingVerification
                    ? t.resendingVerification
                    : t.resendVerificationButton}
                </span>
              </button>

              <button
                type="button"
                onClick={() => switchMode('sign-in')}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-800 hover:bg-slate-700 px-5 py-2.5 text-xs sm:text-sm font-bold text-slate-200 transition-colors"
              >
                <ArrowLeft size={15} />
                <span>{t.backToSignIn}</span>
              </button>
            </div>
          ) : mode === 'sign-up' && (
            <form noValidate onSubmit={handleSignUp} className="space-y-4">
              <div>
                <label htmlFor={nameId} className="mb-1.5 block text-xs font-bold text-slate-300">
                  {t.fullNameLabel}
                </label>
                <div className="relative">
                  <User size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    id={nameId}
                    type="text"
                    required
                    autoComplete="name"
                    placeholder={t.fullNamePlaceholder}
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="w-full min-w-0 rounded-2xl border border-slate-800 bg-slate-950 pl-10 pr-4 py-2.5 text-sm font-medium text-white placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor={emailId} className="mb-1.5 block text-xs font-bold text-slate-300">
                  {t.emailLabel}
                </label>
                <div className="relative">
                  <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    id={emailId}
                    type="email"
                    required
                    autoComplete="email"
                    placeholder={t.emailPlaceholder}
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="w-full min-w-0 rounded-2xl border border-slate-800 bg-slate-950 pl-10 pr-4 py-2.5 text-sm font-medium text-white placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor={passwordId} className="mb-1.5 block text-xs font-bold text-slate-300">
                  {t.passwordMinLabel}
                </label>
                <div className="relative">
                  <Lock size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    id={passwordId}
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    placeholder={t.passwordMinPlaceholder}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full min-w-0 rounded-2xl border border-slate-800 bg-slate-950 pl-10 pr-11 py-2.5 text-sm font-medium text-white placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? t.hidePasswordAria : t.showPasswordAria}
                    onClick={() => setShowPassword(previous => !previous)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor={confirmPasswordId} className="mb-1.5 block text-xs font-bold text-slate-300">
                  {t.confirmPasswordLabel}
                </label>
                <div className="relative">
                  <Lock size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    id={confirmPasswordId}
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    placeholder={t.confirmPasswordPlaceholder}
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    className="w-full min-w-0 rounded-2xl border border-slate-800 bg-slate-950 pl-10 pr-4 py-2.5 text-sm font-medium text-white placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || socialLoading !== null}
                className="w-full rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 px-4 py-3 text-sm font-black text-white shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
              >
                <span>{submitting ? t.creatingAccount : t.createAccountButton}</span>
                {!submitting && <ArrowRight size={16} />}
              </button>

              <p className="text-center text-xs text-slate-400 pt-1">
                {t.alreadyHaveAccount}{' '}
                <button
                  type="button"
                  onClick={() => switchMode('sign-in')}
                  className="font-bold text-blue-400 hover:text-blue-300"
                >
                  {t.signInLink}
                </button>
              </p>
            </form>
          )}

          {/* FORGOT PASSWORD */}
          {mode === 'forgot-password' && (
            <div className="space-y-4">
              {forgotSent ? (
                <div
                  role="status"
                  className="rounded-2xl border border-emerald-500/40 bg-emerald-950/25 p-4 text-xs sm:text-sm text-emerald-200 flex items-start gap-2.5"
                >
                  <CheckCircle2 size={18} className="text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    {t.forgotSentBefore}
                    <strong className="text-white">{email.trim()}</strong>
                    {t.forgotSentAfter}
                  </span>
                </div>
              ) : (
                <form noValidate onSubmit={handleForgotPassword} className="space-y-4">
                  <div>
                    <label htmlFor={emailId} className="mb-1.5 block text-xs font-bold text-slate-300">
                      {t.emailLabel}
                    </label>
                    <div className="relative">
                      <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                      <input
                        id={emailId}
                        type="email"
                        required
                        autoComplete="email"
                        placeholder={t.emailPlaceholder}
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        className="w-full min-w-0 rounded-2xl border border-slate-800 bg-slate-950 pl-10 pr-4 py-2.5 text-sm font-medium text-white placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 px-4 py-3 text-sm font-black text-white shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                  >
                    <span>{submitting ? t.sendingInstructions : t.sendResetInstructions}</span>
                    {!submitting && <ArrowRight size={16} />}
                  </button>
                </form>
              )}

              <button
                type="button"
                onClick={() => switchMode('sign-in')}
                className="inline-flex items-center justify-center gap-1.5 w-full rounded-2xl border border-slate-800 bg-slate-950 px-4 py-2.5 text-xs font-bold text-slate-300 hover:border-slate-700 hover:text-white transition-colors"
              >
                <ArrowLeft size={14} />
                <span>{t.backToSignIn}</span>
              </button>
            </div>
          )}

          {/* RESET PASSWORD */}
          {mode === 'reset-password' && (
            <div className="space-y-4">
              {resetSuccess ? (
                <div className="space-y-4">
                  <div
                    role="status"
                    className="rounded-2xl border border-emerald-500/40 bg-emerald-950/25 p-4 text-xs sm:text-sm text-emerald-200 flex items-start gap-2.5"
                  >
                    <CheckCircle2 size={18} className="text-emerald-400 shrink-0 mt-0.5" />
                    <span>{t.resetSuccessMessage}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => switchMode('sign-in', { clearResetState: true })}
                    className="w-full rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 px-4 py-3 text-sm font-black text-white shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 transition-all"
                  >
                    <span>{t.signInWithNewPassword}</span>
                    <ArrowRight size={16} />
                  </button>
                </div>
              ) : invalidResetMessage ? (
                <div className="space-y-4">
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-2xl border border-rose-500/40 bg-rose-950/30 px-4 py-3 text-xs sm:text-sm text-rose-200"
                  >
                    <AlertCircle size={17} className="text-rose-400 shrink-0 mt-0.5" />
                    <span>{invalidResetMessage}</span>
                  </div>
                  <div className="flex flex-col gap-2.5">
                    <button
                      type="button"
                      onClick={() => switchMode('forgot-password', { clearResetState: true })}
                      className="w-full rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 px-4 py-3 text-sm font-black text-white shadow-lg shadow-blue-600/25 transition-all"
                    >
                      {t.requestNewResetLink}
                    </button>
                    <button
                      type="button"
                      onClick={() => switchMode('sign-in', { clearResetState: true })}
                      className="inline-flex items-center justify-center gap-1.5 w-full rounded-2xl border border-slate-800 bg-slate-950 px-4 py-2.5 text-xs font-bold text-slate-300 hover:border-slate-700 hover:text-white transition-colors"
                    >
                      <ArrowLeft size={14} />
                      <span>{t.backToSignIn}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <form noValidate onSubmit={handleResetPassword} className="space-y-4">
                  <div>
                    <label htmlFor={passwordId} className="mb-1.5 block text-xs font-bold text-slate-300">
                      {t.newPasswordMinLabel}
                    </label>
                    <div className="relative">
                      <Lock size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                      <input
                        id={passwordId}
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        placeholder={t.passwordMinPlaceholder}
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        className="w-full min-w-0 rounded-2xl border border-slate-800 bg-slate-950 pl-10 pr-11 py-2.5 text-sm font-medium text-white placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? t.hidePasswordAria : t.showPasswordAria}
                        onClick={() => setShowPassword(previous => !previous)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-white"
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label htmlFor={confirmPasswordId} className="mb-1.5 block text-xs font-bold text-slate-300">
                      {t.confirmNewPasswordLabel}
                    </label>
                    <div className="relative">
                      <Lock size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                      <input
                        id={confirmPasswordId}
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        placeholder={t.confirmNewPasswordPlaceholder}
                        value={confirmPassword}
                        onChange={e => setConfirmPassword(e.target.value)}
                        className="w-full min-w-0 rounded-2xl border border-slate-800 bg-slate-950 pl-10 pr-4 py-2.5 text-sm font-medium text-white placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 px-4 py-3 text-sm font-black text-white shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                  >
                    <span>{submitting ? t.updatingPassword : t.updatePasswordButton}</span>
                    {!submitting && <ArrowRight size={16} />}
                  </button>

                  <button
                    type="button"
                    onClick={() => switchMode('sign-in', { clearResetState: true })}
                    className="inline-flex items-center justify-center gap-1.5 w-full rounded-2xl border border-slate-800 bg-slate-950 px-4 py-2.5 text-xs font-bold text-slate-300 hover:border-slate-700 hover:text-white transition-colors"
                  >
                    <ArrowLeft size={14} />
                    <span>{t.backToSignIn}</span>
                  </button>
                </form>
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

export default AuthScreen;
