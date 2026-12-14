import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Icon from '../../components/ui/Icon';
import Button from '../../components/ui/Button';
import { Face, Avatar } from '../../components/ui/Media';
import { TextArea } from '../../components/ui/Input';
import Sheet from '../../components/ui/Sheet';
import { ErrorState, Spinner, FormError, Alert } from '../../components/ui/States';
import { useToast } from '../../components/ui/Toast';
import { api, now, faceOf, displayName } from '../../api';
import { useAuth } from '../../state/Auth';
import { useMutation, useQuery, useTick } from '../../lib/hooks';
import { time, until } from '../../lib/dates';

/*
 * Simulated video room. Opens 10 minutes before the session and closes when it
 * ends; each side sees whether the other has joined. The camera preview uses
 * the real camera when the browser allows it, otherwise the profile photo.
 */
function useCamera(on) {
  const ref = useRef(null);
  const [state, setState] = useState('idle'); // idle | live | blocked
  useEffect(() => {
    if (!on) return undefined;
    let stream;
    let cancelled = false;
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported');
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        if (cancelled) return;
        if (ref.current) ref.current.srcObject = stream;
        setState('live');
      } catch {
        if (!cancelled) setState('blocked');
      }
    })();
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [on]);
  return [ref, state];
}

export default function VideoRoom() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const role = user.role;
  useTick(1000);
  const q = useQuery(() => api.client.session(sessionId), [sessionId]);
  const [phase, setPhase] = useState('lobby'); // lobby | call | ended
  const [mic, setMic] = useState(true);
  const [cam, setCam] = useState(true);
  const [useReal, setUseReal] = useState(false);
  const [videoRef, camState] = useCamera(useReal && cam);
  const join = useMutation(() => api.client.room({ id: sessionId, action: 'join' }));
  const [notesOpen, setNotesOpen] = useState(false);
  const [note, setNote] = useState('');
  const complete = useMutation(() => api.practice.complete({ id: sessionId, note }));
  const [joinedAt, setJoinedAt] = useState(null);
  const s = q.data;

  useEffect(() => {
    if (s?.psychNote && !note) setNote(s.psychNote);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s?.psychNote]);
  // Leave the room when navigating away.
  useEffect(
    () => () => {
      if (phase === 'call') api.client.room({ id: sessionId, action: 'leave' }).catch(() => {});
    },
    [phase, sessionId],
  );

  const back = role === 'practitioner' ? '/practice/calendar' : `/sessions/${sessionId}`;
  if (!s) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-inverse p-6">
        {q.error ? <ErrorState error={q.error} onRetry={q.reload} /> : <Spinner size={32} className="text-on-brand" />}
      </div>
    );
  }
  const other = role === 'client' ? { name: s.psych.name, face: s.psych.face, first: s.psych.first } : { name: s.client.name, face: s.client.face, first: s.client.first };
  const otherRole = role === 'client' ? 'practitioner' : 'client';
  const otherIn = s.room?.[otherRole]?.joinedAt && !s.room?.[otherRole]?.leftAt;
  const opensIn = s.start - 10 * 60000 - now();
  const ended = s.end < now() || s.status === 'completed';
  const elapsed = joinedAt ? Math.floor((now() - joinedAt) / 1000) : 0;
  const mmss = `${String(Math.floor(elapsed / 60)).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`;

  const doJoin = async () => {
    try {
      await join.run();
      setJoinedAt(now());
      setPhase('call');
    } catch {
      /* shown */
    }
  };
  const leave = async () => {
    await api.client.room({ id: sessionId, action: 'leave' }).catch(() => {});
    setPhase('ended');
  };

  const self = (
    <div className="relative h-full w-full overflow-hidden rounded-lg bg-panel-deep">
      {cam ? (
        useReal && camState === 'live' ? (
          <video ref={videoRef} autoPlay muted playsInline className="h-full w-full -scale-x-100 object-cover" />
        ) : (
          <Face name={faceOf(user)} rounded="rounded-none" className="h-full w-full" />
        )
      ) : (
        <div className="flex h-full w-full items-center justify-center">
          <Avatar name={faceOf(user)} label={displayName(user)} size="XL" />
        </div>
      )}
      <span className="absolute bottom-3 left-3 rounded-full bg-glass px-2.5 py-1 t-label-s text-primary">You{!mic ? ' · muted' : ''}</span>
    </div>
  );
  const controls = (
    <div className="flex items-center justify-center gap-3">
      <button type="button" onClick={() => setMic((m) => !m)} aria-pressed={!mic} aria-label={mic ? 'Mute microphone' : 'Unmute microphone'} className={`flex h-12 w-12 items-center justify-center rounded-full ${mic ? 'bg-surface text-icon-primary' : 'bg-danger-subtle text-danger'}`}>
        <Icon name="mic" size={20} />
      </button>
      <button type="button" onClick={() => setCam((c) => !c)} aria-pressed={!cam} aria-label={cam ? 'Turn camera off' : 'Turn camera on'} className={`flex h-12 w-12 items-center justify-center rounded-full ${cam ? 'bg-surface text-icon-primary' : 'bg-danger-subtle text-danger'}`}>
        <Icon name="video" size={20} />
      </button>
      {phase === 'call' && (
        <button type="button" onClick={() => (role === 'practitioner' ? setNotesOpen(true) : leave())} className="flex h-12 items-center gap-2 rounded-full bg-danger-subtle px-5 t-body-strong text-danger">
          <Icon name="x" size={18} />
          {role === 'practitioner' ? 'End session' : 'Leave'}
        </button>
      )}
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-inverse">
      <header className="flex items-center gap-3 px-5 py-4 lg:px-10">
        <button type="button" onClick={() => navigate(back)} aria-label="Leave room" className="flex h-10 w-10 items-center justify-center rounded-full bg-on-dark text-icon-on-brand">
          <Icon name="chevron-left" size={20} />
        </button>
        <div className="min-w-0 flex-1">
          <p className="t-label text-on-brand">Session with {other.name}</p>
          <p className="t-caption text-on-brand-muted">
            {time(s.start)} – {time(s.end)} · {phase === 'call' ? `In call · ${mmss}` : 'Private, end-to-end encrypted'}
          </p>
        </div>
        {phase === 'call' && <span className="rounded-full bg-accent px-3 py-1 t-label-s text-primary">● Live</span>}
      </header>

      <main className="mx-auto flex w-full max-w-[1100px] flex-1 flex-col gap-5 px-5 pb-8 lg:px-10">
        {phase === 'lobby' && (
          <div className="grid flex-1 gap-6 lg:grid-cols-[1.3fr_1fr] lg:items-center">
            <div className="flex flex-col gap-4">
              <div className="aspect-video">{self}</div>
              {controls}
              <div className="flex flex-wrap items-center justify-center gap-3">
                {!useReal ? (
                  <Button variant="on-dark" size="M" iconLeft="video" onClick={() => setUseReal(true)}>
                    Check my real camera
                  </Button>
                ) : camState === 'blocked' ? (
                  <span className="t-caption text-on-brand-muted">Camera unavailable or blocked here — showing your photo instead.</span>
                ) : camState === 'live' ? (
                  <span className="t-caption text-on-brand-muted">Camera looks good.</span>
                ) : (
                  <span className="flex items-center gap-2 t-caption text-on-brand-muted">
                    <Spinner size={12} /> Asking for camera access…
                  </span>
                )}
              </div>
            </div>
            <div className="flex flex-col gap-4 rounded-xl bg-on-dark p-6">
              <div className="flex items-center gap-3">
                <Avatar name={other.face} label={other.name} size="L" />
                <div>
                  <p className="t-h3 text-on-brand">{other.name}</p>
                  <p className="flex items-center gap-1.5 t-caption text-on-brand-muted">
                    <span className={`h-2 w-2 rounded-full ${otherIn ? 'bg-accent' : 'bg-on-dark'}`} />
                    {otherIn ? 'In the room' : role === 'client' ? 'Joins at the start time' : 'Not here yet'}
                  </p>
                </div>
              </div>
              {ended ? (
                <Alert tone="info" title="This session has ended">
                  {role === 'practitioner' ? 'Add your notes and mark it complete from the calendar.' : 'You’ll be asked for a 1-minute fit check-in once it’s marked complete.'}
                </Alert>
              ) : opensIn > 0 ? (
                <p className="t-body text-on-brand">The room opens {until(s.start - 10 * 60000)} ({time(s.start - 10 * 60000)}).</p>
              ) : (
                <p className="t-body text-on-brand">You can join now. {otherIn ? `${other.first} is waiting.` : `${other.first} will see that you’re here.`}</p>
              )}
              {s.prepNote && role === 'practitioner' && <p className="rounded-md bg-surface p-3 t-caption text-primary">Their note: “{s.prepNote}”</p>}
              <FormError error={join.error} />
              <Button variant="accent" full iconLeft="video" onClick={doJoin} loading={join.loading} loadingText="Joining…" disabled={opensIn > 0 || ended}>
                Join session
              </Button>
              <p className="t-caption text-on-brand-muted">A quiet corner and headphones help. In an emergency call 112.</p>
            </div>
          </div>
        )}

        {phase === 'call' && (
          <div className="flex flex-1 flex-col gap-4">
            <div className="relative flex-1 overflow-hidden rounded-xl bg-panel-deep" style={{ minHeight: 360 }}>
              {otherIn ? (
                <Face name={other.face} rounded="rounded-none" className="absolute inset-0 h-full w-full" />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center">
                  <Avatar name={other.face} label={other.name} size="XL" />
                  <p className="t-title text-on-brand">Waiting for {other.first}…</p>
                  <p className="t-caption text-on-brand-muted">They’ll appear here when they join.</p>
                </div>
              )}
              <div className="absolute bottom-4 right-4 aspect-video w-40 overflow-hidden rounded-lg border-2 border-on-dark lg:w-56">{self}</div>
              {otherIn && <span className="absolute left-4 top-4 rounded-full bg-glass px-2.5 py-1 t-label-s text-primary">{other.name}</span>}
            </div>
            {controls}
          </div>
        )}

        {phase === 'ended' && (
          <div className="m-auto flex max-w-md flex-col items-center gap-4 text-center">
            <Icon name="check" size={32} className="text-icon-on-brand" />
            <p className="t-h2 text-on-brand">You left the session</p>
            <p className="t-body text-on-brand-muted">{ended ? 'Thanks for joining.' : 'You can rejoin while the session is still running.'}</p>
            <div className="flex gap-3">
              {!ended && (
                <Button variant="accent" onClick={doJoin} loading={join.loading}>
                  Rejoin
                </Button>
              )}
              <Button variant="on-dark" onClick={() => navigate(back)}>
                Done
              </Button>
            </div>
          </div>
        )}
      </main>

      <Sheet
        open={notesOpen}
        onClose={() => !complete.loading && setNotesOpen(false)}
        width="lg:w-[520px]"
        title={<p className="t-h2 text-primary">End session with {other.first}</p>}
        footer={
          <div className="flex flex-col gap-2.5 lg:flex-row lg:justify-end">
            <Button
              variant="secondary"
              onClick={async () => {
                setNotesOpen(false);
                await leave();
              }}
              disabled={complete.loading}
            >
              Leave without completing
            </Button>
            <Button
              loading={complete.loading}
              onClick={async () => {
                try {
                  await complete.run();
                  await leave();
                  setNotesOpen(false);
                  toast.success(`Session marked complete. ${other.first} gets the fit check-in.`);
                } catch {
                  /* shown */
                }
              }}
            >
              Save notes & complete
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="t-body text-secondary">Private notes — only you can see these.</p>
          <TextArea value={note} onChange={setNote} rows={5} placeholder="What you covered, what you agreed for next time…" label="Private session notes" />
          <FormError error={complete.error} />
        </div>
      </Sheet>
    </div>
  );
}
