import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { Avatar } from '../../components/ui/Media';
import { Card, Overline } from '../../components/ui/Surface';
import { FormError } from '../../components/ui/States';
import { useToast } from '../../components/ui/Toast';
import { ClientShell } from '../../components/layout/Shells';
import { BottomBar, MobileTopBar } from '../../components/layout/MobileChrome';
import { api, displayName, faceOf } from '../../api';
import { useAuth } from '../../state/Auth';
import { fieldError, useMutation } from '../../lib/hooks';
import { options } from '../../data/placeholder';
import { ChipGroup } from '../../components/ui/Chip';

function resizePhoto(file, onDone, onError) {
  const reader = new FileReader();
  reader.onerror = () => onError('We couldn’t read that image.');
  reader.onload = () => {
    const image = new Image();
    image.onerror = () => onError('We couldn’t read that image.');
    image.onload = () => {
      const canvas = document.createElement('canvas');
      const scale = Math.min(1, 256 / Math.max(image.width, image.height));
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext('2d');
      if (!context) {
        onError('Your browser couldn’t process that image.');
        return;
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      onDone(canvas.toDataURL('image/jpeg', 0.82));
    };
    image.src = reader.result;
  };
  reader.readAsDataURL(file);
}

export default function ClientProfileEdit() {
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const [photoError, setPhotoError] = useState('');
  const [f, setF] = useState({
    first: user.first || '',
    last: user.last || '',
    dob: user.client?.dob || '',
    city: user.client?.city || '',
    pronouns: user.client?.pronouns || 'Prefer not to say',
    email: user.email || '',
    photo: user.client?.photo || null,
  });
  const set = (key) => (value) => setF((current) => ({ ...current, [key]: value }));
  const save = useMutation(() => api.client.saveProfile(f));
  const fe = (key) => fieldError(save.error, key);

  const choosePhoto = (file) => {
    setPhotoError('');
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPhotoError('Choose an image file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setPhotoError('Choose an image under 5 MB.');
      return;
    }
    resizePhoto(file, set('photo'), setPhotoError);
  };

  const submit = async () => {
    try {
      await save.run();
      toast.success('Profile updated.');
      navigate('/me/profile');
    } catch {
      /* shown */
    }
  };

  return (
    <ClientShell active="Home">
      <MobileTopBar title="Edit profile" onBack={() => navigate('/me/profile')} />
      <main className="mx-auto flex max-w-3xl flex-col gap-5 px-5 pb-8 pt-4 lg:px-10 lg:py-10">
        <div className="hidden lg:block">
          <Overline tone="brand">Your account</Overline>
          <h1 className="mt-1 t-h1 text-primary">Edit profile</h1>
          <p className="mt-1 t-body text-secondary">Update the details Fitwell uses for your account.</p>
        </div>
        <Card className="flex flex-col gap-5 p-5 lg:p-7">
          <div className="flex items-center gap-4">
            <Avatar name={f.photo || faceOf(user)} label={displayName(user)} size="XL" />
            <div className="flex min-w-0 flex-col gap-1">
              <p className="t-body-strong text-primary">Profile picture</p>
              <p className="t-caption text-secondary">JPG, PNG or WebP · up to 5 MB</p>
              <div className="mt-1 flex items-center gap-3">
                <label className="inline-flex h-10 cursor-pointer items-center rounded-full border border-default bg-surface px-4 t-label text-primary hover:bg-brand-muted">
                  Upload photo
                  <input type="file" accept="image/*" className="sr-only" onChange={(event) => choosePhoto(event.target.files?.[0])} />
                </label>
                {f.photo && <button type="button" className="t-label-s text-danger" onClick={() => set('photo')(null)}>Remove</button>}
              </div>
              {photoError && <p className="t-caption text-danger" role="alert">{photoError}</p>}
            </div>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Input label="First name" value={f.first} onChange={set('first')} autoComplete="given-name" status={fe('first') ? 'error' : 'default'} hint={fe('first')} />
            <Input label="Last name" value={f.last} onChange={set('last')} autoComplete="family-name" />
            <Input label="Date of birth" type="date" value={f.dob} onChange={set('dob')} max={new Date().toISOString().slice(0, 10)} status={fe('dob') ? 'error' : 'default'} hint={fe('dob')} />
            <Input label="City" value={f.city} onChange={set('city')} autoComplete="address-level2" />
            <Input label="Email" type="email" value={f.email} onChange={set('email')} autoComplete="email" status={fe('email') ? 'error' : 'default'} hint={fe('email')} />
          </div>
          <div className="flex flex-col gap-2">
            <span className="t-label text-secondary">Pronouns (optional)</span>
            <ChipGroup options={options.pronouns} value={f.pronouns} onChange={set('pronouns')} multiple={false} />
          </div>
          <FormError error={save.error && !['first', 'dob', 'email', 'photo'].includes(save.error.field) ? save.error : null} />
          <div className="hidden gap-2 lg:flex">
            <Button onClick={submit} loading={save.loading} disabled={!f.first.trim()}>Save changes</Button>
            <Button variant="secondary" onClick={() => navigate('/me/profile')}>Cancel</Button>
          </div>
        </Card>
      </main>
      <BottomBar>
        <Button full onClick={submit} loading={save.loading} disabled={!f.first.trim()}>Save changes</Button>
        <Button full variant="ghost" size="M" onClick={() => navigate('/me/profile')}>Cancel</Button>
      </BottomBar>
    </ClientShell>
  );
}
