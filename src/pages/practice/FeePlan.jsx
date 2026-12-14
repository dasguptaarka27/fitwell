import { useState } from 'react';
import Tag from '../../components/ui/Tag';
import { Radio } from '../../components/ui/Controls';
import { Card, Overline } from '../../components/ui/Surface';
import { Alert } from '../../components/ui/States';
import InfoTooltip from '../../components/ui/InfoTooltip';
import { OnboardingShell } from '../../components/layout/Shells';
import { api, inr, now, SUBSCRIPTION_PLANS, DEFAULT_SUBSCRIPTION_PLAN, MONTHLY_SUBSCRIPTION_BASELINE, hasActiveSubscriptionPayment } from '../../api';
import { withPractice } from './withPractice';

const PLAN_KEYS = ['monthly', 'quarterly', 'yearly'];

function FeePlanForm({ p }) {
  const savedPlan = p.subscriptionPlanNext || p.subscriptionPlan;
  const current = Object.hasOwn(SUBSCRIPTION_PLANS, savedPlan) ? savedPlan : DEFAULT_SUBSCRIPTION_PLAN;
  const [plan, setPlan] = useState(current);
  const [saved, setSaved] = useState(current);
  const [note, setNote] = useState(null);
  const selected = SUBSCRIPTION_PLANS[plan];
  const regularPrice = (MONTHLY_SUBSCRIPTION_BASELINE / 12) * selected.months;
  const discountAmount = regularPrice - selected.amount;
  const monthlyEquivalent = Math.round(selected.amount / selected.months);
  const hasActivePayment = hasActiveSubscriptionPayment(p, now(), plan);

  const plans = (
    <div className="grid gap-4 lg:grid-cols-3">
      {PLAN_KEYS.map((key) => {
        const option = SUBSCRIPTION_PLANS[key];
        const isSelected = plan === key;
        const period = option.months === 1 ? 'month' : option.months === 3 ? 'quarter' : 'year';
        const monthlyAverage = Math.round(option.amount / option.months);
        return (
          <button
            key={key}
            type="button"
            aria-pressed={isSelected}
            onClick={() => setPlan(key)}
            className={`flex flex-col gap-4 rounded-xl bg-surface p-5 text-left transition-shadow lg:p-6 ${isSelected ? 'border-2 border-brand shadow-e2' : 'border border-subtle hover:shadow-e2'}`}
          >
            <span className="flex items-center gap-2.5">
              <Radio checked={isSelected} />
              <span className="flex-1 t-title text-primary">{option.label}</span>
              <Tag tone={option.discountPct ? 'accent' : 'neutral'}>{option.discountPct ? `Save ${option.discountPct}%` : 'Flexible'}</Tag>
            </span>
            <span className="flex items-end gap-2">
              <span className="t-num-xl text-primary">{inr(option.amount)}</span>
              <span className="pb-2 t-label text-secondary">/ {period}</span>
            </span>
            <span className="t-caption text-secondary">
              {option.months === 1
                ? 'Billed each month.'
                : `${inr(monthlyAverage)} per month, billed ${option.billingLabel}.`}
            </span>
          </button>
        );
      })}
    </div>
  );

  const calculator = (
    <Card className="flex flex-col gap-4 p-5 lg:p-6">
      <div>
        <Overline>Price breakdown · {selected.label}</Overline>
        <p className="mt-1 t-caption text-secondary">A clear total for the full billing term.</p>
      </div>
      <div className="flex flex-col gap-3">
        {selected.discountPct > 0 && (
          <>
            <div className="flex items-center justify-between gap-4">
              <span className="t-body text-secondary">Regular price · {selected.months} months</span>
              <span className="t-body text-primary">{inr(regularPrice)}</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="t-body text-secondary">{selected.label} discount ({selected.discountPct}%)</span>
              <span className="t-body-strong text-brand">−{inr(discountAmount)}</span>
            </div>
          </>
        )}
        <hr className="border-subtle" />
        <div className="flex items-center justify-between gap-4">
          <span className="t-body-strong text-primary">{selected.months === 1 ? 'Billed monthly' : `You pay · ${selected.billingLabel}`}</span>
          <span className="t-title text-primary">{inr(selected.amount)}</span>
        </div>
        {selected.months > 1 && (
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-1 t-caption text-secondary">
              Monthly average cost
              <InfoTooltip label="About monthly average cost">
                This is the plan price divided by the months it covers. It helps compare plans; quarterly and yearly plans are paid upfront, not monthly.
              </InfoTooltip>
            </span>
            <span className="t-label text-primary">{inr(monthlyEquivalent)} / month</span>
          </div>
        )}
      </div>
    </Card>
  );

  const banner = (
    <Alert tone="info" title="No Fitwell commission on client sessions">
      Client payment processing is 1.5% per transaction and is itemised separately on invoices. It is not part of your subscription price.
    </Alert>
  );

  const onSave = async () => {
    const result = await api.practice.saveFeePlan({ plan });
    setSaved(plan);
    setNote(result.effective === 'now' ? null : `Your ${selected.label.toLowerCase()} plan takes effect ${result.effective}.`);
  };

  const status = p.status !== 'draft' && (p.subscriptionPlanNext || note) && (
    <Alert tone="info" title={`You’re on the ${(SUBSCRIPTION_PLANS[p.subscriptionPlan] || SUBSCRIPTION_PLANS[DEFAULT_SUBSCRIPTION_PLAN]).label.toLowerCase()} plan`}>
      {p.subscriptionPlanNext
        ? `Switching to the ${SUBSCRIPTION_PLANS[p.subscriptionPlanNext].label.toLowerCase()} plan next month.`
        : note}
    </Alert>
  );

  return (
    <OnboardingShell
      step="fee"
      title="Choose your Fitwell subscription."
      subtitle="Step 4 of 5 · Your subscription is separate from client session pricing"
      mobileSubtitle="Separate from client session pricing"
      ctaLabel="Continue to payment"
      onSave={onSave}
      dirty={plan !== saved || p.status === 'draft' || !hasActivePayment}
      nextPath="/practice/onboarding/subscription-payment"
      showSaveChanges={false}
    >
      {status}
      <div className="flex flex-col gap-5">
        <div>
          <h2 className="t-h2 text-primary">A clear price for your Fitwell access.</h2>
          <p className="mt-1 t-body text-secondary">Choose how often you pay for Fitwell. Set client session rates and packages separately in Pricing &amp; plans.</p>
        </div>
        {plans}
        {calculator}
        {banner}
      </div>
    </OnboardingShell>
  );
}

export default withPractice(FeePlanForm, 'fee');
