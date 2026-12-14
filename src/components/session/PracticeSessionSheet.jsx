import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from '../ui/Icon';
import Button from '../ui/Button';
import Tag from '../ui/Tag';
import Sheet from '../ui/Sheet';
import { Avatar } from '../ui/Media';
import { KeyValue, Overline } from '../ui/Surface';
import { TextArea } from '../ui/Input';
import { Spinner, ErrorState, FormError, Alert } from '../ui/States';
import { useToast } from '../ui/Toast';
import { SlotSheet, CancelDialog } from './SessionParts';
import { api, inr, now } from '../../api';
import { useMutation, useQuery } from '../../lib/hooks';
import { when as whenLabel, ago, until } from '../../lib/dates';

export function useMessageClient() {
  const navigate = useNavigate();
  const toast = useToast();
  return async (clientId) => {
    try {
      const t = await api.inbox.open({ clientId });
      navigate(`/practice/messages/${t.id}`);
    } catch (e) {
      toast.error(e);
    }
  };
}

/** Everything a practitioner can do with one session, in a sheet. */
export default function PracticeSessionSheet({ sessionId, onClose }) {
  const navigate = useNavigate();
  const toast = useToast();
  const open = !!sessionId;
  const q = useQuery(() => api.client.session(sessionId), [sessionId], { enabled: open });
  const s = q.data;
  const [note, setNote] = useState('');
  const [moving, setMoving] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const saveNote = useMutation(() => api.practice.saveSessionNote({ id: sessionId, note }));
  const complete = useMutation(() => api.practice.complete({ id: sessionId, note }));
  const message = useMessageClient();
  useEffect(() => setNote(s?.psychNote || ''), [s?.id, s?.psychNote]);

  const started = s && s.start <= now();
  const footer = s && (
    <div className="flex flex-wrap gap-2.5 lg:justify-end">
      {s.status === 'requested' && (
        <Button
          onClick={() => {
            onClose();
            navigate(`/practice/requests/${s.id}`);
          }}
        >
          Review request
        </Button>
      )}
      {s.status === 'confirmed' && s.mode === 'Online' && !started && (
        <Button iconLeft="video" to={`/practice/room/${s.id}`} disabled={!s.canJoin}>
          {s.canJoin ? 'Join room' : `Room opens ${until(s.start - 10 * 60000)}`}
        </Button>
      )}
      {s.status === 'confirmed' && started && (
        <Button
          loading={complete.loading}
          onClick={async () => {
            try {
              await complete.run();
              toast.success(`Marked complete. ${s.client.first} gets the fit check-in.`);
            } catch {
              /* shown */
            }
          }}
        >
          Save notes & mark complete
        </Button>
      )}
      {s.status === 'confirmed' && s.canJoin && started && (
        <Button variant="secondary" iconLeft="video" to={`/practice/room/${s.id}`}>
          Rejoin room
        </Button>
      )}
      {s.reschedule?.ok && (
        <Button variant="secondary" iconLeft="repeat" onClick={() => setMoving(true)}>
          Reschedule
        </Button>
      )}
      <Button variant="secondary" iconLeft="message" onClick={() => message(s.client.id)}>
        Message
      </Button>
      {s.canCancel && s.status === 'confirmed' && (
        <Button variant="ghost" onClick={() => setCancelling(true)}>
          Cancel session
        </Button>
      )}
    </div>
  );

  return (
    <>
      <Sheet open={open && !moving && !cancelling} onClose={onClose} width="lg:w-[600px]" title={s && <Overline tone="brand">{s.statusInfo.label}</Overline>} footer={footer}>
        {!s ? (
          q.error ? <ErrorState compact error={q.error} onRetry={q.reload} /> : <div className="flex justify-center py-10"><Spinner className="text-brand" /></div>
        ) : (
          <div className="flex flex-col gap-5">
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate(`/practice/clients/${s.client.id}`);
              }}
              className="flex items-center gap-3 text-left"
            >
              <Avatar name={s.client.face} label={s.client.name} size="L" />
              <div className="flex-1">
                <p className="t-h2 text-primary">{s.client.name}</p>
                <p className="t-caption text-secondary">{whenLabel(s.start)} · 50 min · {s.mode}</p>
              </div>
              <Icon name="chevron-right" size={18} className="text-icon-secondary" />
            </button>
            <div className="flex flex-wrap gap-1.5">
              <Tag tone={s.mode === 'In-person' ? 'accent' : 'lilac'}>{s.mode}</Tag>
              {s.no && <Tag>{s.no}</Tag>}
              <Tag tone={s.statusInfo.tone}>{s.statusInfo.label}</Tag>
            </div>
            {s.prepNote && (
              <div className="flex flex-col gap-1 rounded-lg bg-brand-muted p-4">
                <Overline tone="brand">{s.client.first}’s note for you</Overline>
                <p className="t-body text-primary">“{s.prepNote}”</p>
              </div>
            )}
            <div className="flex flex-col gap-2.5 rounded-lg border border-subtle p-4">
              <KeyValue k="Plan" v={s.plan.label} />
              <KeyValue k="Payment" v={s.payment ? `${inr(s.payment.amount)} · ${s.payment.status === 'held' ? 'held' : s.payment.status.replace('_', ' ')}` : s.plan.pkg ? 'From package' : '—'} />
              {s.room?.client?.joinedAt && !s.room.client.leftAt && <KeyValue k="Room" v={`${s.client.first} is waiting · joined ${ago(s.room.client.joinedAt)}`} vClass="t-label text-brand" />}
            </div>
            {s.status === 'confirmed' && s.end < now() && <Alert tone="warning" title="This session has ended">Add your notes and mark it complete so {s.client.first} gets the fit check-in and the invoice is final.</Alert>}
            {['confirmed', 'completed'].includes(s.status) && (
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <Icon name="lock" size={14} className="text-icon-secondary" />
                  <Overline className="flex-1">Private notes · only you</Overline>
                  {s.status === 'completed' && (
                    <button
                      type="button"
                      className="t-label-s text-brand disabled:text-tertiary"
                      disabled={note === (s.psychNote || '') || saveNote.loading}
                      onClick={async () => {
                        try {
                          await saveNote.run();
                          toast.success('Notes saved.');
                        } catch {
                          /* shown */
                        }
                      }}
                    >
                      {saveNote.loading ? 'Saving…' : note === (s.psychNote || '') ? 'Saved' : 'Save notes'}
                    </button>
                  )}
                </div>
                <TextArea value={note} onChange={setNote} rows={4} placeholder="What you covered, what you agreed for next time…" label="Private notes" />
              </div>
            )}
            {s.cancel && <Alert tone="info">Cancelled by {s.cancel.by === 'client' ? s.client.first : 'you'} {ago(s.cancel.at)}{s.cancel.late ? ' · late cancellation' : ''}{s.cancel.reason ? ` · “${s.cancel.reason}”` : ''}</Alert>}
            <FormError error={complete.error || saveNote.error} />
          </div>
        )}
      </Sheet>
      {s && (
        <SlotSheet
          open={moving}
          onClose={() => setMoving(false)}
          title={`Move ${s.client.first}’s session`}
          subtitle={`Currently ${whenLabel(s.start)}. ${s.client.first} is notified and can cancel free if the new time doesn’t work.`}
          role="practitioner"
          session={s}
          confirmLabel="Move to"
          onPick={async (slot) => {
            await api.client.reschedule({ id: s.id, start: slot.start, mode: slot.mode === 'Both' ? s.mode : slot.mode });
            toast.success(`Moved to ${whenLabel(slot.start)} · ${s.client.first} notified.`);
          }}
        />
      )}
      {s && <CancelDialog open={cancelling} onClose={() => setCancelling(false)} s={s} role="practitioner" onDone={onClose} />}
    </>
  );
}
