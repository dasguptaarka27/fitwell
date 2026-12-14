import { useState } from 'react';
import Icon from '../../components/ui/Icon';
import Tag from '../../components/ui/Tag';
import Input from '../../components/ui/Input';
import { ChipGroup } from '../../components/ui/Chip';
import InlineAdd from '../../components/ui/InlineAdd';
import { VerifyBadge } from '../../components/ui/Badge';
import { Card, IconBox, Overline } from '../../components/ui/Surface';
import { Spinner } from '../../components/ui/States';
import { OnboardingShell } from '../../components/layout/Shells';
import { practiceTypes } from '../../data/placeholder';
import { api, now } from '../../api';
import { fieldError, useDebounced, useQuery } from '../../lib/hooks';
import { dateShort } from '../../lib/dates';
import { withPractice, same } from './withPractice';

const FORMAT = /^[A-Z]-\d{5}$/;
const fileMeta = (file) => ({ name: file.name, size: file.size > 1e6 ? `${(file.size / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(file.size / 1e3))} KB` });

function RegistrationCard({ type, number, setNumber, name, setName, check, error }) {
  const body = type === 'Psychiatrist' ? 'NMC' : 'RCI';
  const counsellor = type === 'Counsellor';
  const r = check.data;
  const state = counsellor ? 'self' : check.loading ? 'checking' : r?.state || 'empty';
  const badge = counsellor ? 'self-reported' : state === 'matched' ? 'verified' : state === 'unmatched' ? 'pending' : null;
  return (
    <Card className="flex flex-col gap-4 p-5">
      <div className="flex items-center gap-3">
        <h3 className="flex-1 t-h3 text-primary">{counsellor ? 'Registration' : `${body} registration`}</h3>
        {badge && <VerifyBadge type={badge}>{badge === 'pending' ? 'Not matched yet' : counsellor ? 'Self-reported' : undefined}</VerifyBadge>}
      </div>
      {counsellor ? (
        <p className="t-body text-secondary">Counsellors don’t have a statutory register in India. Your card shows “Self-reported” until we check a certificate.</p>
      ) : (
        <>
          <div className="grid gap-3 lg:grid-cols-2">
            <Input
              label={`${body} registration number`}
              value={number}
              onChange={(v) => setNumber(v.toUpperCase().slice(0, 7))}
              placeholder="A-12345"
              status={fieldError(error, 'regNumber') || state === 'unmatched' ? 'error' : state === 'matched' ? 'matched' : 'default'}
              trailing={state === 'checking' ? <Spinner size={16} className="text-brand" /> : null}
              hint={
                fieldError(error, 'regNumber') ||
                (state === 'checking'
                  ? `Checking the ${body} register…`
                  : state === 'unmatched'
                    ? r.reason
                    : state === 'format'
                      ? 'Use the format A-12345'
                      : state === 'matched'
                        ? undefined
                        : `Matched against the ${body} register`)
              }
            />
            <Input label="Name as registered" value={name} onChange={setName} status={fieldError(error, 'regName') ? 'error' : 'default'} hint={fieldError(error, 'regName')} />
          </div>
          {check.error && <p className="t-caption text-danger">Couldn’t reach the register — {check.error.message} <button type="button" className="t-label-s text-brand" onClick={check.reload}>Retry</button></p>}
          {state === 'matched' && (
            <div className="flex items-center gap-2.5 rounded-md bg-brand-muted p-3" role="status">
              <Icon name="shield-check" size={18} className="text-icon-brand" />
              <p className="t-caption text-brand">Matched against the {body} register today. We re-check every 12 months.</p>
            </div>
          )}
          {state === 'unmatched' && (
            <div className="flex items-center gap-2.5 rounded-md bg-danger-subtle p-3" role="alert">
              <Icon name="info" size={18} className="text-danger" />
              <p className="t-caption text-danger">Check the number and name. If they’re right, continue — we’ll review it manually and your card shows “Pending review” until then.</p>
            </div>
          )}
          <p className="t-caption text-tertiary">Demo register numbers: A-12345 (Riya A.), A-40112 (Test Psychologist), A-55555 (Demo Practitioner).</p>
        </>
      )}
    </Card>
  );
}

