# Fitwell — working MVP

React (Vite) + Tailwind CSS build of the **Fit Before First Session — Hi-Fi v2 (Mauve)** Figma file, for both the client app and the psychologist practice tool. Layouts are responsive from mobile through wide desktop viewports.

The app now behaves like a real platform:
- A mock backend stores everything in the browser, and every screen reads from it.
- Accounts, bookings, payments, messages and notifications are shared between the client and psychologist sides.
- Every action has loading, error, empty and success states.

## Run it

Requires Node 18+.

```bash
npm install
npm run dev              # http://localhost:5173
npm run build            # production build in dist/
npm run build:artifact   # single-page build with in-memory routing (for hosts without URL rewrites)
npm run preview          # serve the build
```

## Try it

**Demo accounts.** The password for every demo account is `fitwell123`.

| Role | Email | What's set up |
|---|---|---|
| Client | sana.kapoor@gmail.com | 1 session with Riya done (fit check-in waiting), next one booked |
| Client | neha@fitwell.demo | Custom 6-session package request waiting for Riya |
| Psychologist | riya@calmpractice.in | Busy practice: 2 open requests, 11 clients, 6 months of history |
| Psychologist | meera@fitwell.demo · arjun@ · kavya@ · farhan@ · nandini@ (all @fitwell.demo) | Live profiles, no clients yet |

**Other ways to sign in**
- **Phone OTP:** any new 10-digit number starting 6–9 creates a client account. The "SMS" code appears as a toast.
- **Google / Apple:** these open a simulated account chooser. Apple supports "Hide my email".
- **New psychologist:** go to **For psychologists**, then **Set up your practice**. Use registration number `A-40112` with the name "Test Psychologist" to get a register match.

**Test payments**

| Method | Value | Result |
|---|---|---|
| Card | 4242 4242 4242 4242 (any future expiry, any 3-digit CVV) | Succeeds |
| Card | 4000 0000 0000 0002 | Declined |
| Card | 4000 0000 0000 9995 | Insufficient funds |
| UPI ID | `fail@upi` | Declined |
| UPI ID | `timeout@upi` | Approval times out |

The psychologist subscription checkout is also a demo: it records a simulated payment for the selected monthly (₹300), quarterly (₹720, 20% off) or yearly (₹2,160, 40% off) term. No real payment method is charged and subscriptions do not renew automatically. Client payments have a separate 1.5% processing fee, itemised on invoices.

**Demo panel.** Open it with the small **Demo** tab on the right edge, or Ctrl/⌘ + Shift + D. It is not part of the product. It can:
- make the network **slow**, **flaky** or **offline**, to see loading and error states
- fast-forward the clock (+1 h / +1 day / jump to 5 min before your next session, which opens the video room)
- switch between demo accounts
- reset all data

Data syncs across tabs. You can sign in as Sana in one browser and Riya in another (or a private window) and watch a booking flow both ways.

## How it works

**Booking lifecycle**
1. A client requests a slot. The payment is **held**, not charged.
2. The psychologist then does one of three things:
   - **Accepts:** the payment is captured, an invoice is issued, and the client gets a booking number. Fitwell takes no commission from the psychologist’s session fee. In-person bookings also reveal the address and contact.
   - **Suggests another time:** the client accepts or declines it.
   - **Declines:** the hold is released and the client never sees the reason.
3. Requests expire after 24 h, or when the slot passes; the hold is then released.

**Changing a booking**
- **Reschedule:** clients can move a session free until the psychologist's window (24 h by default); psychologists can move one anytime. Either way, the other side is notified.
- **Cancel, client:** free outside the window. Inside it, the psychologist's late-cancellation fee applies, and a package session is used.
- **Cancel, psychologist:** always a full refund to the client.

**After a session**
- The psychologist marks it complete, with private notes.
- The client then gets a 1-minute **fit check-in**. It reaches the psychologist as an anonymous notification and feeds their aggregates. The client can choose to share it by name.
- **Switching** cancels upcoming sessions with a full refund and turns unused package sessions into Fitwell credit, which is applied automatically at the next checkout. The psychologist only sees that the client has moved on, never the reasons.

**Psychologist subscription**
- Monthly: ₹300; quarterly: ₹720 (20% off); yearly: ₹2,160 (40% off), compared with paying monthly. Client payment processing is 1.5%, shown separately on invoices.
- No commission is deducted from any client session, whether the client came through Fitwell or a psychologist’s own link.
- Payment processing remains itemised at cost. Subscription checkout is simulated, and automatic renewals are not implemented.
- The psychologist information page is at `/for-psychologists`.
- Client billing summaries report money collected in the selected month; prepaid package usage is reported separately.

**Going live.** A new psychologist goes from draft to in review to live. Review takes about 20 seconds in this demo; it would be about 2 working days in reality.

**How screens depend on each other.** Changing price, packages, hours, modes, identity scales or pausing intake immediately changes matching, profiles, open slots, booking and earnings.

## Where things live

```
src/
  api/                     Mock backend
    core.js                  localStorage document, change feed, request() with simulated latency/failures
    seed.js                  Sample data (all dates relative to "now")
    derive.js                Profiles, slot generation, matching, fees, housekeeping (expiry, reminders, go-live)
    auth.js client.js practice.js inbox.js   Endpoints
  lib/hooks.js             useQuery (loading/error + live refresh), useMutation, useCopy, useTick
  lib/dates.js             Date formatting (uses the app clock)
  state/Auth.jsx           Signed-in user, sign-out, route guards
  state/AppState.jsx       Intake filters (saved to the account), compare selection, booking draft
  components/ui/           Design-system components + States (skeletons, errors, empty states, alerts),
                           Toast, Menu (kebabs), Dialogs (confirmations)
  components/layout/       Shells, TopNav, Sidebar, TabBar, notifications bell, Demo panel
  components/session/      Session ticket, map, contact, add-to-calendar, reschedule/cancel sheets
  pages/auth|client|practice|shared/
  data/placeholder.js      Static option lists only (chips, scales, examples)
  tokens/tokens.css · index.css · tailwind.config.js   Design tokens and type styles (unchanged)
```

## Not real in this MVP

- **No server or real money.** Session payments, the psychologist subscription checkout, SMS, email, Google/Apple sign-in, Google Calendar sync, credential uploads and the video call are simulated. Client and psychologist profile photos are resized and stored in browser storage.
- **Data lives in this browser only.** Clearing site data (or **Reset demo data**) starts over.
- **Some hosts block downloads and printing.** In the hosted single-page version, "Print / save as PDF", the CSV exports, the .ics calendar file and the data export may be blocked. The app says so; Google Calendar links still work.
