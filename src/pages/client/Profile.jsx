import { useEffect } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import Icon from '../../components/ui/Icon';
import Button from '../../components/ui/Button';
import Tag from '../../components/ui/Tag';
import Sheet from '../../components/ui/Sheet';
import { Chip } from '../../components/ui/Chip';
import { VerifyBadge } from '../../components/ui/Badge';
import { Avatar } from '../../components/ui/Media';
import { VideoIntro, VoiceNote } from '../../components/ui/IntroMedia';
import { StyleScale } from '../../components/ui/Sliders';
import { Card, Glow, IconBox, Overline } from '../../components/ui/Surface';
import { Skeleton, ErrorState, Alert, Spinner } from '../../components/ui/States';
import { useToast } from '../../components/ui/Toast';
import { ClientShell } from '../../components/layout/Shells';
import { MobileTopBar, TopBarAction, BottomBar } from '../../components/layout/MobileChrome';
import { styleScales, inr } from '../../data/placeholder';
import { api } from '../../api';
import { session } from '../../api/storage';
import { useApp } from '../../state/AppState';
import { useAuth } from '../../state/Auth';
import { useMutation, useQuery } from '../../lib/hooks';
import { dayLabel, timeShort } from '../../lib/dates';

const counts = (p) => [p.verification.filter((x) => x.status === 'verified').length, p.verification.filter((x) => x.status !== 'verified').length];

function VerifiedTile({ p, onOpen }) {
  const [ok, self] = counts(p);
  return (
    <button type="button" onClick={onOpen} className="flex w-full items-center gap-3 rounded-xl bg-brand-subtle p-4 text-left transition-colors hover:bg-brand-muted">
      <Icon name="shield-check" size={24} className="text-icon-brand" />
      <span className="min-w-0 flex-1">
        <span className="block t-body-strong text-primary">What we’ve verified</span>
        <span className="block t-caption text-brand">
          {ok} verified · {self} self-reported or pending
        </span>
      </span>
      <Icon name="chevron-right" size={18} className="text-icon-secondary" />
    </button>
  );
}

function PriceCard({ p, dark = false, cta }) {
  const fg = dark ? 'text-on-brand' : 'text-primary';
  return (
    <div className={`relative flex flex-col gap-4 overflow-hidden rounded-xl p-6 ${dark ? 'bg-inverse' : 'border border-subtle bg-surface'}`}>
      {dark && <Glow tone="c" className="-top-28 left-44 h-64 w-64" />}
      <Overline tone={dark ? 'on-dark' : 'brand'} className="relative">
        Price set by {p.first}
      </Overline>
      <p className="relative flex items-end gap-1.5">
        <span className={`t-num-xl ${fg}`}>{inr(p.price)}</span>
        <span className={`pb-2 t-label ${dark ? 'text-on-brand-muted' : 'text-secondary'}`}>/ session · 50 min</span>
      </p>
      <div className="relative flex flex-col gap-2">
        <Overline tone={dark ? 'on-dark' : 'tertiary'}>{p.packs.length ? 'Optional packages' : 'Packages'}</Overline>
        {p.packs.map((k) => (
          <div key={k.sessions} className={`flex items-center gap-2.5 rounded-md p-3 ${dark ? 'bg-on-dark' : 'bg-subtle'}`}>
            <div className="flex-1">
              <p className={`t-label ${fg}`}>{k.sessions} sessions</p>
              <p className={`t-caption ${dark ? 'text-on-brand-muted' : 'text-secondary'}`}>
                {inr(k.each)} each{k.save ? ` · save ${inr(k.save)}` : ''}
              </p>
            </div>
            <span className={`t-body-strong ${fg}`}>{inr(k.total)}</span>
          </div>
        ))}
        {!p.packs.length && <p className={`t-caption ${dark ? 'text-on-brand-muted' : 'text-tertiary'}`}>{p.first} offers single sessions only.</p>}
        {p.custom && !p.isOwner && (
          <Link to={`/book/${p.id}?option=custom`} className={`flex items-center gap-2.5 rounded-md border p-3 ${dark ? 'border-on-dark' : 'border-strong'}`}>
            <Icon name="plus" size={16} className={dark ? 'text-icon-on-brand' : 'text-icon-primary'} />
            <span className={`flex-1 t-label ${fg}`}>Build a custom package · from {p.custom.min} sessions</span>
            <Icon name="chevron-right" size={16} className={dark ? 'text-icon-on-brand' : 'text-icon-secondary'} />
          </Link>
        )}
      </div>
      {dark && cta && <div className="relative">{cta}</div>}
    </div>
  );
}

