import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { ChipGroup } from '../../components/ui/Chip';
import InlineAdd from '../../components/ui/InlineAdd';
import { Avatar } from '../../components/ui/Media';
import { Card, Overline } from '../../components/ui/Surface';
import { FormError } from '../../components/ui/States';
import { useToast } from '../../components/ui/Toast';
import { AuthSplit, PracticeBrandPanel } from '../../components/layout/AuthLayout';
import { PracticeShell, PageHeader } from '../../components/layout/Shells';
import { MobileTopBar, BottomBar } from '../../components/layout/MobileChrome';
import { PrivacyNote } from '../client/SignIn';
import { api } from '../../api';
import { fieldError, useMutation } from '../../lib/hooks';
import { withPractice } from './withPractice';

const BASE_LANGS = ['English', 'Hindi', 'Bengali', 'Tamil', 'Urdu', 'Marathi'];

/** P0b About you — powers client filters: gender, languages, location. */
function AboutForm({ p }) {
  const navigate = useNavigate();
  const toast = useToast();
  const editing = p.aboutDone || p.status !== 'draft';
  const [f, setF] = useState({
    display: p.name || '',
    years: String(p.years || ''),
    gender: p.gender || 'Prefer not to say',
    languages: p.languages || ['English'],
    modes: p.modes || ['Online'],
    address: p.clinic?.address || '',
    photo: p.photo || null,
  });
  const [extraLangs, setExtraLangs] = useState((p.languages || []).filter((l) => !BASE_LANGS.includes(l)));
  const [photoErr, setPhotoErr] = useState(null);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const m = useMutation(() => api.practice.saveAbout(f));
  const langOptions = [...BASE_LANGS, ...extraLangs];
  const addLang = (l) => {
    const name = l.charAt(0).toUpperCase() + l.slice(1);
    if (!langOptions.includes(name)) setExtraLangs((x) => [...x, name]);
    if (!f.languages.includes(name)) set('languages')([...f.languages, name]);
  };
  const onPhoto = (file) => {
    setPhotoErr(null);
    if (!file) return;
    if (!file.type.startsWith('image/')) return setPhotoErr('Choose an image file (JPG or PNG).');
    if (file.size > 5 * 1024 * 1024) return setPhotoErr('That photo is over 5 MB — choose a smaller one.');
    const r = new FileReader();
    r.onload = () => {
      // Downscale so it fits in browser storage.
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        const s = 240 / Math.max(img.width, img.height);
        c.width = Math.round(img.width * Math.min(1, s));
        c.height = Math.round(img.height * Math.min(1, s));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        set('photo')(c.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => setPhotoErr('We couldn’t read that image.');
      img.src = r.result;
    };
    r.readAsDataURL(file);
    return undefined;
  };
  const go = async () => {
    try {
      await m.run();
      if (editing) {
        toast.success('Saved — clients see the update right away.');
        navigate('/practice/settings');
      } else navigate('/practice/onboarding/credentials');
    } catch {
      /* shown */
    }
  };
  const fe = (k) => fieldError(m.error, k);
  const fields = (
    <div className="flex flex-col gap-4">
          <div className="flex items-center gap-4">
            <Avatar name={f.photo || p.face || f.display || '?'} label={f.display} size="XL" />
            <div className="flex flex-col gap-1">
              <p className="t-body-strong text-primary">Profile photo</p>
              <p className="t-caption text-secondary">Clear, recent, face visible. It’s the first thing clients see.</p>
              <div className="mt-1 flex items-center gap-2">
                <label className="w-fit">
                  <input type="file" accept="image/*" className="sr-only" onChange={(e) => onPhoto(e.target.files?.[0])} />
                  <span className="inline-flex h-10 cursor-pointer items-center rounded-full border border-default bg-surface px-4 t-body-strong text-primary hover:bg-brand-muted">{f.photo || p.face ? 'Change' : 'Upload'}</span>
                </label>
                {f.photo && (
                  <button type="button" className="t-label-s text-danger" onClick={() => set('photo')(null)}>
                    Remove
                  </button>
                )}
              </div>
              {photoErr && <p className="t-caption text-danger">{photoErr}</p>}
            </div>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Input label="Display name" value={f.display} onChange={set('display')} status={fe('display') ? 'error' : 'default'} hint={fe('display') || <span className="lg:hidden">How clients see you. Full name stays on your invoices.</span>} />
            <Input label="Years of practice" inputMode="numeric" value={f.years} onChange={(v) => set('years')(v.replace(/\D/g, '').slice(0, 2))} status={fe('years') ? 'error' : 'default'} hint={fe('years')} />
          </div>
          <div className="flex flex-col gap-2">
            <span className="t-label text-secondary">Gender</span>
            <ChipGroup options={['Woman', 'Man', 'Non-binary', 'Prefer not to say']} value={f.gender} onChange={set('gender')} multiple={false} />
          </div>
          <div className="flex flex-col gap-2">
            <span className="t-label text-secondary">Languages you practise in</span>
            <div className="flex flex-wrap gap-2">
              <ChipGroup options={langOptions} value={f.languages} onChange={set('languages')} className="contents" />
              <InlineAdd placeholder="Add a language" onAdd={addLang} />
            </div>
            {fe('languages') && <p className="t-caption text-danger">{fe('languages')}</p>}
          </div>
          <div className="flex flex-col gap-2">
            <span className="t-label text-secondary">Where you see clients</span>
            <ChipGroup options={['Online', 'In-person']} value={f.modes} onChange={set('modes')} />
            {fe('modes') && <p className="t-caption text-danger">{fe('modes')}</p>}
          </div>
          {f.modes.includes('In-person') && <Input label="Clinic address" value={f.address} onChange={set('address')} status={fe('address') ? 'error' : 'default'} hint={fe('address') || 'Shared only after a client’s in-person booking is confirmed.'} />}
    </div>
  );
  const formError = <FormError error={m.error && !['display', 'years', 'languages', 'modes', 'address'].includes(m.error.field) ? m.error : null} />;

  if (editing) {
    return (
      <PracticeShell title="About you" tabBar={false}>
        <PageHeader
          className="hidden lg:flex"
          title="About you"
          subtitle="Update the details that help clients find and understand your practice."
          actions={
            <>
              <Button variant="secondary" size="M" to="/practice/settings">Cancel</Button>
              <Button size="M" onClick={go} loading={m.loading} loadingText="Saving…">Save changes</Button>
            </>
          }
        />
        <Card className="flex flex-col gap-5 p-5 lg:p-6">
          {fields}
          {formError}
        </Card>
        <p className="hidden t-caption text-tertiary lg:block">Clients reach you only through Fitwell. Your number and email are never shown before a booking.</p>
        <BottomBar>
          <Button full variant="secondary" onClick={() => navigate('/practice/settings')}>Cancel</Button>
          <Button full onClick={go} loading={m.loading} loadingText="Saving…">Save changes</Button>
        </BottomBar>
      </PracticeShell>
    );
  }

  return (
    <AuthSplit panel={<PracticeBrandPanel />} formWidth="lg:w-[460px]" card={false}>
      <MobileTopBar title="" />
      <div className="flex flex-col gap-6 px-5 pb-6 pt-4 lg:p-0">
        <div className="flex flex-col gap-2">
          <Overline tone="brand">Before step 1 · about 2 minutes</Overline>
          <h1 className="t-h1 text-primary">A little about you</h1>
          <p className="t-body text-secondary">These power client filters — gender, language, location — so the right people find you.</p>
        </div>
        {fields}
        {formError}
        <Button full icon="arrow-right" className="hidden lg:inline-flex" onClick={go} loading={m.loading} loadingText="Saving…">
          Continue to credentials
        </Button>
        <div className="lg:hidden">
          <PrivacyNote title="Your contact details stay private" body="Clients reach you only through Fitwell. Your number and email are never shown before a booking." />
        </div>
        <p className="hidden t-caption text-tertiary lg:block">Clients reach you only through Fitwell. Your number and email are never shown before a booking.</p>
      </div>
      <BottomBar>
        <Button full onClick={go} loading={m.loading} loadingText="Saving…">
          Continue to credentials
        </Button>
      </BottomBar>
    </AuthSplit>
  );
}

export default withPractice(AboutForm, 'credentials');
