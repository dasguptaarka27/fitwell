import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { RequireAuth, PublicOnly } from './state/Auth';
import { session } from './api/storage';
import DemoPanel, { NetworkBanner } from './components/layout/DemoPanel';

// Client app (mobile-first)
import Welcome from './pages/client/Welcome';
import SignIn from './pages/client/SignIn';
import { ForgotPassword, ResetPassword } from './pages/auth/Recovery';
import AboutYou from './pages/client/AboutYou';
import ClientProfileEdit from './pages/client/ProfileEdit';
import Intake from './pages/client/Intake';
import Matches from './pages/client/Matches';
import Profile from './pages/client/Profile';
import Compare from './pages/client/Compare';
import BookingOptions from './pages/client/BookingOptions';
import ModeSlotPay from './pages/client/ModeSlotPay';
import Booked from './pages/client/Booked';
import Home from './pages/client/Home';
import Sessions from './pages/client/Sessions';
import SessionDetail from './pages/client/SessionDetail';
import FitCheckIn from './pages/client/FitCheckIn';
import Switch from './pages/client/Switch';
import Me from './pages/client/Me';
import Receipt from './pages/client/Receipt';
import Messages from './pages/shared/Messages';
import VideoRoom from './pages/shared/VideoRoom';

// Practice tool (desktop-first)
import SignUp from './pages/practice/SignUp';
import PracticeSignIn from './pages/practice/SignIn';
import PracticeAboutYou from './pages/practice/AboutYou';
import Credentials from './pages/practice/Credentials';
import Identity from './pages/practice/Identity';
import Pricing from './pages/practice/Pricing';
import FeePlan from './pages/practice/FeePlan';
import Availability from './pages/practice/Availability';
import Live from './pages/practice/Live';
import Dashboard from './pages/practice/Dashboard';
import Requests from './pages/practice/Requests';
import Calendar from './pages/practice/Calendar';
import Clients from './pages/practice/Clients';
import ClientDetail from './pages/practice/ClientDetail';
import Earnings from './pages/practice/Earnings';
import Invoice from './pages/practice/Invoice';
import PracticeSettings from './pages/practice/Settings';
import PracticeWelcome from './pages/practice/Welcome';
import SubscriptionPayment from './pages/practice/SubscriptionPayment';

function RouteEffects() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    // Keep position when only a sheet/dialog route toggles over the same page.
    if (!/\/(verified|filters)$/.test(pathname)) window.scrollTo(0, 0);
    session.set('fw.route', pathname + search);
  }, [pathname, search]);
  return null;
}

const C = (el) => <RequireAuth role="client">{el}</RequireAuth>;
const P = (el) => <RequireAuth role="practitioner">{el}</RequireAuth>;