function MeetCard({ p }) {
  return (
    <Card className="flex flex-col gap-3.5 p-5">
      <Overline>How you can meet</Overline>
      {p.modes.includes('Online') && (
        <div className="flex items-center gap-3">
          <IconBox>
            <Icon name="video" size={18} className="text-icon-brand" />
          </IconBox>
          <div>
            <p className="t-body-strong text-primary">Online</p>
            <p className="t-caption text-tertiary">Video sessions in Fitwell · no app needed</p>
          </div>
        </div>
      )}
      {p.modes.includes('In-person') && p.clinic && (
        <div className="flex items-center gap-3">
          <IconBox tone="accent-subtle">
            <Icon name="users" size={18} className="text-icon-accent" />
          </IconBox>
          <div>
            <p className="t-body-strong text-primary">In-person</p>
            <p className="t-caption text-tertiary">
              Clinic in {p.area}
              {p.inPersonDays ? ` · ${p.inPersonDays}` : ''}
            </p>
          </div>
        </div>
      )}
      <p className="t-caption text-tertiary">Exact address and contact are shared once your in-person booking is confirmed.</p>
    </Card>
  );
}

function HowIWork({ p, grid = false }) {
  return (
    <Card className="flex flex-col gap-5 p-6">
      <div className="flex flex-col gap-1">
        <Overline>How I work</Overline>
        <p className="t-caption text-tertiary">The same four scales on every profile, so you can compare.</p>
      </div>
      <div className={grid ? 'grid grid-cols-2 gap-x-10 gap-y-5' : 'flex flex-col gap-5'}>
        {styleScales.map(([l, r], i) => (
          <StyleScale key={l} left={l} right={r} value={p.style[i]} />
        ))}
      </div>
    </Card>
  );
}

function BestWith({ p }) {
  const tags = p.bestWith.length ? p.bestWith : p.tags;
  return (
    <Card className="flex flex-col gap-3 p-6">
      <Overline>I work best with</Overline>
      <div className="flex flex-wrap gap-1.5">
        {tags.map((t) => (
          <Tag key={t.label} tone={t.tone}>
            {t.label}
          </Tag>
        ))}
        {p.approach.map((a) => (
          <Tag key={a}>{a}</Tag>
        ))}
      </div>
    </Card>
  );
}

function InWords({ p }) {
  return (
    <Card tone="raised" className="flex flex-col gap-2.5 p-6">
      <Overline>In my words</Overline>
      <p className="t-body-l text-primary">{p.inWords || p.quote}</p>
    </Card>
  );
}

