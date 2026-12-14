import { SessionView } from './SessionDetail';

/**
 * C7b / C7c — after booking. The request waits for the psychologist; this page
 * updates live when they confirm (online → ticket + tips; in-person → booking
 * number, map and contact), suggest another time or decline.
 */
export default function Booked() {
  return <SessionView variant="booked" />;
}
