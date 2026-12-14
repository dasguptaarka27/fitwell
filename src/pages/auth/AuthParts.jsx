import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/ui/Icon';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Sheet from '../../components/ui/Sheet';
import { Radio } from '../../components/ui/Controls';
import { FormError, Alert } from '../../components/ui/States';
import { useToast } from '../../components/ui/Toast';
import { api } from '../../api';
import { fieldError, useMutation } from '../../lib/hooks';

/* ── Password field with show / hide ────────────────────────────────────── */
export function PasswordInput({ label = 'Password', value, onChange, error, hint, autoComplete = 'current-password', ...rest }) {
  const [show, setShow] = useState(false);
  return (
    <Input
      label={label}
      type={show ? 'text' : 'password'}
      value={value}
      onChange={onChange}
      status={error ? 'error' : 'default'}
      hint={error || hint}
      autoComplete={autoComplete}
      trailing={
        <button type="button" onClick={() => setShow((s) => !s)} className="t-label-s text-brand" aria-label={show ? 'Hide password' : 'Show password'}>
          {show ? 'Hide' : 'Show'}
        </button>
      }
      {...rest}
    />
  );
}

const strength = (pw) => {
  let s = 0;
  if (pw.length >= 8) s += 1;
  if (/[a-z]/i.test(pw) && /\d/.test(pw)) s += 1;
  if (pw.length >= 12 || /[^a-z0-9]/i.test(pw)) s += 1;
  return s;
};
export function StrengthMeter({ value }) {
  if (!value) return null;
  const s = strength(value);
  const label = ['Too weak', 'Weak', 'Good', 'Strong'][s];
  return (
    <div className="flex items-center gap-2" aria-live="polite">
      <div className="flex flex-1 gap-1">
        {[0, 1, 2].map((i) => (
          <span key={i} className={`h-1 flex-1 rounded-full ${i < s ? (s >= 2 ? 'bg-brand' : 'bg-accent') : 'bg-track'}`} />
        ))}
      </div>
      <span className="t-caption text-tertiary">{label}</span>
    </div>
  );
}

/* ── Email + password (sign in or sign up) ─────────────────────────────── */
export function EmailForm({ role, mode, onDone, fields: extra, initialEmail = '' }) {
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [confirmErr, setConfirmErr] = useState(null);
  const m = useMutation((payload) => (mode === 'signup' ? api.auth.signUp(payload) : api.auth.signIn(payload)));
  const submit = async (e) => {
    e.preventDefault();
    setConfirmErr(null);
    if (mode === 'signup' && password !== confirm) {
      setConfirmErr('Passwords don’t match.');
      return;
    }
    try {
      const res = await m.run({ role, email, password, ...(extra?.values || {}) });
      onDone(res);
    } catch {
      /* shown below */
    }
  };
  const err = m.error;
  const general = err && !['email', 'password', ...(extra?.names || [])].includes(err.field) ? err : null;
  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      {extra?.render?.(err)}
      <Input label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" status={fieldError(err, 'email') ? 'error' : 'default'} hint={fieldError(err, 'email')} />
      <PasswordInput
        value={password}
        onChange={setPassword}
        error={fieldError(err, 'password')}
        autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
        hint={mode === 'signup' ? 'At least 8 characters, with a letter and a number.' : undefined}
      />
      {mode === 'signup' && (
        <>
          <StrengthMeter value={password} />
          <PasswordInput label="Confirm password" value={confirm} onChange={setConfirm} error={confirmErr} autoComplete="new-password" />
        </>
      )}
      {mode === 'signin' && (
        <Link to="/forgot-password" state={{ role, email }} className="-mt-1 w-fit t-label-s text-brand">
          Forgot password?
        </Link>
      )}
      {err?.code === 'no_account' && (
        <Alert tone="info" title="New to Fitwell?">
          Create an account with this email instead — it takes under a minute.
        </Alert>
      )}
      <FormError error={general} />
      <Button type="submit" full loading={m.loading} loadingText={mode === 'signup' ? 'Creating account…' : 'Signing in…'}>
        {mode === 'signup' ? 'Create account' : 'Sign in'}
      </Button>
    </form>
  );
}

