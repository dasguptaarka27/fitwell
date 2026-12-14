import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import Icon from '../../components/ui/Icon';
import Button from '../../components/ui/Button';
import PsychCard from '../../components/ui/PsychCard';
import { ChipGroup } from '../../components/ui/Chip';
import { VerifyBadge } from '../../components/ui/Badge';
import { Checkbox } from '../../components/ui/Controls';
import { StyleScale } from '../../components/ui/Sliders';
import { TextArea } from '../../components/ui/Input';
import { VideoIntro, VoiceNote } from '../../components/ui/IntroMedia';
import { Card, Overline } from '../../components/ui/Surface';
import { OnboardingShell, PracticeShell, PageHeader } from '../../components/layout/Shells';
import { BottomBar } from '../../components/layout/MobileChrome';
import { FormError } from '../../components/ui/States';
import { useToast } from '../../components/ui/Toast';
import { approachOptions, clientGroupOptions, oneLinerExamples, styleScales } from '../../data/placeholder';
import { api, tagsFor, feelFromStyle } from '../../api';
import { fieldError } from '../../lib/hooks';
import { dateShort } from '../../lib/dates';
import { withPractice, same } from './withPractice';

const MAX = 90;

function AddRow({ placeholder, onAdd }) {
  const [v, setV] = useState('');
  const add = () => {
    if (v.trim()) onAdd(v.trim());
    setV('');
  };
  return (
    <div className="flex items-center gap-2">
      <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-md border border-default bg-surface px-3.5">
        <Icon name="plus" size={16} className="text-icon-secondary" />
        <input value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), add())} placeholder={placeholder} className="min-w-0 flex-1 bg-transparent t-body text-primary outline-none placeholder:text-tertiary" />
      </label>
      <Button variant="secondary" size="M" onClick={add} disabled={!v.trim()}>
        Add
      </Button>
    </div>
  );
}

/** Simulated upload with progress and validation (no real media is stored). */
function useUpload(kind, onDone) {
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);
  const start = (file) => {
    setError(null);
    if (!file) return;
    const ok = kind === 'video' ? file.type.startsWith('video/') : file.type.startsWith('audio/');
    if (!ok) return setError(kind === 'video' ? 'Choose a video file (MP4 or MOV).' : 'Choose an audio file (MP3, M4A or WAV).');
    const limit = kind === 'video' ? 200 : 20;
    if (file.size > limit * 1024 * 1024) return setError(`That file is over ${limit} MB.`);
    let p = 0;
    setProgress(0);
    const id = setInterval(() => {
      p += 12 + Math.random() * 18;
      if (p >= 100) {
        clearInterval(id);
        setProgress(null);
        const probe = document.createElement(kind);
        probe.preload = 'metadata';
        probe.onloadedmetadata = () => {
          const s = Math.round(probe.duration || 60);
          onDone(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, file.name);
        };
        probe.onerror = () => onDone(kind === 'video' ? '1:00' : '0:45', file.name);
        probe.src = URL.createObjectURL(file);
      } else setProgress(Math.round(p));
    }, 220);
    return undefined;
  };
  return { progress, error, start };
}