/** C4 What’s verified — bottom sheet (mobile) / dialog (desktop). Verified items say how and when. */
function VerificationSheet({ p, open, onClose }) {
  const [ok, self] = counts(p);
  return (
    <Sheet
      open={open}
      onClose={onClose}
      labelledBy="verify-title"
      title={
        <div className="hidden items-center gap-3 lg:flex">
          <Avatar name={p.face} size="M" />
          <div>
            <Overline tone="brand">Verification</Overline>
            <p className="t-label text-secondary">
              {p.name} · {p.role}
            </p>
          </div>
        </div>
      }
      footer={
        <div className="flex flex-col items-center gap-4 lg:flex-row">
          <p className="flex items-center gap-1.5 t-caption text-tertiary lg:flex-1">
            <Icon name="info" size={14} /> Registrations are re-checked every 12 months.
          </p>
          <Button full className="lg:w-auto" size="L" onClick={onClose}>
            Got it
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <h2 id="verify-title" className="t-h2 text-primary">
            What we’ve checked for {p.first}
          </h2>
          <p className="t-body text-secondary">Each item says how and when it was checked. Anything we haven’t checked is labelled — never a blanket “vetted” badge.</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-0.5 rounded-lg bg-inverse p-4">
            <span className="t-num-l text-on-brand">{ok}</span>
            <span className="t-caption text-on-brand-muted">Verified by Fitwell</span>
          </div>
          <div className="flex flex-col gap-0.5 rounded-lg bg-subtle p-4">
            <span className="t-num-l text-primary">{self}</span>
            <span className="t-caption text-secondary">Self-reported or pending, labelled</span>
          </div>
        </div>
        <ul className="flex flex-col gap-2.5">
          {p.verification.map((it) => {
            const verified = it.status === 'verified';
            return (
              <li key={it.label} className={`flex items-center gap-3 rounded-lg p-4 ${verified ? 'bg-brand-muted' : 'border border-subtle bg-raised'}`}>
                <IconBox tone={verified ? 'brand-subtle' : 'subtle'}>
                  <Icon name={it.icon} size={20} className={verified ? 'text-icon-brand' : 'text-icon-secondary'} />
                </IconBox>
                <div className="min-w-0 flex-1">
                  <p className="t-body-strong text-primary">{it.label}</p>
                  <p className="t-caption text-tertiary">{it.how}</p>
                </div>
                <VerifyBadge type={it.status} />
              </li>
            );
          })}
        </ul>
      </div>
    </Sheet>
  );
}

function ProfileSkeleton() {
  return (
    <div className="mx-auto flex max-w-app flex-col gap-6 px-5 py-6 lg:flex-row lg:px-12" aria-busy="true" aria-label="Loading profile">
      <div className="flex flex-1 flex-col gap-5">
        <Skeleton className="aspect-video w-full rounded-xl" />
        <div className="flex items-center gap-4">
          <Skeleton className="h-16 w-16 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-4 w-64" />
          </div>
        </div>
        <Skeleton className="h-16 w-full" />
      </div>
      <div className="flex w-full flex-col gap-5 lg:w-[400px]">
        <Skeleton className="h-64 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    </div>
  );
}

export default function Profile() {
  const { id } = useParams();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const { resetBooking, booking } = useApp();
  const q = useQuery(() => api.client.psych(id), [id, user?.id]);
  const p = q.data;
  const slotsQ = useQuery(() => api.client.slots({ psychId: p.id, days: 14 }), [p?.id], { enabled: !!p && !p.isOwner });
  const save = useMutation(() => api.client.toggleSaved(p.id));

  // Referral links (fitwell.in/riya-a → ?ref=riya-a) make the client this psychologist's own referral.
  useEffect(() => {
    const ref = params.get('ref');
    if (ref) session.set('fw.ref', ref);
  }, [params]);
  useEffect(() => {
    if (!p || p.isOwner) return;
    const k = `fw.viewed.${p.id}`;
    if (!session.get(k)) {
      session.set(k, '1');
      api.client.trackView(p.id).catch(() => {});
    }
  }, [p?.id, p?.isOwner]); // eslint-disable-line react-hooks/exhaustive-deps

  const sheetOpen = pathname.endsWith('/verified');
  const isClient = user?.role === 'client';

  if (q.loading && !p)
    return (
      <ClientShell active="Discover">
        <MobileTopBar title="" />
        <ProfileSkeleton />
      </ClientShell>
    );
  if (q.error && !p)
    return (
      <ClientShell active="Discover">
        <MobileTopBar title="" />
        <div className="mx-auto max-w-xl p-6">
          <ErrorState error={q.error} onRetry={q.reload} title={q.error.code === 'not_live' ? 'Profile not live yet' : undefined} />
          <div className="mt-4 flex justify-center">
            <Button variant="secondary" to={isClient ? '/matches' : '/'}>
              {isClient ? 'Back to matches' : 'Go to Fitwell'}
            </Button>
          </div>
        </div>
      </ClientShell>
    );

  const openSheet = () => navigate(`/psychologist/${p.id}/verified`, { replace: false });
  const closeSheet = () => navigate(`/psychologist/${p.id}`, { replace: true });
  const minEach = p.packs.length ? Math.min(...p.packs.map((k) => k.each)) : null;
  const slots = slotsQ.data?.slots || [];
  const signIn = () => navigate('/sign-in', { state: { from: `/psychologist/${p.id}`, mode: 'signup' } });

  const book = (slot) => {
    if (!user) return signIn();
    if (!isClient) return toast.info('Sign in with a client account to book.');
    resetBooking({ psychId: p.id, option: p.package ? 'credit' : 'single', start: slot?.start || null, mode: slot ? (slot.mode === 'In-person' ? 'In-person' : 'Online') : p.modes.includes('Online') ? 'Online' : 'In-person' });
    navigate(`/book/${p.id}`);
    return undefined;
  };
  const toggleSave = async () => {
    if (!user) return signIn();
    if (!isClient) return undefined;
    try {
      const r = await save.run();
      toast.success(r.saved ? `${p.first} saved — find them in Me → Saved.` : `${p.first} removed from saved.`);
    } catch (e) {
      toast.error(e);
    }
    return undefined;
  };

  let cta;
  let ctaLabel = 'Book a session';
  if (p.isOwner) {
    cta = (
      <Button full variant="accent" to="/practice/profile/edit" state={{ from: `/psychologist/${p.id}` }} icon="edit">
        Edit my profile
      </Button>
    );
  } else if (p.pending) {
    ctaLabel = 'Request waiting';
    cta = (
      <Button full variant="accent" to="/sessions" icon="clock">
        Request waiting · view
      </Button>
    );
  } else if (p.paused || p.status !== 'live') {
    ctaLabel = 'Not taking bookings';
    cta = (
      <Button full variant="accent" disabled>
        Not taking new bookings
      </Button>
    );
  } else {
    ctaLabel = p.package ? `Book from package (${p.package.left} left)` : 'Book a session';
    cta = (
      <Button full variant="accent" icon="arrow-right" onClick={() => book()}>
        {ctaLabel}
      </Button>
    );
  }

  const badges = (
    <div className="flex flex-wrap gap-1.5">
      {p.licenceVerified ? <VerifyBadge>Licence verified</VerifyBadge> : <VerifyBadge type={p.role === 'Counsellor' ? 'self-reported' : 'pending'}>{p.role === 'Counsellor' ? 'No statutory register' : 'Licence pending'}</VerifyBadge>}
      {p.degreeVerified && <VerifyBadge>Degree verified</VerifyBadge>}
    </div>
  );
  const caption = `${p.role} · ${p.qualification || '—'} · ${p.years} yrs · ${p.languages.join(', ')}`;
  const saveLabel = (
    <span className="flex items-center gap-1.5">
      {save.loading ? <Spinner size={14} /> : p.saved && <Icon name="bookmark" size={16} className="text-icon-brand" />}
      {p.saved ? 'Saved' : 'Save'}
    </span>
  );
  const video = p.video ? (
    <VideoIntro person={p.face} title={`Hear how ${p.first} works`} subtitle={`Video intro · ${p.video} · captions on`} onPlay={() => !p.isOwner && api.client.trackView(p.id, 'plays').catch(() => {})} />
  ) : (
    <div className="flex aspect-video w-full items-center justify-center rounded-xl bg-subtle t-body text-secondary">Video intro coming soon</div>
  );
  const banners = (
    <>
      {p.isOwner && (
        <Alert tone="info" title={p.status === 'live' ? 'This is how clients see your profile' : 'Preview — not visible to clients yet'}>
          {p.status === 'live' ? '          Changes you make to your public profile show up here right away.' : 'Finish setup and pass review to appear in matches.'}
        </Alert>
      )}
      {p.package && <Alert tone="success" title={`You have ${p.package.left} package session${p.package.left === 1 ? '' : 's'} left with ${p.first}`}>Book them anytime — no payment needed.</Alert>}
      {p.link?.status === 'ended' && <Alert tone="info">You moved on from {p.first} earlier. You can book again anytime.</Alert>}
    </>
  );

  return (
    <ClientShell active="Discover" nav={isClient ? 'app' : 'public'}>
      <MobileTopBar title="" right={!p.isOwner && <TopBarAction onClick={toggleSave}>{saveLabel}</TopBarAction>} />

      {/* Mobile */}
      <main className="flex flex-col gap-6 px-5 pb-8 pt-3 lg:hidden">
        {banners}
        <div className="flex flex-col gap-2.5">
          {video}
          {p.voice && <VoiceNote title={`Voice note · ${p.voice}`} subtitle={`In ${p.pronoun} own words`} />}
        </div>
        <div className="flex items-center gap-4">
          <Avatar name={p.face} label={p.name} size="L" />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <h1 className="t-h2 text-primary">{p.name}</h1>
            <p className="t-caption text-secondary">{caption}</p>
            {badges}
          </div>
        </div>
        <p className="t-quote-l text-primary">“{p.quote}”</p>
        <VerifiedTile p={p} onOpen={openSheet} />
        <PriceCard p={p} />
        <MeetCard p={p} />
        {!p.isOwner && slots.length > 0 && (
          <Card className="flex flex-col gap-3 p-5">
            <Overline>Next open slots</Overline>
            <div className="flex flex-wrap gap-1.5">
              {slots.slice(0, 4).map((s) => (
                <Chip key={s.start} onClick={() => book(s)} selected={booking.start === s.start}>
                  {dayLabel(s.start).split(' ').slice(0, 2).join(' ')} {timeShort(s.start)}
                </Chip>
              ))}
            </div>
          </Card>
        )}
        <HowIWork p={p} />
        <BestWith p={p} />
        <InWords p={p} />
      </main>
      <BottomBar>
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <p className="flex items-baseline gap-1">
              <span className="t-num-m text-primary">{inr(p.price)}</span>
              <span className="t-caption text-tertiary">/ session</span>
            </p>
            <p className="t-caption text-brand">{p.package ? `${p.package.left} package sessions left` : minEach ? `Packages from ${inr(minEach)}` : 'Single sessions'}</p>
          </div>
          {p.isOwner ? (
            <Button to="/practice/profile/edit" state={{ from: `/psychologist/${p.id}` }}>Edit profile</Button>
          ) : p.pending ? (
            <Button to="/sessions">Request waiting</Button>
          ) : (
            <Button onClick={() => book()} disabled={p.paused || p.status !== 'live'}>
              {p.paused ? 'Paused' : p.package ? 'Book' : 'Book a session'}
            </Button>
          )}
        </div>
      </BottomBar>

      {/* Desktop */}
      <div className="mx-auto hidden max-w-app flex-col px-12 pb-12 lg:flex">
        <button type="button" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/matches'))} className="flex w-fit items-center gap-2 py-0.5 t-label text-secondary hover:text-primary">
          <Icon name="chevron-left" size={16} />
          {p.isOwner ? 'Back' : 'Back to your matches'}
        </button>
        <div className="flex gap-8 pt-4">
          <main className="flex min-w-0 flex-1 flex-col gap-6">
            {banners}
            {p.video ? (
              <VideoIntro person={p.face} size="hero" title={`${p.name} · “What’s a first session with me like?”`} subtitle={`Video intro · ${p.video} · captions on`} onPlay={() => !p.isOwner && api.client.trackView(p.id, 'plays').catch(() => {})} />
            ) : (
              video
            )}
            <div className="flex items-center gap-6">
              <div className="flex min-w-0 flex-1 items-center gap-4">
                <Avatar name={p.face} label={p.name} size="XL" />
                <div className="flex min-w-0 flex-col gap-1.5">
                  <h1 className="t-h1 text-primary">{p.name}</h1>
                  <p className="t-caption text-secondary">{caption}</p>
                  {badges}
                </div>
              </div>
              {p.voice && <VoiceNote className="w-[380px] shrink-0" title={`Voice note · ${p.voice}`} subtitle={`In ${p.pronoun} own words`} />}
            </div>
            <p className="t-quote-l text-primary">“{p.quote}”</p>
            <HowIWork p={p} grid />
            <div className="grid grid-cols-2 gap-6">
              <InWords p={p} />
              <BestWith p={p} />
            </div>
          </main>
          <aside className="flex w-[400px] shrink-0 flex-col gap-6">
            <PriceCard p={p} dark cta={cta} />
            {!p.isOwner && (
              <Button variant="secondary" full onClick={toggleSave} disabled={save.loading} iconLeft={save.loading ? undefined : 'bookmark'}>
                {save.loading ? <Spinner size={16} /> : null}
                {p.saved ? `Saved · remove` : `Save ${p.first}`}
              </Button>
            )}
            <MeetCard p={p} />
            <VerifiedTile p={p} onOpen={openSheet} />
            {!p.isOwner && (
              <Card className="flex flex-col gap-3 p-5">
                <Overline>Next open slots</Overline>
                {slotsQ.loading ? (
                  <div className="flex gap-2">
                    {[0, 1, 2].map((i) => (
                      <Skeleton key={i} className="h-9 w-28 rounded-full" />
                    ))}
                  </div>
                ) : slotsQ.error ? (
                  <button type="button" onClick={slotsQ.reload} className="w-fit t-label-s text-brand">
                    Couldn’t load slots · try again
                  </button>
                ) : slots.length ? (
                  <>
                    <div className="flex flex-wrap gap-1.5">
                      {slots.slice(0, 6).map((s) => (
                        <Chip key={s.start} onClick={() => book(s)} selected={booking.psychId === p.id && booking.start === s.start}>
                          {dayLabel(s.start).split(' ').slice(0, 2).join(' ')} · {timeShort(s.start)}
                          {s.mode === 'In-person' ? ' · In-person' : ''}
                        </Chip>
                      ))}
                    </div>
                    <p className="t-caption text-tertiary">Pick one to book it — or {ctaLabel.toLowerCase()} to see every time.</p>
                  </>
                ) : (
                  <p className="t-caption text-secondary">{p.paused ? `${p.first} has paused new bookings.` : `No open slots in the next two weeks.`} Save the profile to come back later.</p>
                )}
              </Card>
            )}
          </aside>
        </div>
      </div>

      <VerificationSheet p={p} open={sheetOpen} onClose={closeSheet} />
    </ClientShell>
  );
}
