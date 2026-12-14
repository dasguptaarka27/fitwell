import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Segmented } from '../../components/ui/Controls';
import { Overline } from '../../components/ui/Surface';
import { AuthSplit, PracticeBrandPanel } from '../../components/layout/AuthLayout';
import { MobileTopBar } from '../../components/layout/MobileChrome';
import { EmailForm, PhoneOtp, SsoButtons, OrRule } from '../auth/AuthParts';

/** Practice sign-in — email + password, mobile OTP, Google or Apple. */
export default function PracticeSignIn() {
  const navigate = useNavigate();
  const loc = useLocation();
  const [method, setMethod] = useState('email');
  const done = ({ isNew }) => navigate(isNew ? '/practice/about-you' : loc.state?.from || '/practice/dashboard', { replace: true });
  return (
    <AuthSplit panel={<PracticeBrandPanel />} formWidth="lg:w-[460px]">
      <MobileTopBar title="" onBack={() => navigate('/practice')} />
      <div className="flex flex-col gap-6 px-5 pb-8 pt-4 lg:p-0">
        <div className="flex flex-col gap-2">
          <Overline tone="brand">Fitwell for psychologists</Overline>
          <h1 className="t-h1 text-primary">Sign in to your practice</h1>
        </div>
        <Segmented
          options={[
            { value: 'email', label: 'Email', icon: 'message' },
            { value: 'phone', label: 'Mobile number', icon: 'phone' },
          ]}
          value={method}
          onChange={setMethod}
        />
        {method === 'email' ? <EmailForm role="practitioner" mode="signin" onDone={done} /> : <PhoneOtp role="practitioner" onDone={done} />}
        <OrRule />
        <SsoButtons role="practitioner" onDone={done} />
        <p className="flex justify-center gap-1.5 t-label">
          <span className="text-secondary">New to Fitwell?</span>
          <Link to="/practice" className="text-brand">
            Set up your practice
          </Link>
        </p>
        <p className="text-center t-caption text-tertiary">
          Looking for therapy?{' '}
          <Link to="/sign-in" className="t-label-s text-brand">
            Client sign-in
          </Link>
        </p>
      </div>
    </AuthSplit>
  );
}