/** P1 Verify credentials — step 1 of 5. */
function CredentialsForm({ p }) {
  const c = p.credentials || {};
  const init = {
    type: c.type || p.role || 'Clinical psychologist',
    regNumber: c.regNumber || '',
    regName: c.regName || p.name || '',
    degree: c.degree || '',
    university: c.university || '',
    degreeFile: c.degreeFile || null,
    training: c.training || [],
  };
  const [f, setF] = useState(init);
  const [saved, setSaved] = useState(init);
  const [error, setError] = useState(null);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const dn = useDebounced(f.regNumber, 450);
  const dname = useDebounced(f.regName, 450);
  const counsellor = f.type === 'Counsellor';
  const check = useQuery(() => (FORMAT.test(dn) ? api.practice.checkRegistration({ number: dn, name: dname }) : Promise.resolve({ state: dn ? 'format' : 'empty' })), [dn, dname, counsellor], { enabled: !counsellor, live: false });
  const r = check.data;
  const body = f.type === 'Psychiatrist' ? 'NMC' : 'RCI';
  const regStatus = counsellor ? 'self-reported' : r?.state === 'matched' ? 'verified' : 'pending';
  const regMeta = { 'self-reported': 'Self-reported', verified: `Verified · ${body} register · ${dateShort(now())}`, pending: r?.state === 'unmatched' ? 'Pending manual review' : 'Not checked yet' }[regStatus];
  const addTraining = (label) => setF((x) => ({ ...x, training: [...x.training, { id: `t${now()}`, label, file: null, status: 'self-reported' }] }));
  const degreeStatus = c.degreeStatus === 'verified' && same(f.degreeFile, c.degreeFile) && f.degree === c.degree ? 'verified' : 'pending';

  const onSave = async () => {
    setError(null);
    try {
      await api.practice.saveCredentials(f);
      setSaved(f);
    } catch (e) {
      setError(e);
      throw e;
    }
  };

  const clientView = (
    <div className="flex flex-col gap-3 rounded-xl bg-inverse p-5">
      <Overline tone="on-dark">How clients will see this</Overline>
      {[
        { label: counsellor ? 'Counsellor' : `${body} registration`, meta: regMeta, status: regStatus },
        f.degree ? { label: f.degree, meta: degreeStatus === 'verified' ? 'Verified · certificate reviewed' : f.degreeFile ? 'In review · ~2 working days' : 'Add a certificate to verify', status: degreeStatus } : null,
        ...f.training.map((t) => ({ label: t.label, meta: t.file ? 'Uploaded, not yet checked' : 'Self-reported', status: 'self-reported' })),
      ]
        .filter(Boolean)
        .map((row) => (
          <div key={row.label} className="flex items-center gap-2.5 rounded-md bg-surface p-3">
            <div className="min-w-0 flex-1">
              <p className="t-label text-primary">{row.label}</p>
              <p className="t-caption text-tertiary">{row.meta}</p>
            </div>
            <VerifyBadge type={row.status} />
          </div>
        ))}
      <p className="t-caption text-on-brand-muted">We only say “Verified” for what we’ve actually checked — never a blanket “vetted” badge. Your card shows “Licence verified” once the register matches.</p>
    </div>
  );

  return (
    <OnboardingShell
      step="credentials"
      title="Verify your credentials"
      subtitle="Step 1 of 5 · about 3 minutes · Clients see exactly what was checked"
      mobileSubtitle="About 3 minutes · clients see exactly what was checked"
      ctaLabel="Continue to identity profile"
      onSave={onSave}
      dirty={!same(f, saved)}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:gap-6">
        <div className="flex min-w-0 flex-1 flex-col gap-4 lg:gap-5">
          <Card className="flex flex-col gap-3 p-4 lg:p-5">
            <div className="flex items-center gap-2">
              <h2 className="flex-1 t-title text-primary">You practise as</h2>
              <Tag tone="accent">Clients filter by this</Tag>
            </div>
            <ChipGroup options={practiceTypes} value={f.type} onChange={set('type')} multiple={false} />
            <p className="t-caption text-tertiary">We check this against your registration — RCI for psychologists, NMC for psychiatrists. Counsellors show “Self-reported” until a certificate is checked.</p>
          </Card>
          <RegistrationCard type={f.type} number={f.regNumber} setNumber={set('regNumber')} name={f.regName} setName={set('regName')} check={check} error={error} />
          <Card className="flex flex-col gap-4 p-5">
            <div className="flex items-center gap-3">
              <h3 className="flex-1 t-h3 text-primary">Highest qualification</h3>
              <VerifyBadge type={degreeStatus}>{degreeStatus === 'verified' ? 'Verified' : 'In review · ~2 working days'}</VerifyBadge>
            </div>
            <div className="grid gap-3 lg:grid-cols-2">
              <Input label="Degree" value={f.degree} onChange={set('degree')} placeholder="M.Phil, Clinical Psychology" status={fieldError(error, 'degree') ? 'error' : 'default'} hint={fieldError(error, 'degree')} />
              <Input label="University & year" value={f.university} onChange={set('university')} placeholder="University name · 2018" />
            </div>
            <div className="flex items-center gap-3 rounded-md bg-subtle p-3">
              <IconBox tone="surface" size="h-9 w-9">
                <Icon name={f.degreeFile ? 'file' : 'upload'} size={18} className="text-icon-brand" />
              </IconBox>
              <div className="min-w-0 flex-1">
                <p className="t-label text-primary">{f.degreeFile?.name || 'No certificate uploaded'}</p>
                <p className="t-caption text-tertiary">{f.degreeFile ? `Uploaded · ${f.degreeFile.size}` : 'PDF or photo, up to 10 MB'}</p>
              </div>
              <label className="cursor-pointer t-label text-brand">
                {f.degreeFile ? 'Replace' : 'Upload'}
                <input type="file" className="sr-only" accept=".pdf,image/*" onChange={(e) => e.target.files?.[0] && set('degreeFile')(fileMeta(e.target.files[0]))} />
              </label>
            </div>
          </Card>
          <Card className="flex flex-col gap-3 p-5">
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <h3 className="t-h3 text-primary">Training & coursework</h3>
                <p className="t-caption text-tertiary">Optional · shown as Self-reported until checked</p>
              </div>
              <Tag tone="accent">Clients look for this</Tag>
            </div>
            {f.training.map((t) => (
              <div key={t.id} className="flex items-center gap-3 rounded-md border border-subtle p-3">
                <Icon name={t.file ? 'file' : 'upload'} size={18} className="text-icon-brand" />
                <div className="min-w-0 flex-1">
                  <p className="t-label text-primary">{t.label}</p>
                  <p className="t-caption text-tertiary">{t.file ? `${t.file.name || t.file} uploaded` : 'No document yet'}</p>
                </div>
                <label className="cursor-pointer t-label-s text-brand">
                  {t.file ? 'Replace' : 'Upload'}
                  <input type="file" className="sr-only" accept=".pdf,image/*" onChange={(e) => e.target.files?.[0] && setF((x) => ({ ...x, training: x.training.map((y) => (y.id === t.id ? { ...y, file: fileMeta(e.target.files[0]) } : y)) }))} />
                </label>
                <button type="button" aria-label={`Remove ${t.label}`} className="p-1 text-icon-secondary" onClick={() => setF((x) => ({ ...x, training: x.training.filter((y) => y.id !== t.id) }))}>
                  <Icon name="x" size={16} />
                </button>
              </div>
            ))}
            <InlineAdd label="+ Add training" placeholder="Training or course name" onAdd={addTraining} />
          </Card>
          <div className="lg:hidden">{clientView}</div>
        </div>
        <aside className="hidden w-[380px] shrink-0 flex-col gap-5 lg:flex">
          {clientView}
          <div className="flex flex-col gap-2 rounded-xl bg-butter p-5">
            <Overline tone="butter">Why we ask</Overline>
            <p className="t-body text-primary">Clients told us they check a psychologist’s degree and training before booking — usually by searching Google and LinkedIn. Showing it here, honestly labelled, saves them that step.</p>
          </div>
        </aside>
      </div>
    </OnboardingShell>
  );
}

export default withPractice(CredentialsForm, 'credentials');
