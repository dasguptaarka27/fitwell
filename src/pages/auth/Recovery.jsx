import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import Icon from '../../components/ui/Icon';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { Overline } from '../../components/ui/Surface';
import { FormError, Alert, Spinner, ErrorState } from '../../components/ui/States';
import { AuthSplit, ClientBrandPanel, PracticeBrandPanel } from '../../components/layout/AuthLayout';
import { MobileTopBar } from '../../components/layout/MobileChrome';
import { PasswordInput, StrengthMeter } from './AuthParts';
import { api } from '../../api';
import { fieldError, useMutation, useQuery } from '../../lib/hooks';
import { useToast } from '../../components/ui/Toast';

/** Forgot password — request a reset link (shown inline here, since this demo has no email inbox). */
export function ForgotPassword() {
  const loc = useLocation();
  const navigate = useNavigate();
  const role = loc.state?.role || 'client';
  const [email, setEmail] = useState(loc.state?.email || '');
  const m = useMutation(() => api.auth.forgotPassword({ email }));
  const [res, setRes] = useState(null);
  const panel = role === 'practitioner' ? <PracticeBrandPanel /> : <ClientBrandPanel />;
  const back = role === 'practitioner' ? '/practice/sign-in' : '/sign-in';
  return (
    <AuthSplit panel={panel}>
      <MobileTopBar title="" onBack={() => navigate(back)} />
      <div className="flex flex-col gap-6 px-5 pb-8 pt-4 lg:p-0">
        <div className="flex flex-col gap-2">
          <Overline tone="brand">Account recovery</Overline>
          <h1 className="t-h1 text-primary">{res ? 'Check your email' : 'Reset your password'}</h1>
          <p className="t-body text-secondary">
            {res ? `If an account exists for ${email}, we’ve sent a link to reset the password. It works for 30 minutes.` : 'Enter the email you signed up with and we’ll send you a reset link.'}
          </p>
        </div>
        {!res ? (
          <form
            className="flex flex-col gap-4"
            noValidate
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                setRes(await m.run());
              } catch {
                /* shown */
              }
            }}
          >
            <Input label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" status={fieldError(m.error, 'email') ? 'error' : 'default'} hint={fieldError(m.error, 'email')} />
            <FormError error={m.error && !m.error.field ? m.error : null} />
            <Button type="submit" full loading={m.loading} loadingText="Sending…">
              Send reset link
            </Button>
          </form>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3 rounded-lg bg-brand-subtle p-4">
              <Icon name="message" size={20} className="text-icon-brand" />
              <p className="t-label text-primary">Email sent to {email}</p>
            </div>
            {res.token ? (
              <Alert tone="warning" title="Demo inbox">
                This demo can’t send real email.{' '}
                <Link to={`/reset-password?token=${res.token}`} className="t-label-s text-brand">
                  Open the reset link
                </Link>
              </Alert>
            ) : (
              <Alert tone="info">No account uses this email, so no link was sent. Check for typos, or create an account.</Alert>
            )}
            <Button variant="secondary" full onClick={() => setRes(null)}>
              Use a different email
            </Button>
          </div>
        )}
        <Link to={back} className="mx-auto t-label text-brand">
          Back to sign in
        </Link>
      </div>
    </AuthSplit>
  );
}

export function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const navigate = useNavigate();
  const toast = useToast();
  const check = useQuery(() => api.auth.checkResetToken({ token }), [token], { live: false });
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [mismatch, setMismatch] = useState(false);
  const m = useMutation(() => api.auth.resetPassword({ token, password: pw }));
  const role = check.data?.role;
  return (
    <AuthSplit panel={role === 'practitioner' ? <PracticeBrandPanel /> : <ClientBrandPanel />}>
      <div className="flex flex-col gap-6 px-5 pb-8 pt-10 lg:p-0">
        {check.loading ? (
          <div className="flex items-center gap-3 t-body text-secondary">
            <Spinner /> Checking your link…
          </div>
        ) : check.error ? (
          <ErrorState error={check.error} title="This link doesn’t work any more" onRetry={check.error.code === 'invalid_token' ? undefined : check.reload}>
          </ErrorState>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              <Overline tone="brand">Account recovery</Overline>
              <h1 className="t-h1 text-primary">Choose a new password</h1>
              <p className="t-body text-secondary">For {check.data.email}</p>
            </div>
            <form
              className="flex flex-col gap-4"
              noValidate
              onSubmit={async (e) => {
                e.preventDefault();
                setMismatch(false);
                if (pw !== confirm) return setMismatch(true);
                try {
                  const res = await m.run();
                  toast.success('Password updated — you’re signed in.');
                  navigate(res.user.role === 'practitioner' ? '/practice/dashboard' : '/home', { replace: true });
                } catch {
                  /* shown */
                }
                return undefined;
              }}
            >
              <PasswordInput label="New password" value={pw} onChange={setPw} autoComplete="new-password" error={fieldError(m.error, 'password')} hint="At least 8 characters, with a letter and a number." />
              <StrengthMeter value={pw} />
              <PasswordInput label="Confirm new password" value={confirm} onChange={setConfirm} autoComplete="new-password" error={mismatch ? 'Passwords don’t match.' : undefined} />
              <FormError error={m.error && !m.error.field ? m.error : null} />
              <Button type="submit" full loading={m.loading} loadingText="Saving…">
                Save and sign in
              </Button>
            </form>
          </>
        )}
        {check.error && (
          <Button variant="secondary" to="/forgot-password">
            Request a new link
          </Button>
        )}
      </div>
    </AuthSplit>
  );
}
