import { createContext, useContext, useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { api, authSession, currentUser, subscribe, getDb } from '../api';
import { useToast } from '../components/ui/Toast';
import Button from '../components/ui/Button';
import Logo from '../components/ui/Logo';

/*
 * Auth context: the signed-in user (read synchronously from the mock backend,
 * so guards never flash) + sign-out that works the same from every screen.
 */
const Ctx = createContext(null);

export function AuthProvider({ children }) {
  const [, force] = useState(0);
  const navigate = useNavigate();
  const toast = useToast();
  useEffect(() => {
    const a = authSession.subscribe(() => force((x) => x + 1));
    const b = subscribe(() => force((x) => x + 1));
    return () => {
      a();
      b();
    };
  }, []);
  const user = currentUser();
  const psych = user?.role === 'practitioner' ? getDb().psychs[user.psychId] : null;
  // Recomputed on every data change so screens reading the user (cards, settings…) stay current.
  const value = {
    user,
    psych,
    role: user?.role || null,
    signOut: () => {
      const wasPractice = user?.role === 'practitioner';
      api.auth.signOut();
      navigate(wasPractice ? '/practice' : '/', { replace: true });
      toast.success('You’ve signed out.');
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);

function WrongAccount({ want }) {
  const { user, signOut } = useAuth();
  const home = user.role === 'practitioner' ? '/practice/dashboard' : '/home';
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas p-6">
      <div className="flex w-full max-w-[440px] flex-col gap-5 rounded-xl border border-subtle bg-surface p-8 shadow-e2">
        <Logo />
        <h1 className="t-h2 text-primary">You’re signed in as a {user.role === 'practitioner' ? 'psychologist' : 'client'}</h1>
        <p className="t-body text-secondary">
          This page is for {want === 'practitioner' ? 'psychologists' : 'clients'}. Sign out to use a different account, or go back to your {user.role === 'practitioner' ? 'practice' : 'home'}.
        </p>
        <div className="flex flex-col gap-2.5">
          <Button to={home}>Go to my {user.role === 'practitioner' ? 'practice' : 'home'}</Button>
          <Button variant="secondary" onClick={signOut}>
            Sign out
          </Button>
        </div>
      </div>
    </div>
  );
}

/** Guards a route for one role; sends signed-out visitors to the right sign-in page. */
export function RequireAuth({ role, children }) {
  const { user, psych } = useAuth();
  const loc = useLocation();
  if (!user) {
    return <Navigate to={role === 'practitioner' ? '/practice/sign-in' : '/sign-in'} replace state={{ from: loc.pathname + loc.search }} />;
  }
  if (user.role !== role) return <WrongAccount want={role} />;
  if (role === 'client' && !user.first && loc.pathname !== '/about-you') return <Navigate to="/about-you" replace state={{ from: loc.pathname }} />;
  if (role === 'practitioner' && psych?.status === 'draft' && psych.onboarding && !psych.onboarding.aboutDone && loc.pathname !== '/practice/about-you') return <Navigate to="/practice/about-you" replace />;
  return children;
}

/** Sign-in / sign-up pages: bounce signed-in users to where they belong. */
export function PublicOnly({ role, children }) {
  const { user } = useAuth();
  const loc = useLocation();
  if (user && user.role === role) {
    const from = loc.state?.from;
    return <Navigate to={from || (role === 'practitioner' ? '/practice/dashboard' : user.first ? '/home' : '/about-you')} replace />;
  }
  return children;
}
