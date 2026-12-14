import { PageSkeleton, ErrorState } from '../../components/ui/States';
import { SidebarOnboarding } from '../../components/layout/Sidebar';
import { PracticeShell } from '../../components/layout/Shells';
import { api } from '../../api';
import { useQuery } from '../../lib/hooks';
import { useLocation } from 'react-router-dom';

/**
 * Loads the practitioner's practice once (not live, so typing isn't
 * interrupted by background refreshes) and renders the step's form with it.
 */
export function withPractice(Form, step) {
  return function PracticeStep() {
    const q = useQuery(() => api.practice.me(), [], { live: false });
    const path = useLocation().pathname;
    const accountPage = path === '/practice/profile/edit' || path === '/practice/about-you';
    if (!q.data) {
      if (accountPage) {
        return (
          <PracticeShell title={path === '/practice/profile/edit' ? 'Edit profile' : 'About you'} tabBar={false}>
            {q.error ? <ErrorState error={q.error} onRetry={q.reload} /> : <PageSkeleton cards={4} />}
          </PracticeShell>
        );
      }
      return (
        <div className="flex min-h-screen bg-canvas">
          <SidebarOnboarding current={step} />
          <main className="min-w-0 flex-1 px-5 py-8 lg:px-10">{q.error ? <ErrorState error={q.error} onRetry={q.reload} /> : <PageSkeleton cards={4} />}</main>
        </div>
      );
    }
    return <Form p={q.data} reload={q.reload} />;
  };
}

/** Compare two values for "unsaved changes". */
export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
