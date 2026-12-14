import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Icon from '../../components/ui/Icon';
import Button from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Media';
import { Skeleton, ErrorState, EmptyState, Spinner } from '../../components/ui/States';
import { ClientShell, PracticeShell } from '../../components/layout/Shells';
import { MobileTopBar, TabBar } from '../../components/layout/MobileChrome';
import { api } from '../../api';
import { useQuery } from '../../lib/hooks';
import { ago, time, sameDay, dayLabel } from '../../lib/dates';

function ThreadList({ q, base, activeId }) {
  if (q.loading && !q.data) {
    return (
      <div className="flex flex-col gap-3 p-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center gap-3 p-2">
            <Skeleton className="h-11 w-11 rounded-full" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-3.5 w-1/2" />
              <Skeleton className="h-3 w-3/4" />
            </div>
          </div>
        ))}
      </div>
    );
  }
  if (q.error && !q.data) return <ErrorState compact error={q.error} onRetry={q.reload} className="m-3" />;
  return (
    <ul className="flex flex-col p-2">
      {q.data.map((t) => (
        <li key={t.id}>
          <Link to={`${base}/${t.id}`} className={`flex items-center gap-3 rounded-lg p-3 ${t.id === activeId ? 'bg-brand-subtle' : 'hover:bg-brand-muted'}`}>
            <Avatar name={t.other.face} label={t.other.name} size="M" />
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2">
                <span className={`flex-1 truncate t-label ${t.unread ? 'text-primary' : 'text-secondary'}`}>{t.other.name}</span>
                {t.last && <span className="t-caption text-tertiary">{ago(t.last.at)}</span>}
              </span>
              <span className={`block truncate t-caption ${t.unread ? 'text-primary' : 'text-tertiary'}`}>{t.last ? `${t.last.mine ? 'You: ' : ''}${t.last.text}` : 'No messages yet'}</span>
            </span>
            {t.unread > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 t-label-s text-primary">{t.unread}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Conversation({ threadId, role, onBack }) {
  const q = useQuery(() => api.inbox.thread(threadId), [threadId]);
  const [text, setText] = useState('');
  const [outbox, setOutbox] = useState([]); // optimistic messages: { tempId, text, state: 'sending' | 'failed' }
  const end = useRef(null);
  const navigate = useNavigate();
  const t = q.data;

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' });
  }, [t?.messages.length, outbox.length]);

  const deliver = async (item) => {
    setOutbox((o) => o.map((x) => (x.tempId === item.tempId ? { ...x, state: 'sending' } : x)));
    try {
      await api.inbox.send({ threadId, text: item.text });
      // Keep it on screen until the refreshed thread includes it (no flicker).
      setOutbox((o) => o.map((x) => (x.tempId === item.tempId ? { ...x, state: 'sent' } : x)));
    } catch (e) {
      setOutbox((o) => o.map((x) => (x.tempId === item.tempId ? { ...x, state: 'failed', error: e.message } : x)));
    }
  };
  const send = () => {
    const body = text.trim();
    if (!body) return;
    const item = { tempId: Math.random().toString(36).slice(2), text: body, state: 'sending', at: Date.now() };
    setOutbox((o) => [...o, item]);
    setText('');
    deliver(item);
  };

  if (!t) {
    return (
      <div className="flex flex-1 flex-col">
        {q.error ? <ErrorState error={q.error} onRetry={q.reload} className="m-4" /> : <div className="flex flex-1 items-center justify-center p-10"><Spinner className="text-brand" /></div>}
      </div>
    );
  }

  const profileLink = role === 'client' ? `/psychologist/${t.other.id}` : `/practice/clients/${t.other.id}`;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-3 border-b border-subtle px-4 py-3">
        {onBack && (
          <button type="button" onClick={onBack} aria-label="Back to conversations" className="flex h-10 w-10 items-center justify-center rounded-full border border-subtle bg-surface text-icon-primary lg:hidden">
            <Icon name="chevron-left" size={20} />
          </button>
        )}
        <Avatar name={t.other.face} label={t.other.name} size="M" />
        <div className="min-w-0 flex-1">
          <p className="truncate t-body-strong text-primary">{t.other.name}</p>
          <p className="t-caption text-tertiary">{t.other.sub}</p>
        </div>
        <Button variant="secondary" size="M" onClick={() => navigate(profileLink)}>
          {role === 'client' ? 'Profile' : 'Client'}
        </Button>
      </div>
      <div className="flex min-h-[320px] flex-1 flex-col gap-2 overflow-y-auto px-4 py-4 lg:max-h-[calc(100vh-300px)]">
        {t.messages.length === 0 && outbox.length === 0 && <p className="m-auto max-w-xs text-center t-body text-tertiary">Say hello — {role === 'client' ? `${t.other.name.split(' ')[0]} usually replies within a day.` : 'your client sees it in their Messages.'}</p>}
        {t.messages.map((m, i) => {
          const prev = t.messages[i - 1];
          const showDay = !prev || !sameDay(prev.at, m.at);
          return (
            <div key={m.id} className="flex flex-col gap-2">
              {showDay && <p className="my-2 text-center t-caption text-tertiary">{dayLabel(m.at)}</p>}
              <div className={`flex max-w-[80%] flex-col gap-1 ${m.mine ? 'self-end items-end' : 'self-start items-start'}`}>
                <div className={`rounded-lg px-3.5 py-2.5 t-body ${m.mine ? 'rounded-br-xs bg-brand text-on-brand' : 'rounded-bl-xs border border-subtle bg-surface text-primary'}`}>
                  {m.text}
                  {m.attachment?.type === 'invoice' && (
                    <Link to={role === 'client' ? `/receipts/${m.attachment.paymentId}` : `/practice/earnings/invoice/${m.attachment.no}`} className={`mt-2 flex items-center gap-2 rounded-md px-3 py-2 t-label-s ${m.mine ? 'bg-on-dark text-on-brand' : 'bg-brand-muted text-brand'}`}>
                      <Icon name="file" size={14} /> {m.attachment.no}
                    </Link>
                  )}
                </div>
                <span className="t-caption text-tertiary">
                  {time(m.at)}
                  {m.mine && (m.seen ? ' · Seen' : ' · Sent')}
                </span>
              </div>
            </div>
          );
        })}
        {outbox
          .filter((x) => !(x.state === 'sent' && t.messages.some((m) => m.mine && m.text === x.text)))
          .map((m) => (
          <div key={m.tempId} className="flex max-w-[80%] flex-col items-end gap-1 self-end">
            <div className={`rounded-lg rounded-br-xs px-3.5 py-2.5 t-body ${m.state === 'failed' ? 'border border-danger bg-danger-subtle text-primary' : 'bg-brand text-on-brand opacity-70'}`}>{m.text}</div>
            {m.state === 'sending' || m.state === 'sent' ? (
              <span className="flex items-center gap-1.5 t-caption text-tertiary">
                <Spinner size={10} /> Sending…
              </span>
            ) : (
              <span className="flex items-center gap-2 t-caption text-danger">
                Not sent{m.error ? ` · ${m.error}` : ''}
                <button type="button" className="t-label-s text-brand" onClick={() => deliver(m)}>
                  Retry
                </button>
                <button type="button" className="t-label-s text-tertiary" onClick={() => setOutbox((o) => o.filter((x) => x.tempId !== m.tempId))}>
                  Discard
                </button>
              </span>
            )}
          </div>
        ))}
        <div ref={end} />
      </div>
      {t.endedNote && <p className="mx-4 mb-2 rounded-md bg-subtle p-2.5 t-caption text-secondary">{t.endedNote}</p>}
      {t.canSend ? (
        <form
          className="flex items-end gap-2 border-t border-subtle p-3"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <textarea
            aria-label="Message"
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, 2000))}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            rows={Math.min(4, Math.max(1, text.split('\n').length))}
            placeholder="Write a message…"
            className="min-h-[44px] flex-1 resize-none rounded-md border border-default bg-surface px-3.5 py-2.5 t-body text-primary outline-none placeholder:text-tertiary focus:border-2 focus:border-focus"
          />
          <button type="submit" disabled={!text.trim()} aria-label="Send" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-on-brand disabled:opacity-40">
            <Icon name="arrow-right" size={20} />
          </button>
        </form>
      ) : (
        <p className="border-t border-subtle p-4 text-center t-caption text-tertiary">You can’t send messages in this conversation.</p>
      )}
      <p className="px-4 pb-3 t-caption text-tertiary">Messages aren’t monitored around the clock. In an emergency, call 112 or Tele-MANAS on 14416.</p>
    </div>
  );
}

