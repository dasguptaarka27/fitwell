import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import { Card, Overline } from '../../components/ui/Surface';
import { Alert, FormError } from '../../components/ui/States';
import InfoTooltip from '../../components/ui/InfoTooltip';
import { BottomBar, MobileTopBar } from '../../components/layout/MobileChrome';
import { PageHeader } from '../../components/layout/Shells';
import { SidebarApp, SidebarOnboarding } from '../../components/layout/Sidebar';
import { api, inr, now, SUBSCRIPTION_PLANS, DEFAULT_SUBSCRIPTION_PLAN } from '../../api';
import { useMutation } from '../../lib/hooks';
import { withPractice } from './withPractice';
import { addMonths, dateShort, startOfMonth } from '../../lib/dates';

function SubscriptionPaymentForm({ p }) {
  const navigate = useNavigate();
  const [receipt, setReceipt] = useState(null);
  const payment = useMutation(() => api.practice.recordSubscriptionPayment());
  const planKey = p.subscriptionPlanNext || p.subscriptionPlan || DEFAULT_SUBSCRIPTION_PLAN;
  const plan = SUBSCRIPTION_PLANS[planKey] || SUBSCRIPTION_PLANS[DEFAULT_SUBSCRIPTION_PLAN];
  const scheduled = !!p.subscriptionPlanNext;
  const returnTo = p.status === 'draft' ? '/practice/onboarding/availability' : '/practice/earnings';
  const effectiveDate = scheduled ? dateShort(startOfMonth(addMonths(now(), 1))) : 'today';
  const regularPrice = (SUBSCRIPTION_PLANS.monthly.amount / SUBSCRIPTION_PLANS.monthly.months) * plan.months;
  const discountAmount = regularPrice - plan.amount;
  const monthlyAverage = Math.round(plan.amount / plan.months);
  const period = plan.months === 1 ? 'month' : plan.months === 3 ? 'quarter' : 'year';

  const pay = async () => {
    try {
      setReceipt(await payment.run());
    } catch {
      /* shown */
    }
  };

  return (
    <div className="flex min-h-screen bg-canvas">
      {p.status === 'draft' ? <SidebarOnboarding current="fee" /> : <SidebarApp />}
      <div className="min-w-0 flex-1">
        <MobileTopBar title="Platform subscription" onBack={() => navigate('/practice/onboarding/fee-plan')} />
        <main className="mx-auto flex max-w-[880px] flex-col gap-5 px-5 pb-8 pt-4 lg:px-10 lg:py-10">
          <div className="hidden lg:block">
            <PageHeader
              overline="Practice setup · Platform subscription"
              title={receipt ? 'Payment recorded' : 'Review your subscription'}
              subtitle={`${plan.label} plan · simulated checkout`}
            />
          </div>
        {receipt ? (
          <Card className="flex flex-col items-center gap-3 p-7 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-subtle text-icon-brand"><Icon name="check" size={28} /></span>
            <Overline tone="brand">Demo payment recorded</Overline>
            <h2 className="t-h2 text-primary">{inr(receipt.amount)} {plan.label.toLowerCase()} payment</h2>
            <p className="t-body text-secondary">{scheduled ? `Your ${plan.label.toLowerCase()} plan takes effect ${effectiveDate}.` : `Your ${plan.label.toLowerCase()} plan is ready.`}</p>
            <p className="t-caption text-tertiary">Reference {receipt.reference}</p>
            <Button className="mt-2 hidden lg:inline-flex" onClick={() => navigate(returnTo)}>Continue</Button>
          </Card>
        ) : (
          <>
            <Card className="flex flex-col gap-4 p-6">
              <Overline>Order summary</Overline>
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-subtle text-icon-brand"><Icon name="repeat" size={20} /></span>
                <div className="min-w-0 flex-1">
                  <p className="t-body-strong text-primary">{plan.label} Fitwell plan</p>
                  <p className="t-caption text-secondary">{scheduled ? `Starts ${effectiveDate}` : `Billed ${plan.billingLabel}`}</p>
                </div>
              </div>
              <hr className="border-subtle" />
              {plan.discountPct > 0 && (
                <>
                  <div className="flex items-center">
                    <span className="flex-1 t-body text-secondary">Regular price · {plan.months} months</span>
                    <span className="t-label text-primary">{inr(regularPrice)}</span>
                  </div>
                  <div className="flex items-center">
                    <span className="flex-1 t-body text-secondary">{plan.label} discount ({plan.discountPct}%)</span>
                    <span className="t-label text-brand">−{inr(discountAmount)}</span>
                  </div>
                  <div className="flex items-center">
                    <span className="flex flex-1 items-center gap-1 t-caption text-secondary">
                      Monthly average cost
                      <InfoTooltip label="About monthly average cost">
                        This is the plan price divided by the months it covers. It helps compare plans; quarterly and yearly plans are paid upfront, not monthly.
                      </InfoTooltip>
                    </span>
                    <span className="t-label text-primary">{inr(monthlyAverage)} / month</span>
                  </div>
                </>
              )}
              <hr className="border-subtle" />
              <div className="flex items-center">
                <span className="flex-1 t-body-strong text-primary">Due in this demo checkout · {period}</span>
                <span className="t-title text-primary">{inr(plan.amount)}</span>
              </div>
            </Card>
            <Alert tone="info" title="Prototype payment">
              This records a simulated {plan.label.toLowerCase()} payment only; no money moves. Client payments have a separate 1.5% processing fee, itemised on invoices. Real payment handling and renewals need a payment provider.
            </Alert>
            <FormError error={payment.error} />
          </>
        )}
          {!receipt && <Button className="hidden w-fit lg:inline-flex" onClick={pay} loading={payment.loading} loadingText="Processing demo payment…">Pay {inr(plan.amount)} · demo</Button>}
        </main>
        <BottomBar>
          {receipt ? (
            <Button full onClick={() => navigate(returnTo)}>Continue</Button>
          ) : (
            <Button full onClick={pay} loading={payment.loading} loadingText="Processing demo payment…">Pay {inr(plan.amount)} · demo</Button>
          )}
        </BottomBar>
      </div>
    </div>
  );
}

export default withPractice(SubscriptionPaymentForm, 'fee');