/* Screen codes from the Figma file are noted beside each route. */
export default function App() {
  return (
    <>
      <RouteEffects />
      <NetworkBanner />
      <Routes>
        {/* Public */}
        <Route path="/" element={<Welcome />} /> {/* C0 */}
        <Route path="/sign-in" element={<PublicOnly role="client"><SignIn /></PublicOnly>} /> {/* C0b */}
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/psychologist/:id" element={<Profile />} /> {/* C3 */}
        <Route path="/psychologist/:id/verified" element={<Profile />} /> {/* C4 */}

        {/* A1 · Client — discover & decide */}
        <Route path="/about-you" element={C(<AboutYou />)} /> {/* C0c */}
        <Route path="/intake" element={C(<Intake />)} /> {/* C1 */}
        <Route path="/matches" element={C(<Matches />)} /> {/* C2 */}
        <Route path="/matches/filters" element={C(<Matches />)} /> {/* C2b */}
        <Route path="/compare/select" element={C(<Matches />)} /> {/* C2c */}
        <Route path="/compare" element={C(<Compare />)} /> {/* C5 */}
        {/* A2 · Client — commit & keep going */}
        <Route path="/book/:id" element={C(<BookingOptions />)} /> {/* C6 */}
        <Route path="/book/:id/when" element={C(<ModeSlotPay />)} /> {/* C7 */}
        <Route path="/booked/:sessionId" element={C(<Booked />)} /> {/* C7b / C7c (by mode) */}
        <Route path="/home" element={C(<Home />)} /> {/* C8 */}
        <Route path="/sessions" element={C(<Sessions />)} /> {/* C8b */}
        <Route path="/sessions/:id" element={C(<SessionDetail />)} />
        <Route path="/check-in/:sessionId" element={C(<FitCheckIn />)} /> {/* C9 */}
        <Route path="/check-in" element={C(<FitCheckIn />)} />
        <Route path="/switch" element={C(<Switch />)} /> {/* C9b */}
        <Route path="/me" element={C(<Me />)} /> {/* C10 */}
        <Route path="/me/:section" element={C(<Me />)} />
        <Route path="/me/profile/edit" element={C(<ClientProfileEdit />)} />
        <Route path="/receipts/:id" element={C(<Receipt />)} />
        <Route path="/messages" element={C(<Messages role="client" />)} />
        <Route path="/messages/:threadId" element={C(<Messages role="client" />)} />
        <Route path="/room/:sessionId" element={C(<VideoRoom />)} />

        {/* B1 · Psychologist — practice onboarding */}
        <Route path="/practice" element={<PublicOnly role="practitioner"><SignUp /></PublicOnly>} /> {/* P0 */}
        <Route path="/for-psychologists" element={<PracticeWelcome />} />
        <Route path="/practice/sign-in" element={<PublicOnly role="practitioner"><PracticeSignIn /></PublicOnly>} />
        <Route path="/practice/about-you" element={P(<PracticeAboutYou />)} /> {/* P0b */}
        <Route path="/practice/onboarding/credentials" element={P(<Credentials />)} /> {/* P1 */}
        <Route path="/practice/onboarding/identity" element={P(<Identity />)} /> {/* P2 */}
        <Route path="/practice/profile/edit" element={P(<Identity />)} />
        <Route path="/practice/onboarding/pricing" element={P(<Pricing />)} /> {/* P3 */}
        <Route path="/practice/onboarding/fee-plan" element={P(<FeePlan />)} /> {/* P4 */}
        <Route path="/practice/onboarding/subscription-payment" element={P(<SubscriptionPayment />)} />
        <Route path="/practice/onboarding/availability" element={P(<Availability />)} /> {/* P4b */}
        <Route path="/practice/live" element={P(<Live />)} /> {/* P4c */}
        {/* B2 · Psychologist — ongoing practice */}
        <Route path="/practice/dashboard" element={P(<Dashboard />)} /> {/* P5 */}
        <Route path="/practice/requests" element={P(<Requests />)} /> {/* P6 */}
        <Route path="/practice/requests/:id" element={P(<Requests />)} />
        <Route path="/practice/calendar" element={P(<Calendar />)} /> {/* P7 */}
        <Route path="/practice/clients" element={P(<Clients />)} /> {/* P8 */}
        <Route path="/practice/clients/:id" element={P(<ClientDetail />)} /> {/* P8b */}
        <Route path="/practice/earnings" element={P(<Earnings />)} /> {/* P9 */}
        <Route path="/practice/earnings/invoice" element={P(<Invoice />)} /> {/* P9b */}
        <Route path="/practice/earnings/invoice/:no" element={P(<Invoice />)} />
        <Route path="/practice/messages" element={P(<Messages role="practitioner" />)} />
        <Route path="/practice/messages/:threadId" element={P(<Messages role="practitioner" />)} />
        <Route path="/practice/settings" element={P(<PracticeSettings />)} />
        <Route path="/practice/settings/:section" element={P(<PracticeSettings />)} />
        <Route path="/practice/room/:sessionId" element={P(<VideoRoom />)} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <DemoPanel />
    </>
  );
}
