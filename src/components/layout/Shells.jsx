import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Logo from '../ui/Logo';
import Icon from '../ui/Icon';
import Button from '../ui/Button';
import { Avatar } from '../ui/Media';
import { FormError } from '../ui/States';
import { useToast } from '../ui/Toast';
import TopNav from './TopNav';
import NotificationBell from './Notifications';
import { SidebarApp, SidebarOnboarding, PracticeAccountMenu, ONBOARDING_STEPS } from './Sidebar';
import { MobileTopBar, BottomBar, TabBar } from './MobileChrome';
import { usePracticeMe } from './usePracticeMe';
import { api } from '../../api';

/** Page heading block used on desktop screens: overline · title · subtitle · actions. */
export function PageHeader({ overline, title, subtitle, actions, size = 'h1', className = '' }) {
  return (
    <div className={`flex flex-col gap-4 lg:flex-row lg:items-end ${className}`}>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        {overline && <p className="t-overline text-brand">{overline}</p>}
        <h1 className={size === 'display' ? 't-display-l text-primary' : 't-h1 text-primary'}>{title}</h1>
        {subtitle && <p className={size === 'display' ? 't-body-l text-secondary' : 't-body text-secondary'}>{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

/** Client app shell: desktop TopNav + content; mobile chrome is provided per screen. */
export function ClientShell({ active, children, nav = 'app' }) {
  return (
    <div className="min-h-screen bg-canvas">
      <TopNav variant={nav} active={active} />
      {children}
    </div>
  );
}

/** Practitioner avatar → account menu (mobile header). */
function MobileAccount() {
  const pm = usePracticeMe();
  return (
    <PracticeAccountMenu
      placement="bottom"
      align="right"
      triggerClassName="rounded-full"
      trigger={<Avatar name={pm?.public?.face || pm?.first || '?'} label={pm?.name} size="M" />}
    />
  );
}

/** Practice app shell: sidebar on desktop; compact header + five-item tab bar on mobile. */
export function PracticeShell({ title, children, mobileAction, hideMobileTop = false, mobileTopBar, tabBar = true }) {
  return (
    <div className="flex min-h-screen bg-canvas">
      <SidebarApp />
      <div className="min-w-0 flex-1">
        {mobileTopBar}
        {!hideMobileTop && !mobileTopBar && (
          <div className="flex h-15 items-center gap-2.5 px-5 py-2 lg:hidden">
            {title ? <h1 className="flex-1 t-h2 text-primary">{title}</h1> : <Link to="/practice/dashboard" className="flex-1"><Logo /></Link>}
            {mobileAction}
            <NotificationBell />
            <MobileAccount />
          </div>
        )}
        <main className="mx-auto flex max-w-[1600px] flex-col gap-5 px-5 pb-6 pt-2 lg:gap-6 lg:px-10 lg:pb-12 lg:pt-9">{children}</main>
        {tabBar && !mobileTopBar && <TabBar variant="practice" />}
      </div>
    </div>
  );
}

/** Round icon button used in compact headers (bell, search, plus, download). */
export function HeaderIconButton({ icon, label, onClick, to }) {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={onClick || (() => to && navigate(to))}
      aria-label={label}
      className="flex h-10 w-10 items-center justify-center rounded-full border border-subtle bg-surface text-icon-primary"
    >
      <Icon name={icon} size={18} />
    </button>
  );
}

/**
 * Onboarding / profile-setup shell.
 *  - While setting up (draft): stepper, "Continue" saves then moves on; the last
 *    step submits the profile for review.
 *  - Once submitted or live: the same screens become settings pages with a
 *    "Save changes" button and the regular app sidebar.
 * `onSave` must return a promise; errors stay on the page.
 */
export function OnboardingShell({ step, title, subtitle, mobileTitle, mobileSubtitle, ctaLabel, ctaIcon = 'arrow-right', children, onSave, dirty = true, error, nextPath, showSaveChanges = true }) {
  const navigate = useNavigate();
  const toast = useToast();
  const pm = usePracticeMe();
  const [saving, setSaving] = useState(null);
  const [submitError, setSubmitError] = useState(null);
  const idx = ONBOARDING_STEPS.findIndex((s) => s.key === step);
  const s = ONBOARDING_STEPS[idx];
  const next = ONBOARDING_STEPS[idx + 1];
  const prev = ONBOARDING_STEPS[idx - 1];
  const editing = pm && pm.status !== 'draft';
  const done = (pm?.steps || []).filter((x) => x.done).map((x) => x.key);

  const save = async (then) => {
    setSaving(then);
    setSubmitError(null);
    try {
      await onSave();
      const destination = typeof nextPath === 'function' ? nextPath() : nextPath;
      if (destination) {
        navigate(destination);
      } else if (then === 'exit') {
        toast.success('Progress saved. Pick up where you left off anytime.');
        navigate('/practice/dashboard');
      } else if (editing) {
        toast.success('Changes saved — clients see them right away.');
      } else if (next) {
        navigate(next.path);
        window.scrollTo(0, 0);
      } else {
        await api.practice.submitForReview();
        navigate('/practice/live');
      }
    } catch (e) {
      setSubmitError(e);
      if (!e.field) window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
    } finally {
      setSaving(null);
    }
  };
  const onBack = () => navigate(prev ? prev.path : '/practice/about-you');
  const label = nextPath ? ctaLabel : editing ? 'Save changes' : ctaLabel;
  const err = error || submitError;

  return (
    <div className="flex min-h-screen bg-canvas">
      {editing ? <SidebarApp /> : <SidebarOnboarding current={step} />}
      <div className="min-w-0 flex-1">
        <MobileTopBar title={editing ? s.label : 'Set up practice'} onBack={editing ? () => navigate('/practice/dashboard') : onBack} />
        {!editing && (
          <div className="flex flex-col gap-2 px-5 pb-2 pt-1 lg:hidden">
            <div className="flex gap-1">
              {ONBOARDING_STEPS.map((o, i) => (
                <span key={o.key} className={`h-1 flex-1 rounded-full ${i === idx ? 'bg-accent' : done.includes(o.key) || i < idx ? 'bg-brand' : 'bg-track'}`} />
              ))}
            </div>
            <div className="flex justify-between t-label-s">
              <span className="text-secondary">
                Step {idx + 1} of 5 · {s.label}
              </span>
              <button type="button" onClick={() => save('exit')} className="text-brand" disabled={!!saving}>
                {saving === 'exit' ? 'Saving…' : 'Save & exit'}
              </button>
            </div>
          </div>
        )}
        <main className="mx-auto flex max-w-[1600px] flex-col gap-5 px-5 pb-6 pt-3 lg:gap-7 lg:px-10 lg:pb-12 lg:pt-9">
          <div className="lg:hidden">
            <h1 className="t-h1 text-primary">{mobileTitle || title}</h1>
            {(mobileSubtitle || subtitle) && <p className="mt-1.5 t-body text-secondary">{mobileSubtitle || subtitle}</p>}
          </div>
          <PageHeader
            className="hidden lg:flex"
            overline={editing ? `Practice setup · ${s.label}` : `Step ${idx + 1} · ${s.label}`}
            title={title}
            subtitle={editing ? subtitle?.replace(/^Step \d of 5 · /, '') : subtitle}
            actions={
              editing ? (
                showSaveChanges ? (
                  <Button size="M" onClick={() => save('stay')} loading={saving === 'stay'} disabled={!dirty}>
                    {dirty ? 'Save changes' : 'All changes saved'}
                  </Button>
                ) : null
              ) : (
                <Button variant="secondary" size="M" onClick={() => save('exit')} loading={saving === 'exit'}>
                  Save & exit
                </Button>
              )
            }
          />
          {children}
          <FormError error={err && !err.field ? err : err?.field ? { message: `${err.message} (see the highlighted field above)` } : null} />
          <div className="hidden justify-end gap-3 lg:flex">
            {!editing && (
              <Button variant="secondary" onClick={onBack}>
                Back
              </Button>
            )}
            <Button icon={editing ? undefined : ctaIcon} onClick={() => save('stay')} loading={saving === 'stay'} disabled={editing && !dirty} loadingText={editing ? 'Saving…' : next ? 'Saving…' : 'Publishing…'}>
              {editing && !dirty ? 'All changes saved' : label}
            </Button>
          </div>
        </main>
        <BottomBar>
          <Button full icon={editing ? undefined : ctaIcon} onClick={() => save('stay')} loading={saving === 'stay'} disabled={editing && !dirty} loadingText="Saving…">
            {editing && !dirty ? 'All changes saved' : label}
          </Button>
        </BottomBar>
      </div>
    </div>
  );
}