/** P2 Identity profile — one-liner, intro media, four fixed style scales, approaches, groups; live card preview. */
function IdentityForm({ p }) {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const standalone = location.pathname === '/practice/profile/edit';
  const returnTo = location.state?.from || '/practice/settings';
  const init = {
    quote: p.quote || '',
    style: p.style || [3, 3, 3, 3],
    approach: p.approach || [],
    bestWith: p.bestWith || [],
    inWords: p.inWords || '',
    video: p.video || { uploaded: false },
    voice: p.voice || { recorded: false },
  };
  const [f, setF] = useState(init);
  const [saved, setSaved] = useState(init);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [approachOpts, setApproachOpts] = useState([...new Set([...approachOptions, ...init.approach])]);
  const [groupOpts, setGroupOpts] = useState([...new Set([...clientGroupOptions, ...init.bestWith])]);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const video = useUpload('video', (duration, name) => set('video')({ uploaded: true, duration, name, recordedAt: Date.now() }));
  const voice = useUpload('audio', (duration, name) => set('voice')({ recorded: true, duration, name, recordedAt: Date.now() }));
  const fe = (k) => fieldError(error, k);

  const preview = {
    ...p.public,
    quote: f.quote || '…',
    style: f.style,
    approach: f.approach,
    feel: feelFromStyle(f.style),
    tags: tagsFor({ style: f.style, approach: f.approach }),
    video: f.video.uploaded ? f.video.duration : null,
    voice: f.voice.recorded ? f.voice.duration : null,
  };
  const checklist = [
    ['One-liner', f.quote.trim().length >= 10],
    ['Style scales', true],
    ['Approaches & who you help', f.approach.length > 0 && f.bestWith.length > 0],
    ['Video intro', f.video.uploaded],
    ['Voice note (optional)', f.voice.recorded],
    ['In my words', f.inWords.trim().length >= 20],
  ];
  const onSave = async () => {
    setError(null);
    try {
      await api.practice.saveIdentity(f);
      setSaved(f);
    } catch (e) {
      setError(e);
      throw e;
    }
  };
  const saveProfile = async () => {
    setSaving(true);
    try {
      await onSave();
      toast.success('Profile updated.');
      navigate(returnTo);
    } catch {
      /* displayed in the form */
    } finally {
      setSaving(false);
    }
  };

  const oneLinerCard = (
    <Card className={`flex flex-col gap-3 p-6 ${fe('quote') ? 'border-danger' : ''}`}>
      <Overline>Your one-liner</Overline>
      <TextArea value={f.quote} onChange={(v) => set('quote')(v.slice(0, MAX))} emphasis rows={2} label="Your one-liner" />
      <div className="flex gap-3">
        <p className={`flex-1 t-caption ${fe('quote') ? 'text-danger' : 'text-tertiary'}`}>{fe('quote') || 'Try: who you help + what it feels like to work with you'}</p>
        <span className={`t-label-s ${f.quote.length >= MAX ? 'text-danger' : 'text-brand'}`}>
          {f.quote.length} / {MAX}
        </span>
      </div>
      <div className="flex flex-col gap-1.5">
        <Overline>Examples from other psychologists</Overline>
        {oneLinerExamples.map((e) => (
          <button key={e} type="button" onClick={() => set('quote')(e)} className="rounded-md bg-subtle px-3 py-2 text-left t-caption text-secondary hover:bg-brand-muted">
            {e}
          </button>
        ))}
      </div>
    </Card>
  );
  const scalesCard = (
    <Card className="flex flex-col gap-4 p-6">
      <div>
        <Overline>Your style — four fixed scales</Overline>
        <p className="t-caption text-tertiary">Every psychologist answers the same four, so clients can compare. These also decide which “feel” filters you match.</p>
      </div>
      {styleScales.map(([l, r], i) => (
        <StyleScale key={l} left={l} right={r} value={f.style[i]} onChange={(v) => set('style')(f.style.map((x, j) => (j === i ? v : x)))} />
      ))}
    </Card>
  );
  const chipsCard = (title, key, opts, setOpts, addLabel) => (
    <Card className={`flex flex-col gap-3.5 p-6 ${fe(key) ? 'border-danger' : ''}`}>
      <Overline>{title}</Overline>
      <ChipGroup options={opts} value={f[key]} onChange={set(key)} />
      <AddRow
        placeholder={addLabel}
        onAdd={(v) => {
          if (!opts.includes(v)) setOpts((o) => [...o, v]);
          set(key)([...new Set([...f[key], v])]);
        }}
      />
      {fe(key) && <p className="t-caption text-danger">{fe(key)}</p>}
    </Card>
  );
  const media = (
    <div className={`flex flex-col gap-4 rounded-xl bg-brand-muted p-6 ${fe('video') ? 'ring-2 ring-[var(--fw-color-text-danger)]' : ''}`}>
      <div>
        <Overline tone="brand">Your intro · video + voice</Overline>
        <p className="t-caption text-secondary">Clients use these to sense closeness before they book. A phone video is perfect — no editing needed.</p>
      </div>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
        {f.video.uploaded ? (
          <VideoIntro person={p.public.face} title={`Uploaded · ${f.video.duration}`} subtitle="Captions auto-generated" className="lg:w-[280px] lg:shrink-0" />
        ) : (
          <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-strong bg-surface lg:w-[280px] lg:shrink-0">
            <Icon name="video" size={24} className="text-icon-secondary" />
            <p className="t-caption text-secondary">No video yet</p>
          </div>
        )}
        <div className="flex flex-col gap-2">
          {f.video.uploaded ? <VerifyBadge className="w-fit">Video uploaded</VerifyBadge> : <VerifyBadge type="pending" className="w-fit">Required to go live</VerifyBadge>}
          <p className="t-label text-primary">“What’s a first session with me like?” · about a minute</p>
          {video.progress !== null ? (
            <div className="flex w-56 flex-col gap-1">
              <div className="h-2 rounded-full bg-track">
                <div className="h-2 rounded-full bg-brand transition-[width]" style={{ width: `${video.progress}%` }} />
              </div>
              <span className="t-caption text-tertiary">Uploading… {video.progress}%</span>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex">
                <input type="file" accept="video/*" className="sr-only" onChange={(e) => video.start(e.target.files?.[0])} />
                <span className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-default bg-surface px-4 t-body-strong text-primary hover:bg-brand-muted">
                  <Icon name="upload" size={18} />
                  {f.video.uploaded ? 'Replace video' : 'Upload video'}
                </span>
              </label>
              {f.video.uploaded && (
                <Button variant="ghost" size="M" onClick={() => set('video')({ uploaded: false })}>
                  Remove
                </Button>
              )}
            </div>
          )}
          {(video.error || fe('video')) && <p className="t-caption text-danger">{video.error || fe('video')}</p>}
        </div>
      </div>
      <div className="flex flex-col gap-2">
        {f.voice.recorded && <VoiceNote className="bg-surface" title={`Voice note · ${f.voice.duration}`} subtitle="In your own words" />}
        {voice.progress !== null ? (
          <span className="t-caption text-tertiary">Uploading voice note… {voice.progress}%</span>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex">
              <input type="file" accept="audio/*" className="sr-only" onChange={(e) => voice.start(e.target.files?.[0])} />
              <span className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-default bg-surface px-4 t-body-strong text-primary hover:bg-brand-muted">
                <Icon name="mic" size={18} />
                {f.voice.recorded ? 'Replace voice note' : 'Add a voice note (optional)'}
              </span>
            </label>
            {f.voice.recorded && (
              <>
                <span className="t-caption text-tertiary">Added {dateShort(f.voice.recordedAt || Date.now())}</span>
                <Button variant="ghost" size="M" onClick={() => set('voice')({ recorded: false })}>
                  Remove
                </Button>
              </>
            )}
          </div>
        )}
        {voice.error && <p className="t-caption text-danger">{voice.error}</p>}
      </div>
    </div>
  );
  const wordsCard = (
    <Card className={`flex flex-col gap-2.5 p-6 ${fe('inWords') ? 'border-danger' : ''}`}>
      <Overline>In my words · 2–3 sentences</Overline>
      <TextArea value={f.inWords} onChange={set('inWords')} rows={3} label="In my words" />
      {fe('inWords') && <p className="t-caption text-danger">{fe('inWords')}</p>}
    </Card>
  );
  const livePreview = (
    <div className="flex flex-col gap-3.5 rounded-xl bg-inverse p-5">
      <div className="flex items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-accent" />
        <Overline tone="on-dark">Live preview — how clients see you</Overline>
      </div>
      <PsychCard p={preview} />
    </div>
  );
  const approaches = chipsCard('Approaches', 'approach', approachOpts, setApproachOpts, 'Add an approach…');
  const groups = chipsCard('I work best with', 'bestWith', groupOpts, setGroupOpts, 'Add a client group…');

  const editor = (
    <>
      <div className="flex flex-col gap-5 lg:hidden">
        {oneLinerCard}
        {media}
        {scalesCard}
        {approaches}
        {groups}
        {wordsCard}
        {livePreview}
      </div>
      <div className="hidden gap-6 lg:flex">
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          <div className="grid grid-cols-2 gap-6">
            {oneLinerCard}
            {scalesCard}
          </div>
          <div className="grid grid-cols-2 gap-6">
            {approaches}
            {groups}
          </div>
          {media}
          {wordsCard}
        </div>
        <aside className="flex w-[400px] shrink-0 flex-col gap-6">
          {livePreview}
          <Card className="flex flex-col gap-3 p-6">
            <div className="flex justify-between">
              <Overline>Profile checklist</Overline>
              <span className="t-label-s text-brand">
                {checklist.filter((c) => c[1]).length} / {checklist.length}
              </span>
            </div>
            {checklist.map(([l, ok]) => (
              <div key={l} className="flex items-center gap-2.5">
                <Checkbox checked={ok} />
                <span className="t-label text-primary">{l}</span>
              </div>
            ))}
          </Card>
        </aside>
      </div>
    </>
  );

  if (standalone && p.status === 'draft') return <Navigate to="/practice/onboarding/identity" replace />;
  if (!standalone && p.status !== 'draft') return <Navigate to="/practice/profile/edit" replace />;

  if (standalone) {
    return (
      <PracticeShell title="Edit profile" tabBar={false}>
        <PageHeader
          className="hidden lg:flex"
          title="Edit public profile"
          subtitle="Update the profile clients use to find and book with you."
          actions={
            <>
              <Button variant="secondary" size="M" to={`/psychologist/${p.id}`}>Preview profile</Button>
              <Button variant="secondary" size="M" onClick={() => navigate(returnTo)}>Cancel</Button>
              <Button size="M" disabled={same(f, saved)} loading={saving} loadingText="Saving…" onClick={saveProfile}>Save changes</Button>
            </>
          }
        />
        {editor}
        <FormError error={error && !['quote', 'approach', 'bestWith', 'video', 'inWords'].includes(error.field) ? error : null} />
        <BottomBar>
          <Button full variant="secondary" onClick={() => navigate(returnTo)}>Cancel</Button>
          <Button full disabled={same(f, saved)} loading={saving} loadingText="Saving…" onClick={saveProfile}>Save changes</Button>
        </BottomBar>
      </PracticeShell>
    );
  }

  return (
    <OnboardingShell step="identity" title="How clients will get to know you" subtitle="Step 2 of 5 · about 10 minutes — edit anytime" mobileSubtitle="~10 minutes" ctaLabel="Continue to pricing" onSave={onSave} dirty={!same(f, saved)}>
      {editor}
    </OnboardingShell>
  );
}

export default withPractice(IdentityForm, 'identity');
