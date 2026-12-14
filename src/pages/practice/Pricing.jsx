import { useState } from 'react';
import Icon from '../../components/ui/Icon';
import Tag from '../../components/ui/Tag';
import { Toggle, CheckRow, Stepper } from '../../components/ui/Controls';
import { InlineField } from '../../components/ui/Input';
import { Card, Overline } from '../../components/ui/Surface';
import { OnboardingShell } from '../../components/layout/Shells';
import { api, inr } from '../../api';
import { fieldError } from '../../lib/hooks';
import { withPractice, same } from './withPractice';

const num = (s) => Number(String(s).replace(/[^\d]/g, '')) || 0;
const fmt = (n) => (n ? n.toLocaleString('en-IN') : '');

function Select({ value, options, onChange, label }) {
  return (
    <span className="relative">
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="h-10 appearance-none rounded-md border border-default bg-surface pl-3 pr-8 t-label text-primary">
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
      <Icon name="chevron-down" size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-icon-secondary" />
    </span>
  );
}

/** P3 Pricing — per-session price first; packages, custom packages and sliding-scale seats are optional. */
function PricingForm({ p }) {
  const init = {
    price: p.price || 0,
    samePrice: p.samePrice !== false,
    packs: (p.packs || []).map((k) => ({ ...k })),
    custom: { on: false, min: 3, maxDiscount: 15, weeks: 16, auto: false, ...(p.custom || {}) },
    sliding: { on: false, seats: 2, price: 800, ...(p.sliding || {}) },
    policy: { reschedule: 24, lateFee: 50, ...(p.policy || {}) },
  };
  const [f, setF] = useState(init);
  const [saved, setSaved] = useState(init);
  const [error, setError] = useState(null);
  const fe = (k) => fieldError(error, k);
  const rate = f.price;
  const setPack = (i, patch) => setF((x) => ({ ...x, packs: x.packs.map((k, j) => (j === i ? { ...k, ...patch } : k)) }));
  const addPack = () => {
    const used = f.packs.map((k) => k.sessions);
    const n = [4, 6, 8, 10, 12].find((s) => !used.includes(s)) || 6;
    setF((x) => ({ ...x, packs: [...x.packs, { sessions: n, total: Math.round((rate * n * 0.92) / 50) * 50, weeks: n * 2, on: true }] }));
  };
  const onSave = async () => {
    setError(null);
    try {
      const r = await api.practice.savePricing(f);
      setSaved(f);
      return r;
    } catch (e) {
      setError(e);
      throw e;
    }
  };
  const customEach = Math.round(rate * (1 - f.custom.maxDiscount / 100 / 2));

  const rateCard = (
    <div className="flex flex-col gap-3.5 rounded-xl bg-brand-muted p-6">
      <Overline tone="brand">Your main price · per session</Overline>
      <label className={`flex items-center gap-2 rounded-lg border-2 bg-surface px-4 py-3 ${fe('price') ? 'border-danger' : 'border-focus'}`}>
        <span className="t-num-l text-tertiary">₹</span>
        <input aria-label="Price per session" inputMode="numeric" value={fmt(f.price)} onChange={(e) => setF((x) => ({ ...x, price: num(e.target.value) }))} className="min-w-0 flex-1 bg-transparent t-num-xl text-primary outline-none" />
        <span className="t-label text-secondary">/ 50 min</span>
      </label>
      {fe('price') && <p className="t-caption text-danger">{fe('price')}</p>}
      <CheckRow checked={f.samePrice} onChange={(v) => setF((x) => ({ ...x, samePrice: v }))}>
        Same price for online and in-person
      </CheckRow>
      <p className="t-caption text-secondary">This is what clients see first. Packages below are optional extras. Existing bookings keep the price they were booked at.</p>
    </div>
  );
  const customCard = (
    <div className="flex flex-col gap-3.5 rounded-xl bg-accent-subtle p-6">
      <div className="flex items-center gap-3">
        <Overline tone="accent" className="flex-1">
          Custom packages
        </Overline>
        <Toggle checked={f.custom.on} onChange={(v) => setF((x) => ({ ...x, custom: { ...x.custom, on: v } }))} label="Custom packages" />
      </div>
      <p className="t-body text-primary">Let clients build their own package within your rules — or create one for a specific client.</p>
      <div className={`flex flex-col gap-3.5 ${f.custom.on ? '' : 'pointer-events-none opacity-40'}`}>
        <div className="flex items-center gap-3">
          <span className="flex-1 t-label text-secondary">Minimum sessions</span>
          <Stepper value={f.custom.min} min={2} max={12} onChange={(v) => setF((x) => ({ ...x, custom: { ...x.custom, min: v } }))} />
        </div>
        <div className="flex items-center gap-3">
          <span className="flex-1 t-label text-secondary">Maximum discount</span>
          <InlineField value={`${f.custom.maxDiscount}`} onChange={(v) => setF((x) => ({ ...x, custom: { ...x.custom, maxDiscount: Math.min(99, num(v)) } }))} width="w-[72px]" suffix="%" />
        </div>
        {fe('customDiscount') && <p className="t-caption text-danger">{fe('customDiscount')}</p>}
        <div className="flex items-center gap-3">
          <span className="flex-1 t-label text-secondary">Valid for up to</span>
          <Select label="Valid for up to" value={f.custom.weeks} onChange={(v) => setF((x) => ({ ...x, custom: { ...x.custom, weeks: Number(v) } }))} options={[8, 12, 16, 24].map((w) => [w, `${w} weeks`])} />
        </div>
        <CheckRow checked={f.custom.auto} onChange={(v) => setF((x) => ({ ...x, custom: { ...x.custom, auto: v } }))}>
          Auto-approve requests inside these rules
        </CheckRow>
        <p className="t-caption text-secondary">Clients see about {inr(customEach)} per session for a custom package.</p>
      </div>
    </div>
  );
  const packagesCard = (
    <Card>
      <div className="flex items-center gap-3 px-5 py-4">
        <h2 className="flex-1 t-h3 text-primary">Packages</h2>
        <Tag>Optional</Tag>
      </div>
      {f.packs.length === 0 && <p className="border-t border-subtle px-5 py-3.5 t-body text-tertiary">No fixed packages — clients pay per session.</p>}
      {f.packs.map((k, i) => {
        const each = k.sessions ? Math.round(k.total / k.sessions) : 0;
        const save = rate * k.sessions - k.total;
        return (
          <div key={i} className={`flex flex-col gap-2 border-t border-subtle px-5 py-3.5 ${k.on ? '' : 'opacity-60'}`}>
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="t-label text-primary">{k.sessions}-session pack</p>
                <p className={`t-caption ${save < 0 ? 'text-danger' : 'text-brand'}`}>
                  {inr(each)} each · valid {k.weeks} weeks{save > 0 ? ` · saves ${inr(save)}` : save < 0 ? ' · costs more than single sessions' : ''}
                </p>
              </div>
              <InlineField prefix="₹" value={fmt(k.total)} onChange={(v) => setPack(i, { total: num(v) })} width="w-24 lg:w-[140px]" />
              <Toggle checked={k.on} onChange={(v) => setPack(i, { on: v })} label={`${k.sessions}-session pack`} />
              <button type="button" aria-label={`Remove ${k.sessions}-session pack`} className="p-1 text-icon-secondary" onClick={() => setF((x) => ({ ...x, packs: x.packs.filter((_, j) => j !== i) }))}>
                <Icon name="x" size={16} />
              </button>
            </div>
            {fe(`pack${i}`) && <p className="t-caption text-danger">{fe(`pack${i}`)}</p>}
          </div>
        );
      })}
      <button type="button" onClick={addPack} disabled={!rate} className="flex w-full items-center gap-2 border-t border-subtle px-5 py-3.5 t-label text-brand disabled:opacity-40">
        <Icon name="plus" size={16} />
        Add a fixed package
      </button>
    </Card>
  );
  const slidingCard = (
    <div className="flex flex-col gap-2.5 rounded-xl bg-lilac p-6">
      <div className="flex items-center gap-3">
        <Overline tone="lilac" className="flex-1">
          Sliding-scale seats
        </Overline>
        <Toggle checked={f.sliding.on} onChange={(v) => setF((x) => ({ ...x, sliding: { ...x.sliding, on: v } }))} label="Sliding-scale seats" />
      </div>
      <div className={`flex flex-wrap items-center gap-2 ${f.sliding.on ? '' : 'pointer-events-none opacity-40'}`}>
        <Stepper value={f.sliding.seats} min={1} max={10} onChange={(v) => setF((x) => ({ ...x, sliding: { ...x.sliding, seats: v } }))} />
        <span className="t-label text-primary">seats / month at</span>
        <InlineField prefix="₹" value={fmt(f.sliding.price)} onChange={(v) => setF((x) => ({ ...x, sliding: { ...x.sliding, price: num(v) } }))} width="w-24" />
      </div>
      <p className="t-caption text-secondary">Offered to clients who ask. Never shown as a discount on your card.</p>
    </div>
  );
  const policies = (
    <Card className="flex flex-col gap-3.5 p-6">
      <Overline>Policies</Overline>
      <div className="flex items-center gap-3">
        <span className="flex-1 t-label text-primary">Free reschedule or cancel up to</span>
        <Select label="Free reschedule up to" value={f.policy.reschedule} onChange={(v) => setF((x) => ({ ...x, policy: { ...x.policy, reschedule: Number(v) } }))} options={[12, 24, 48].map((h) => [h, `${h} hrs before`])} />
      </div>
      <div className="flex items-center gap-3">
        <span className="flex-1 t-label text-primary">Late cancellation fee</span>
        <Select label="Late cancellation fee" value={f.policy.lateFee} onChange={(v) => setF((x) => ({ ...x, policy: { ...x.policy, lateFee: Number(v) } }))} options={[[0, 'None'], [25, '25% of session'], [50, '50% of session'], [100, 'Full session']]} />
      </div>
      <p className="t-caption text-tertiary">Applied automatically when clients cancel or reschedule.</p>
    </Card>
  );
  const clientView = (
    <div className="flex flex-col gap-3 rounded-xl bg-inverse p-6">
      <Overline tone="on-dark">What clients see</Overline>
      <p className="flex items-end gap-1.5">
        <span className="t-num-l text-on-brand">{inr(rate)}</span>
        <span className="pb-1 t-label text-on-brand-muted">/ session</span>
      </p>
      {f.packs
        .filter((k) => k.on && k.total)
        .map((k) => (
          <div key={k.sessions} className="flex items-center gap-2 rounded-md bg-on-dark p-3">
            <span className="flex-1 t-label text-on-brand">{k.sessions} sessions</span>
            <span className="t-body-strong text-on-brand">{inr(k.total)}</span>
          </div>
        ))}
      {f.custom.on && (
        <div className="flex items-center gap-2 rounded-md bg-on-dark p-3">
          <span className="flex-1 t-label text-on-brand">Build your own</span>
          <span className="t-body-strong text-on-brand">from {f.custom.min} sessions</span>
        </div>
      )}
      <p className="t-caption text-on-brand-muted">Free cancellation up to {f.policy.reschedule} h before{f.policy.lateFee ? ` · ${f.policy.lateFee === 100 ? 'full' : `${f.policy.lateFee}%`} fee after` : ''}.</p>
    </div>
  );

  return (
    <OnboardingShell
      step="pricing"
      title="Your price, your decision"
      subtitle="Step 3 of 5 · Per-session price first. Packages are optional. We never set, discount or override your price."
      mobileSubtitle="Per-session first. Packages optional."
      ctaLabel="Continue to fee plan"
      onSave={onSave}
      dirty={!same(f, saved)}
    >
      <div className="flex flex-col gap-5 lg:hidden">
        {rateCard}
        {packagesCard}
        {customCard}
        {slidingCard}
        {policies}
        {clientView}
      </div>
      <div className="hidden gap-6 lg:flex">
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          <div className="grid grid-cols-2 gap-6">
            {rateCard}
            {customCard}
          </div>
          {packagesCard}
          <div className="grid grid-cols-2 gap-6">
            {slidingCard}
            {policies}
          </div>
        </div>
        <aside className="flex w-[360px] shrink-0 flex-col gap-6">
          {clientView}
          <div className="flex flex-col gap-2 rounded-xl bg-butter p-6">
            <Overline tone="butter">Your subscription is separate</Overline>
            <p className="t-body text-primary">Your subscription is separate from session pricing. Fitwell takes no commission from the fee you set for clients; payment processing remains itemised on every statement.</p>
          </div>
        </aside>
      </div>
    </OnboardingShell>
  );
}

export default withPractice(PricingForm, 'pricing');
