import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Logo from '../../components/ui/Logo';
import Input from '../../components/ui/Input';
import { ChipGroup } from '../../components/ui/Chip';
import { Glow } from '../../components/ui/Surface';
import { AuthSplit, PracticeBrandPanel, PracticeStills, PracticeValueTiles } from '../../components/layout/AuthLayout';
import { EmailForm, SsoButtons, OrRule } from '../auth/AuthParts';
import { options } from '../../data/placeholder';
import { fieldError } from '../../lib/hooks';

/** P0 Practice sign-up — value tiles + short form (email + password, or Google / Apple). */
export default function SignUp() {
  const navigate = useNavigate();
  const [f, setF] = useState({ name: '', phone: '', type: 'Clinical psychologist' });
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const [first, ...rest] = f.name.trim().split(/\s+/);
  const done = () => navigate('/practice/about-you', { replace: true });

  return (
    <AuthSplit panel={<PracticeBrandPanel />} formWidth="lg:w-[460px]" card={false}>
      {/* Mobile hero */}
      <section className="relative flex flex-col gap-4 overflow-hidden bg-inverse px-5 pb-6 pt-6 lg:hidden">
        <Glow tone="c" className="-top-20 left-40 h-72 w-72" />
        <Link to="/" className="relative" aria-label="Fitwell home">
          <Logo tone="light" />
        </Link>
        <h1 className="relative t-h1 text-on-brand">Clients beyond referrals — on your price.</h1>
        <PracticeStills className="relative" />
        <div className="relative">
          <PracticeValueTiles compact />
        </div>
      </section>
      <div className="flex flex-col gap-5 px-5 pb-8 pt-6 lg:gap-6 lg:p-0">
        <div className="flex flex-col gap-2">
          <h2 className="t-h2 text-primary lg:t-h1">Set up your practice</h2>
          <p className="hidden t-body text-secondary lg:block">About 15 minutes, in five short steps. Save and come back anytime.</p>
        </div>
        <EmailForm
          role="practitioner"
          mode="signup"
          onDone={done}
          fields={{
            names: ['name', 'phone'],
            values: { first, last: rest.join(' '), phone: f.phone, type: f.type },
            render: (err) => (
              <>
                <Input label="Full name" value={f.name} onChange={set('name')} autoComplete="name" status={fieldError(err, 'name') ? 'error' : 'default'} hint={fieldError(err, 'name')} />
                <Input label="Mobile" type="tel" value={f.phone} onChange={set('phone')} autoComplete="tel" status={fieldError(err, 'phone') ? 'error' : 'default'} hint={fieldError(err, 'phone') || 'For booking alerts. Never shown to clients.'} />
                <div className="flex flex-col gap-2">
                  <span className="t-label text-secondary">I practise as a</span>
                  <ChipGroup options={options.qualification} value={f.type} onChange={set('type')} multiple={false} />
                </div>
              </>
            ),
          }}
        />
        <OrRule />
        <SsoButtons role="practitioner" onDone={done} />
        <p className="t-caption text-tertiary">Build your profile first. Choose monthly, quarterly or yearly billing later—Fitwell takes no commission from client sessions.</p>
        <p className="flex justify-center gap-1.5 t-label lg:justify-start">
          <span className="text-secondary">Already on Fitwell?</span>
          <Link to="/practice/sign-in" className="text-brand">
            Sign in
          </Link>
        </p>
      </div>
    </AuthSplit>
  );
}
