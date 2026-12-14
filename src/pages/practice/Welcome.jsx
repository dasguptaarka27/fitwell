import { Link } from 'react-router-dom';
import Logo from '../../components/ui/Logo';
import Icon from '../../components/ui/Icon';
import Button from '../../components/ui/Button';
import { PracticeStills } from '../../components/layout/AuthLayout';
import { Card, Overline } from '../../components/ui/Surface';

const STEPS = [
  ['01', 'Build your profile', 'Share your approach, credentials, languages and availability.'],
  ['02', 'Let clients meet you', 'A short video introduction helps people understand how you work before they request a session.'],
  ['03', 'Choose what works for you', 'Set your own session prices, choose a billing rhythm, and manage requests in one place.'],
];

export default function PracticeWelcome() {
  return (
    <div className="min-h-screen bg-canvas">
      <header className="relative z-10 mx-auto flex max-w-app items-center gap-5 px-5 py-4 lg:px-12">
        <Link to="/for-psychologists" aria-label="Fitwell for psychologists"><Logo /></Link>
        <nav className="ml-auto hidden items-center gap-6 lg:flex" aria-label="Psychologist information">
          <a href="#how" className="t-label text-secondary hover:text-primary">How it works</a>
          <a href="#pricing" className="t-label text-secondary hover:text-primary">Simple pricing</a>
          <Link to="/" className="t-label text-secondary hover:text-primary">For clients</Link>
        </nav>
        <Link to="/" className="ml-auto t-label text-secondary hover:text-primary lg:hidden">For clients</Link>
        <div className="hidden items-center gap-3 lg:flex">
          <Button size="M" variant="secondary" to="/practice/sign-in">Sign in</Button>
          <Button size="M" to="/practice">Create your practice</Button>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-app items-center gap-8 px-5 pb-10 pt-5 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14 lg:px-12 lg:pb-16 lg:pt-8">
          <div className="flex flex-col gap-5">
            <Overline tone="brand">Fitwell for psychologists</Overline>
            <h1 className="t-display-l text-primary lg:t-display-xl">Build a practice beyond referrals.</h1>
            <p className="t-body-l text-secondary">Help new clients understand your approach before they book. Keep control of your practice, your pricing and who you see.</p>
            <div className="flex flex-wrap gap-3">
              <Button icon="arrow-right" to="/practice">Set up your practice</Button>
              <Button variant="secondary" href="#how">See how it works</Button>
            </div>
            <p className="t-caption text-tertiary">Profile setup is free. Payment integrations shown in this prototype are simulated.</p>
          </div>
          <div className="flex flex-col gap-4 rounded-2xl bg-inverse p-5 lg:p-7">
            <p className="t-overline text-on-brand-muted">A more considered first connection</p>
            <PracticeStills />
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                ['Your practice', 'Set your availability and session modes'],
                ['Your voice', 'Introduce your approach in your own words'],
                ['Your boundaries', 'Choose which requests and plans work for you'],
              ].map(([title, body]) => (
                <div key={title} className="rounded-lg bg-on-dark p-3">
                  <p className="t-label text-on-brand">{title}</p>
                  <p className="mt-1 t-caption text-on-brand-muted">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="how" className="scroll-mt-24 bg-surface">
          <div className="mx-auto max-w-app px-5 py-10 lg:px-12 lg:py-14">
            <Overline tone="brand">How it works</Overline>
            <h2 className="mt-2 t-h1 text-primary">You stay in control at every step.</h2>
            <div className="mt-6 grid gap-3 lg:grid-cols-3">
              {STEPS.map(([number, title, body]) => (
                <Card key={number} className="flex gap-4 p-5">
                  <span className="t-num-m text-tertiary">{number}</span>
                  <div>
                    <h3 className="t-title text-primary">{title}</h3>
                    <p className="mt-1 t-body text-secondary">{body}</p>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section id="pricing" className="scroll-mt-24 mx-auto grid max-w-app gap-5 px-5 py-10 lg:grid-cols-[1fr_auto] lg:items-center lg:px-12 lg:py-14">
          <div>
            <Overline tone="accent">Clear, commission-free pricing</Overline>
            <h2 className="mt-2 t-h1 text-primary">A plan for your rhythm. No cut from your sessions.</h2>
            <p className="mt-2 max-w-2xl t-body text-secondary">Choose ₹300 monthly, ₹720 quarterly with 20% off, or ₹2,160 yearly with 40% off. No Fitwell commission on client sessions; a separate 1.5% processing fee applies to client payments.</p>
          </div>
          <div className="flex items-start gap-2 rounded-lg bg-butter p-4 lg:max-w-sm">
            <Icon name="info" size={18} className="mt-0.5 shrink-0 text-icon-primary" />
            <p className="t-caption text-primary">Checkout is simulated in this prototype. No real payment is collected.</p>
          </div>
        </section>
      </main>

      <footer className="flex flex-col items-start gap-3 border-t border-subtle bg-surface px-5 py-6 lg:flex-row lg:items-center lg:justify-between lg:px-12">
        <p className="t-caption text-secondary">Fitwell — thoughtful therapy matching for clients and psychologists.</p>
        <div className="flex gap-4">
          <Link to="/" className="t-label-s text-brand">Explore as a client</Link>
          <Link to="/practice/sign-in" className="t-label-s text-brand">Psychologist sign in</Link>
        </div>
      </footer>
    </div>
  );
}
