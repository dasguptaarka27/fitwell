import Logo from '../../components/ui/Logo';
import Icon from '../../components/ui/Icon';
import Button from '../../components/ui/Button';
import { VerifyBadge } from '../../components/ui/Badge';
import { AvatarStack } from '../../components/ui/Media';
import { VideoIntro, VoiceNote } from '../../components/ui/IntroMedia';
import { Glow, Overline } from '../../components/ui/Surface';
import TopNav from '../../components/layout/TopNav';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../state/Auth';
import { BottomBar } from '../../components/layout/MobileChrome';

const STEPS = [
  { n: '01', title: 'Tell us what you need', body: 'Concerns, budget per session, language and how you’d like it to feel.', cls: 'bg-brand-subtle' },
  { n: '02', title: 'Watch, verify, compare', body: 'Video intros, itemised credentials and the same style scales on every profile.', cls: 'bg-surface border border-subtle' },
  { n: '03', title: 'Book a session', body: 'Online or in-person. Add a package later only if it helps.', cls: 'bg-accent-subtle' },
];

/** C0 Welcome — mobile-first landing with weighted bento tiles; desktop hero + bento + how it works. */
export default function Welcome() {
  const { user } = useAuth();
  if (user?.role === 'client') return <Navigate to={user.first ? '/home' : '/about-you'} replace />;
  if (user?.role === 'practitioner') return <Navigate to="/practice/dashboard" replace />;
  return (
    <div className="relative overflow-hidden bg-canvas">
      <Glow tone="a" dark={false} className="-top-24 right-[-80px] h-80 w-80 lg:-top-56 lg:right-[-160px] lg:h-[700px] lg:w-[700px]" />
      <Glow tone="b" dark={false} className="hidden lg:block -left-56 top-[520px] h-[600px] w-[600px]" />
      <div className="relative">
        <TopNav variant="public" />

        {/* Mobile */}
        <main className="flex flex-col gap-6 px-5 pb-8 pt-4 lg:hidden">
          <div className="flex flex-col gap-3">
            <Logo />
            <h1 className="t-display-l text-primary">Find a therapist who fits — before the first session.</h1>
            <p className="t-body-l text-secondary">Watch them introduce themselves, see exactly what’s verified, and book one session at a time.</p>
          </div>
          <VideoIntro person="Riya" title="Hear how Riya works" subtitle="Video intro · 1:00 · real people, real rooms" />
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-2.5 rounded-xl bg-brand-subtle p-4">
              <Icon name="shield-check" size={22} className="text-icon-brand" />
              <p className="t-label text-primary">Honest, itemised verification</p>
            </div>
            <div className="flex flex-col gap-1 rounded-xl bg-accent-subtle p-4">
              <Overline tone="accent">Per session</Overline>
              <p className="t-num-m text-primary">₹800–2,000</p>
              <p className="t-caption text-secondary">Packages optional</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-butter p-4">
            <AvatarStack names={['Riya', 'Kavya', 'Farhan']} />
            <p className="t-label text-primary">Online or in-person — and you can switch anytime.</p>
          </div>
          <Button variant="secondary" size="M" icon="arrow-right" to="/for-psychologists" className="w-fit">
            Are you a psychologist?
          </Button>
        </main>
        <BottomBar>
          <Button full icon="arrow-right" to="/sign-in" state={{ mode: 'signup' }}>
            Get started
          </Button>
          <Button full variant="ghost" size="M" to="/sign-in" state={{ mode: 'signin' }}>
            I already have an account
          </Button>
        </BottomBar>

        {/* Desktop */}
        <main className="hidden flex-col lg:flex">
          <section className="mx-auto flex w-full max-w-app items-center gap-12 px-12 py-7">
            <div className="flex w-[500px] shrink-0 flex-col gap-6">
              <span className="inline-flex w-fit items-center gap-2 rounded-full border border-subtle bg-surface py-1.5 pl-2 pr-3 t-label-s text-secondary">
                <Icon name="sparkles" size={16} className="text-icon-accent" />
                Fit before the first session
              </span>
              <h1 className="t-display-xl text-primary">Find a therapist who fits — before the first session.</h1>
              <p className="t-body-l text-secondary">
                Watch them introduce themselves, see exactly what’s verified, and book one session at a time — with packages only if you want them.
              </p>
              <div className="flex gap-3">
                <Button icon="arrow-right" to="/sign-in" state={{ mode: 'signup' }} className="w-[200px]">
                  Find my matches
                </Button>
                <Button variant="secondary" href="#how" className="w-[200px]">
                  How matching works
                </Button>
              </div>
              <div className="flex gap-5 t-label-s text-secondary">
                {[
                  ['shield-check', 'Credentials itemised'],
                  ['rupee', 'Pay per session'],
                  ['globe', 'Online or in-person'],
                ].map(([i, l]) => (
                  <span key={l} className="flex items-center gap-1.5">
                    <Icon name={i} size={16} className="text-icon-brand" />
                    {l}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-4">
              <div className="grid grid-cols-[2fr_1fr] gap-4">
                <VideoIntro
                  person="Riya"
                  size="hero"
                  title="Riya A. · Clinical psychologist"
                  subtitle="“What’s a first session with me like?” · 1:00"
                />
                <div className="flex flex-col gap-3 rounded-xl border border-subtle bg-surface p-5 shadow-e2">
                  <Overline>What we’ve checked</Overline>
                  {[
                    ['RCI registration', 'verified'],
                    ['M.Phil, Clinical Psychology', 'verified'],
                    ['CBT certification', 'self-reported'],
                  ].map(([l, s]) => (
                    <div key={l} className="flex flex-col gap-1.5">
                      <p className="t-label text-primary">{l}</p>
                      <VerifyBadge type={s} className="w-fit" />
                    </div>
                  ))}
                </div>
              </div>
              <div id="pricing" className="scroll-mt-24 grid grid-cols-3 gap-4">
                <div className="flex flex-col gap-1.5 rounded-xl bg-inverse p-5">
                  <Overline tone="on-dark">Per session</Overline>
                  <p className="t-num-xl text-on-brand">₹1,200</p>
                  <p className="t-caption text-on-brand-muted">4-session packs save ₹400 — optional</p>
                </div>
                <div className="flex flex-col gap-2.5 rounded-xl bg-brand-muted p-4">
                  <Overline tone="brand">Or just listen</Overline>
                  <VoiceNote compact />
                </div>
                <div className="flex flex-col gap-2.5 rounded-xl bg-butter p-5">
                  <AvatarStack names={['Riya', 'Kavya', 'Farhan', 'Nandini']} size="M" overlap="-ml-2" />
                  <p className="t-title text-primary">Online or in-person, your choice</p>
                </div>
              </div>
            </div>
          </section>
          <section id="how" className="mx-auto grid w-full max-w-app scroll-mt-24 grid-cols-3 gap-4 px-12 pb-10 pt-4">
            {STEPS.map((s) => (
              <div key={s.n} className={`flex gap-4 rounded-xl p-6 ${s.cls}`}>
                <span className="t-num-l text-tertiary">{s.n}</span>
                <div className="flex flex-col gap-1">
                  <p className="t-title text-primary">{s.title}</p>
                  <p className="t-body text-secondary">{s.body}</p>
                </div>
              </div>
            ))}
          </section>
        </main>
      </div>
    </div>
  );
}