/** Messages — conversations between a client and their psychologist(s). */
export default function Messages({ role }) {
  const { threadId } = useParams();
  const navigate = useNavigate();
  const base = role === 'client' ? '/messages' : '/practice/messages';
  const q = useQuery(() => api.inbox.threads(), []);
  const empty = q.data && q.data.length === 0;

  const body = (
    <div className="flex min-h-[calc(100vh-220px)] overflow-hidden rounded-xl border border-subtle bg-surface lg:min-h-[600px]">
      <aside className={`w-full shrink-0 border-subtle lg:block lg:w-[320px] lg:border-r ${threadId ? 'hidden' : 'block'}`}>
        <p className="px-5 pb-1 pt-4 t-overline text-tertiary">Conversations</p>
        <ThreadList q={q} base={base} activeId={threadId} />
      </aside>
      <section className={`min-w-0 flex-1 flex-col ${threadId ? 'flex' : 'hidden lg:flex'}`}>
        {threadId ? (
          <Conversation key={threadId} threadId={threadId} role={role} onBack={() => navigate(base)} />
        ) : (
          <div className="m-auto max-w-sm p-8 text-center">
            <Icon name="message" size={28} className="mx-auto text-icon-secondary" />
            <p className="mt-3 t-body text-secondary">Choose a conversation.</p>
          </div>
        )}
      </section>
    </div>
  );
  const emptyState = (
    <EmptyState
      icon="message"
      title="No conversations yet"
      body={role === 'client' ? 'Once you send a request, you can message your psychologist here.' : 'Conversations with your clients show up here.'}
      action={
        <Button size="M" to={role === 'client' ? '/matches' : '/practice/clients'}>
          {role === 'client' ? 'Find a psychologist' : 'Go to clients'}
        </Button>
      }
    />
  );

  if (role === 'practitioner') {
    return (
      <PracticeShell title="Messages" mobileTopBar={threadId ? <span /> : undefined} tabBar={!threadId}>
        <h1 className="hidden t-h1 text-primary lg:block">Messages</h1>
        {empty ? emptyState : body}
      </PracticeShell>
    );
  }
  return (
    <ClientShell active="Messages">
      {!threadId && <MobileTopBar title="Messages" back={false} />}
      <main className="mx-auto flex max-w-app flex-col gap-4 px-0 pb-4 lg:px-12 lg:pb-12 lg:pt-6">
        <h1 className="hidden t-h1 text-primary lg:block">Messages</h1>
        <div className="px-0 lg:px-0">{empty ? <div className="px-5">{emptyState}</div> : body}</div>
      </main>
      {!threadId && <TabBar />}
    </ClientShell>
  );
}
