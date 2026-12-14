import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Icon from '../../components/ui/Icon';
import { Segmented } from '../../components/ui/Controls';
import { AuthSplit, ClientBrandPanel } from '../../components/layout/AuthLayout';
import { MobileTopBar } from '../../components/layout/MobileChrome';
import { Overline } from '../../components/ui/Surface';
import { EmailForm, PhoneOtp, SsoButtons, OrRule } from '../auth/AuthParts';

export function PrivacyNote({ title, body }) {
  return (
    <div className="flex items-center gap-3 rounded-lg bg-brand-muted p-4">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-subtle text-icon-brand">
        <Icon name="lock" size={18} />
      </span>
      <div>
        <p className="t-body-strong text-primary">{title}</p>
        <p className="t-caption text-secondary">{body}</p>
      </div>
    </div>
  );
}

/** C0b Sign in / create account — phone OTP, email + password, Google or Apple. */
export default function SignIn() {
  const navigate = useNavigate();
  const loc = useLocation();
  const [mode, setMode] = useState(loc.state?.mode === 'signin' ? 'signin' : loc.state?.mode === 'signup' ? 'signup' : 'signin');
  const [method, setMethod] = useState('phone');
  const from = loc.state?.from;

  const done = ({ user, isNew }) => {
    if (isNew || !user.first) navigate('/about-you', { replace: true, state: { from, onboarding: true } });
    else navigate(from || '/home', { replace: true });
  };

  return (
    <AuthSplit panel={<ClientBrandPanel />}>
      <MobileTopBar title="" onBack={() => navigate('/')} />
      <div className="flex flex-col gap-6 px-5 pb-10 pt-4 lg:p-0">
        <div className="flex flex-col gap-2">
          <Overline tone="brand">{mode === 'signup' ? 'Step 1 of 3 · under a minute' : 'Welcome back'}</Overline>
          <h1 className="t-h1 text-primary">{mode === 'signup' ? 'Create your account' : 'Sign in to Fitwell'}</h1>
          <p className="t-body text-secondary">
            {method === 'phone' ? 'We’ll text a 6-digit code. No spam, no calls — ever.' : mode === 'signup' ? 'Use an email you check — receipts go there.' : 'Use the email and password you signed up with.'}
          </p>
        </div>
        <Segmented
          options={[
            { value: 'phone', label: 'Mobile number', icon: 'phone' },
            { value: 'email', label: 'Email', icon: 'message' },
          ]}
          value={method}
          onChange={setMethod}
        />
        {method === 'phone' ? (
          <PhoneOtp role="client" onDone={done} />
        ) : (
          <EmailForm key={mode} role="client" mode={mode} onDone={done} />
        )}
        <OrRule />
        <SsoButtons role="client" onDone={done} />
        <p className="flex flex-wrap justify-center gap-1.5 t-label">
          {method === 'phone' ? (
            <span className="text-secondary">New numbers get an account automatically.</span>
          ) : mode === 'signup' ? (
            <>
              <span className="text-secondary">Already have an account?</span>
              <button type="button" className="text-brand" onClick={() => setMode('signin')}>
                Sign in
              </button>
            </>
          ) : (
            <>
              <span className="text-secondary">New to Fitwell?</span>
              <button type="button" className="text-brand" onClick={() => setMode('signup')}>
                Create an account
              </button>
            </>
          )}
        </p>
        <PrivacyNote title="Private by default" body="Psychologists only see what you choose to share in a request." />
        <p className="text-center t-caption text-tertiary">
          Are you a psychologist?{' '}
          <button type="button" className="t-label-s text-brand" onClick={() => navigate('/practice/sign-in')}>
            Sign in to your practice
          </button>
        </p>
      </div>
    </AuthSplit>
  );
}
