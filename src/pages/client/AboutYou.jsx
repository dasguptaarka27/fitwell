import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { ChipGroup } from '../../components/ui/Chip';
import { Overline } from '../../components/ui/Surface';
import { FormError } from '../../components/ui/States';
import { useToast } from '../../components/ui/Toast';
import { AuthSplit, ClientBrandPanel } from '../../components/layout/AuthLayout';
import { MobileTopBar, BottomBar } from '../../components/layout/MobileChrome';
import { PrivacyNote } from './SignIn';
import { options } from '../../data/placeholder';
import { api } from '../../api';
import { useAuth } from '../../state/Auth';
import { fieldError, useMutation } from '../../lib/hooks';

/** C0c About you — basic details; only the first name travels to psychologists before booking. */
export default function AboutYou() {
  const navigate = useNavigate();
  const loc = useLocation();
  const toast = useToast();
  const { user } = useAuth();
  const editing = !!user.first && !loc.state?.onboarding;
  const c = user.client || {};
  const [f, setF] = useState({ first: user.first || '', last: user.last || '', dob: c.dob || '', city: c.city || '', email: user.email || '', pronouns: c.pronouns || 'Prefer not to say' });
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const m = useMutation(() => api.client.saveProfile(f));
  const err = m.error;
  const go = async () => {
    try {
      await m.run();
      if (editing) {
        toast.success('Profile updated.');
        navigate(loc.state?.from || '/me');
      } else navigate(loc.state?.from && loc.state.from !== '/home' ? loc.state.from : '/intake', { replace: true });
    } catch {
      /* shown */
    }
  };
  const fe = (k) => fieldError(err, k);
  const valid = f.first.trim();

  if (editing) return <Navigate to="/me/profile/edit" replace />;

  return (
    <AuthSplit panel={<ClientBrandPanel />}>
      <MobileTopBar title="" onBack={editing ? () => navigate(-1) : undefined} back={editing} />
      <form
        className="flex flex-col gap-6 px-5 pb-6 pt-4 lg:p-0"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          go();
        }}
      >
        <div className="flex flex-col gap-2">
          <Overline tone="brand">{editing ? 'Your details' : 'Step 2 of 3 · 30 seconds'}</Overline>
          <h1 className="t-h1 text-primary">{editing ? 'Edit your details' : 'What should we call you?'}</h1>
          <p className="t-body text-secondary">Just the basics. You can change these anytime in Me.</p>
        </div>
        <div className="flex flex-col gap-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Input label="First name" value={f.first} onChange={set('first')} autoComplete="given-name" status={fe('first') ? 'error' : 'default'} hint={fe('first') || <span className="lg:hidden">Psychologists see only your first name until you book.</span>} />
            <Input label="Last name" value={f.last} onChange={set('last')} autoComplete="family-name" />
            <Input label="Date of birth" type="date" value={f.dob} onChange={set('dob')} max={new Date().toISOString().slice(0, 10)} status={fe('dob') ? 'error' : 'default'} hint={fe('dob') || 'You need to be 18+ to book for yourself.'} />
            <Input label="City" value={f.city} onChange={set('city')} autoComplete="address-level2" />
          </div>
          <div className="flex flex-col gap-2">
            <span className="t-label text-secondary">Pronouns (optional)</span>
            <ChipGroup options={options.pronouns} value={f.pronouns} onChange={set('pronouns')} multiple={false} />
          </div>
          <Input label={user.email && !user.phone ? 'Email' : 'Email (optional)'} type="email" value={f.email} onChange={set('email')} autoComplete="email" status={fe('email') ? 'error' : 'default'} hint={fe('email') || 'For receipts only. Never shared.'} />
        </div>
        <FormError error={err && !['first', 'dob', 'email'].includes(err.field) ? err : null} />
        <Button type="submit" full className="hidden lg:inline-flex" loading={m.loading} loadingText="Saving…" disabled={!valid}>
          {editing ? 'Save changes' : 'Continue'}
        </Button>
        <PrivacyNote title="Only your first name travels" body="Your full name, age and email stay with Fitwell. Your psychologist sees them only after you book." />
      </form>
      <BottomBar>
        <Button full onClick={go} loading={m.loading} loadingText="Saving…" disabled={!valid}>
          {editing ? 'Save changes' : 'Continue'}
        </Button>
      </BottomBar>
    </AuthSplit>
  );
}