/* ── Phone + OTP ────────────────────────────────────────────────────────── */
export function PhoneOtp({ role, onDone }) {
  const toast = useToast();
  const [phone, setPhone] = useState('');
  const [sent, setSent] = useState(null); // { sentTo, code, isNew }
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [wait, setWait] = useState(0);
  const refs = useRef([]);
  const send = useMutation(() => api.auth.requestOtp({ phone, role }));
  const verify = useMutation((c) => api.auth.verifyOtp({ phone, code: c, role }));

  useEffect(() => {
    if (wait <= 0) return undefined;
    const id = setTimeout(() => setWait((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  const request = async () => {
    try {
      const r = await send.run();
      setSent(r);
      setWait(r.retryIn);
      setCode(['', '', '', '', '', '']);
      verify.reset();
      toast.info(`Demo SMS to ${r.sentTo}: your Fitwell code is ${r.code}`, { duration: 9000 });
      setTimeout(() => refs.current[0]?.focus(), 50);
    } catch (e) {
      if (e.retryIn) setWait(e.retryIn);
    }
  };
  const submit = async (digits) => {
    const c = digits.join('');
    if (c.length !== 6) return;
    try {
      onDone(await verify.run(c));
    } catch {
      setCode(['', '', '', '', '', '']);
      setTimeout(() => refs.current[0]?.focus(), 50);
    }
  };
  const setDigit = (i, v) => {
    const clean = v.replace(/\D/g, '');
    const next = [...code];
    if (clean.length > 1) {
      clean.slice(0, 6 - i).split('').forEach((ch, k) => (next[i + k] = ch));
      setCode(next);
      refs.current[Math.min(5, i + clean.length)]?.focus();
      if (next.every(Boolean)) submit(next);
      return;
    }
    next[i] = clean;
    setCode(next);
    if (clean && i < 5) refs.current[i + 1]?.focus();
    if (next.every(Boolean)) submit(next);
  };
  const phoneErr = fieldError(send.error, 'phone');
  const codeErr = fieldError(verify.error, 'code');
  const firstEmpty = code.findIndex((d) => d === '');

  if (!sent) {
    return (
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          request();
        }}
        noValidate
      >
        <div className="flex flex-col gap-1.5">
          <label htmlFor="phone" className="t-label text-secondary">
            Mobile number
          </label>
          <div className={`flex h-13 items-center gap-3 rounded-md bg-surface px-4 ${phoneErr ? 'border-[1.5px] border-danger' : 'border border-default focus-within:border-2 focus-within:border-focus'}`}>
            <span className="flex items-center gap-1.5">
              <span className="t-label-s text-tertiary">IN</span>
              <span className="t-body-strong text-primary">+91</span>
            </span>
            <span className="h-6 w-px bg-rule" aria-hidden />
            <input
              id="phone"
              inputMode="tel"
              autoComplete="tel-national"
              placeholder="98765 43210"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/[^\d ]/g, '').slice(0, 11))}
              className="min-w-0 flex-1 bg-transparent t-body text-primary outline-none placeholder:text-tertiary"
              aria-invalid={!!phoneErr}
            />
            {phone.replace(/\D/g, '').length === 10 && !phoneErr && <Icon name="check" size={18} className="text-icon-brand" />}
          </div>
          {phoneErr && <p className="t-caption text-danger">{phoneErr}</p>}
        </div>
        <FormError error={send.error && !send.error.field ? send.error : null} />
        <Button type="submit" full loading={send.loading} loadingText="Sending code…" disabled={phone.replace(/\D/g, '').length < 10 || wait > 0}>
          {wait > 0 ? `Try again in ${wait}s` : 'Send code'}
        </Button>
      </form>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2 rounded-md bg-brand-muted p-3">
        <Icon name="phone" size={16} className="text-icon-brand" />
        <span className="flex-1 t-label-s text-primary">Code sent to {sent.sentTo}</span>
        <button type="button" className="t-label-s text-brand" onClick={() => setSent(null)}>
          Change
        </button>
      </div>
      <div className="flex flex-col gap-2">
        <span className="t-label text-secondary" id="otp-label">
          6-digit code
        </span>
        <div className="flex gap-2" role="group" aria-labelledby="otp-label">
          {code.map((d, i) => (
            <input
              key={i}
              ref={(el) => (refs.current[i] = el)}
              aria-label={`Digit ${i + 1}`}
              inputMode="numeric"
              autoComplete={i === 0 ? 'one-time-code' : 'off'}
              value={d}
              disabled={verify.loading}
              onChange={(e) => setDigit(i, e.target.value)}
              onKeyDown={(e) => e.key === 'Backspace' && !d && i > 0 && refs.current[i - 1]?.focus()}
              className={`h-14 w-full min-w-0 rounded-md text-center t-num-m text-primary outline-none caret-[var(--fw-color-border-focus)] focus:border-2 focus:border-focus ${
                codeErr ? 'border-[1.5px] border-danger bg-surface' : d ? 'border border-default bg-surface' : i === firstEmpty ? 'border-2 border-focus bg-subtle' : 'bg-subtle'
              }`}
            />
          ))}
        </div>
        {codeErr && <p className="t-caption text-danger" role="alert">{codeErr}</p>}
        <div className="flex items-center justify-between">
          <span className="t-caption text-tertiary">{verify.loading ? 'Checking…' : 'We’ll fill it in automatically on most phones.'}</span>
          <button type="button" className="t-label-s text-brand disabled:text-tertiary" disabled={wait > 0 || send.loading} onClick={request}>
            {send.loading ? 'Sending…' : wait > 0 ? `Resend in 0:${String(wait).padStart(2, '0')}` : 'Resend code'}
          </button>
        </div>
      </div>
      <FormError error={verify.error && !verify.error.field ? verify.error : null} />
      <Button full onClick={() => submit(code)} loading={verify.loading} loadingText="Verifying…" disabled={code.some((x) => !x)}>
        Verify & continue
      </Button>
    </div>
  );
}

/* ── Google / Apple (simulated provider sheets) ─────────────────────────── */
const GOOGLE_ACCOUNTS = {
  client: [{ name: 'Sana Kapoor', email: 'sana.kapoor@gmail.com' }],
  practitioner: [{ name: 'Riya Agarwal', email: 'riya@calmpractice.in' }],
};

function GoogleMark() {
  return (
    <span aria-hidden className="flex h-5 w-5 items-center justify-center rounded-full bg-surface t-label-s font-bold text-brand" style={{ fontFamily: 'Arial, sans-serif' }}>
      G
    </span>
  );
}
function AppleMark() {
  return (
    <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <path d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9-.1 0-2.7-1-2.7-4.1zM13.9 5c.7-.9 1.2-2 1-3.2-1 0-2.3.7-3 1.6-.7.8-1.3 2-1.1 3.1 1.2.1 2.3-.6 3.1-1.5z" />
    </svg>
  );
}

export function SsoButtons({ role, onDone, compact }) {
  const [provider, setProvider] = useState(null);
  const [other, setOther] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', hide: false });
  const toast = useToast();
  const m = useMutation((p) => api.auth.sso({ ...p, role }));
  const close = (cancelled) => {
    if (m.loading) return;
    setProvider(null);
    setOther(false);
    m.reset();
    if (cancelled) toast.info(`${provider === 'apple' ? 'Apple' : 'Google'} sign-in cancelled.`);
  };
  const go = async (identity) => {
    try {
      const res = await m.run({ provider, ...identity });
      setProvider(null);
      setOther(false);
      onDone(res);
    } catch {
      /* shown in sheet */
    }
  };
  const accounts = GOOGLE_ACCOUNTS[role] || [];
  return (
    <>
      <div className={`grid gap-2.5 ${compact ? 'grid-cols-2' : ''}`}>
        <Button full variant="secondary" onClick={() => setProvider('google')}>
          <GoogleMark />
          Continue with Google
        </Button>
        <Button full variant="secondary" onClick={() => setProvider('apple')}>
          <AppleMark />
          Continue with Apple
        </Button>
      </div>
      <Sheet
        open={!!provider}
        onClose={() => close(true)}
        width="lg:w-[440px]"
        labelledBy="sso-title"
        title={
          <div className="flex items-center gap-2.5">
            {provider === 'apple' ? <AppleMark /> : <GoogleMark />}
            <span className="t-label text-secondary">{provider === 'apple' ? 'Sign in with Apple' : 'Sign in with Google'} · demo</span>
          </div>
        }
      >
        <div className="flex flex-col gap-4">
          <h2 id="sso-title" className="t-h2 text-primary">
            {provider === 'apple' ? 'Use your Apple ID with Fitwell' : 'Choose an account'}
          </h2>
          <p className="t-caption text-tertiary">This stands in for the {provider === 'apple' ? 'Apple' : 'Google'} window. Fitwell receives your name and email.</p>
          {provider === 'google' && !other && (
            <div className="flex flex-col gap-2">
              {accounts.map((a) => (
                <button key={a.email} type="button" disabled={m.loading} onClick={() => go({ email: a.email, name: a.name })} className="flex items-center gap-3 rounded-md border border-subtle p-3 text-left hover:bg-brand-muted disabled:opacity-60">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-subtle t-label text-brand">{a.name[0]}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block t-label text-primary">{a.name}</span>
                    <span className="block t-caption text-tertiary">{a.email}</span>
                  </span>
                  {m.loading && <span className="t-caption text-tertiary">Signing in…</span>}
                </button>
              ))}
              <button type="button" onClick={() => setOther(true)} className="flex items-center gap-3 rounded-md border border-dashed border-strong p-3 text-left t-label text-brand">
                <Icon name="plus" size={16} /> Use another account
              </button>
            </div>
          )}
          {(provider === 'apple' || other) && (
            <form
              className="flex flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                go({ name: form.name, email: form.email, hideEmail: provider === 'apple' && form.hide });
              }}
            >
              <Input label="Name" value={form.name} onChange={(v) => setForm((f) => ({ ...f, name: v }))} autoComplete="name" />
              {!(provider === 'apple' && form.hide) && (
                <Input label={provider === 'apple' ? 'Apple ID email' : 'Google email'} type="email" value={form.email} onChange={(v) => setForm((f) => ({ ...f, email: v }))} status={fieldError(m.error, 'email') ? 'error' : 'default'} hint={fieldError(m.error, 'email')} />
              )}
              {provider === 'apple' && (
                <div className="flex flex-col gap-2 rounded-md bg-subtle p-3">
                  {[
                    [false, 'Share my email'],
                    [true, 'Hide my email (Apple relays it)'],
                  ].map(([v, l]) => (
                    <button key={l} type="button" onClick={() => setForm((f) => ({ ...f, hide: v }))} className="flex items-center gap-2.5 text-left t-label text-primary">
                      <Radio checked={form.hide === v} />
                      {l}
                    </button>
                  ))}
                </div>
              )}
              <FormError error={m.error && !m.error.field ? m.error : null} />
              <Button type="submit" full loading={m.loading} loadingText="Signing in…" disabled={!form.name.trim() || (!form.hide && !form.email.trim())}>
                Continue
              </Button>
            </form>
          )}
          {provider === 'google' && !other && <FormError error={m.error} />}
          <Button variant="ghost" size="M" onClick={() => close(true)} disabled={m.loading}>
            Cancel
          </Button>
        </div>
      </Sheet>
    </>
  );
}

export function OrRule() {
  return (
    <div className="flex items-center gap-3">
      <span className="h-px flex-1 bg-rule" />
      <span className="t-caption text-tertiary">or</span>
      <span className="h-px flex-1 bg-rule" />
    </div>
  );
}
