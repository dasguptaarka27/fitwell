import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Icon from '../../components/ui/Icon';
import Button from '../../components/ui/Button';
import PsychCard from '../../components/ui/PsychCard';
import { FilterPill } from '../../components/ui/Chip';
import { AvatarStack } from '../../components/ui/Media';
import { Card, Glow } from '../../components/ui/Surface';
import { ClientShell, PageHeader } from '../../components/layout/Shells';
import { MobileTopBar, TopBarAction, BottomBar, TabBar } from '../../components/layout/MobileChrome';
import { PriceGroup, PreferenceGroups, VerifiedToggle, activeFilterPills, activeFilterCount, budgetLabel } from './FilterFields';
import Menu from '../../components/ui/Menu';
import { SkeletonCard, ErrorState, Spinner } from '../../components/ui/States';
import { useApp } from '../../state/AppState';
import { api } from '../../api';
import { useDebounced, useQuery } from '../../lib/hooks';

const SORTS = { fit: 'Best fit', price: 'Price: low to high', soonest: 'Soonest available', experience: 'Most experienced' };

function useMatchList(sort) {
  const { filters } = useApp();
  const f = useDebounced(filters, 300);
  const key = JSON.stringify(f);
  const q = useQuery(() => api.client.matches({ filters: f, sort }), [key, sort]);
  return { ...q, list: q.data?.list || [], count: q.data?.list.length ?? 0, settling: key !== JSON.stringify(filters) };
}

function FitSummary({ matchCount, loading }) {
  const { filters } = useApp();
  return (
    <div className="relative flex items-center gap-4 overflow-hidden rounded-xl bg-inverse p-5 lg:p-6">
      <Glow tone="c" className="-top-24 right-[-40px] h-56 w-56" />
      <div className="relative flex flex-col items-center">
        <span className="flex items-center gap-2 t-num-l text-on-brand">{loading ? <Spinner size={22} /> : matchCount}</span>
        <span className="t-caption text-on-brand-muted">fit you</span>
      </div>
      <div className="relative flex min-w-0 flex-1 flex-col gap-1">
        <p className="t-body-strong text-on-brand">
          {matchCount === 1 ? 'psychologist fits' : 'psychologists fit'} {budgetLabel(filters.budget).replace(' – ₹', '–')} per session
        </p>
        <p className="t-caption text-on-brand-muted">Ranked by your answers · price per session, credentials and video intro on every card</p>
      </div>
    </div>
  );
}

function ActivePills({ className = '' }) {
  const { filters, updateFilter } = useApp();
  const pills = activeFilterPills(filters, updateFilter);
  if (!pills.length) return null;
  return (
    <div className={`no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:flex-wrap lg:px-0 ${className}`}>
      {pills.map((p) => (
        <FilterPill key={p.label} onRemove={p.clear}>
          {p.label}
        </FilterPill>
      ))}
    </div>
  );
}

/** Desktop left rail with grouped filters (C2). */
function FilterRail() {
  const { resetFilters } = useApp();
  return (
    <aside className="hidden w-[280px] shrink-0 self-start rounded-xl border border-subtle bg-surface px-5 py-2 lg:block">
      <div className="flex items-center py-4">
        <h2 className="flex-1">
          <Link to="/matches/filters" className="t-h3 text-primary hover:text-brand" title="Open all filters">
            Filters
          </Link>
        </h2>
        <button type="button" onClick={resetFilters} className="t-label-s text-brand">
          Clear all
        </button>
      </div>
      <div className="border-t border-subtle">
        <PriceGroup showPackages={false} />
      </div>
      <div className="border-t border-subtle">
        <PreferenceGroups groups={['sessionModes', 'qualification', 'languages', 'gender', 'feel']} languages={['English', 'Hindi', 'Bengali', 'Tamil', 'Urdu']} />
      </div>
      <VerifiedToggle label="Verified licence only" icon={false} />
    </aside>
  );
}

/** C2b Filters — full page on mobile, "All filters" dialog over results on desktop. */
function FiltersPanel({ onClose, matchCount, loading }) {
  const { resetFilters } = useApp();
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  const show = loading ? 'Updating…' : matchCount ? `Show ${matchCount} psychologist${matchCount === 1 ? '' : 's'}` : 'No matches — loosen a filter';
  return (
    <div className="fixed inset-0 z-50 flex justify-center overflow-y-auto bg-canvas lg:items-center lg:bg-overlay" role="dialog" aria-modal="true" aria-label="All filters">
      <div className="w-full lg:my-10 lg:w-[860px] lg:rounded-xl lg:bg-surface lg:px-8 lg:pb-6 lg:pt-7 lg:shadow-e3">
        <MobileTopBar title="Filters" onBack={onClose} right={<TopBarAction onClick={resetFilters}>Clear all</TopBarAction>} />
        <div className="hidden items-center pb-2 lg:flex">
          <h2 className="flex-1 t-h2 text-primary">All filters</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded-full bg-subtle text-icon-primary">
            <Icon name="x" size={18} />
          </button>
        </div>
        <div className="px-5 lg:grid lg:grid-cols-2 lg:gap-10 lg:px-0">
          <div>
            <PriceGroup />
            <div className="border-t border-subtle">
              <PreferenceGroups groups={['sessionModes', 'qualification', 'languages']} />
            </div>
          </div>
          <div className="border-t border-subtle lg:border-t-0">
            <PreferenceGroups groups={['gender', 'feel', 'approach']} />
          </div>
        </div>
        <div className="hidden items-center gap-3 border-t border-subtle pt-4 lg:flex">
          <button type="button" onClick={resetFilters} className="flex-1 text-left t-label text-brand">
            Clear all
          </button>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={onClose} disabled={!matchCount}>
            {show}
          </Button>
        </div>
      </div>
      <BottomBar>
        <Button full onClick={onClose} disabled={!matchCount}>
          {show}
        </Button>
      </BottomBar>
    </div>
  );
}

/** Dark compare tray pinned to the bottom in compare-select mode (C2c). */
function CompareTray({ list }) {
  const navigate = useNavigate();
  const { compare } = useApp();
  const n = compare.length;
  const faceFor = (id) => list.find((p) => p.id === id)?.face || id;
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-safe pt-2 lg:pb-10">
      <div className="flex w-full max-w-[520px] items-center gap-3 rounded-full bg-inverse py-2.5 pl-4 pr-2.5 shadow-e3">
        <AvatarStack
          names={compare.map(faceFor)}
          size="S"
          ring="dark"
          overlap="-ml-2"
          extra={
            n < 3 && (
              <span className={`${n ? '-ml-2' : ''} flex h-8 w-8 items-center justify-center rounded-full border border-on-dark text-icon-on-brand`}>
                <Icon name="plus" size={14} />
              </span>
            )
          }
        />
        <span className="flex-1 t-label text-on-brand" aria-live="polite">
          <span className="font-semibold">{n}</span> of 3{n === 0 ? ' selected' : ''}
        </span>
        <Button variant="accent" size="M" icon="arrow-right" disabled={n < 2} onClick={() => navigate('/compare')}>
          Compare now
        </Button>
      </div>
    </div>
  );
}

export default function Matches() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const filtersOpen = pathname.endsWith('/filters');
  const selecting = pathname.startsWith('/compare/select');
  const { filters, compare, toggleCompare, resetFilters } = useApp();
  const n = activeFilterCount(filters);
  const [sort, setSort] = useState('fit');
  const q = useMatchList(sort);
  const matches = q.list;
  const loading = (q.loading && q.data === undefined) || q.settling;

  const openCard = (p) => (selecting ? toggleCompare(p.id) : navigate(`/psychologist/${p.id}`));
  const cards = matches.map((p) => (
    <PsychCard key={p.id} p={p} mode={selecting ? 'select' : 'default'} selected={compare.includes(p.id)} onClick={() => openCard(p)} />
  ));
  const empty = (
    <Card className="flex flex-col items-center gap-3 p-8 text-center lg:col-span-3">
      <Icon name="search" size={24} className="text-icon-secondary" />
      <p className="t-title text-primary">No one fits all of these yet</p>
      <p className="t-body text-secondary">Try widening your budget or clearing a filter.</p>
      <Button variant="secondary" size="M" onClick={resetFilters}>
        Clear filters
      </Button>
    </Card>
  );
  const body =
    q.error && q.data === undefined ? (
      <ErrorState error={q.error} onRetry={q.reload} className="lg:col-span-3" />
    ) : q.loading && q.data === undefined ? (
      [0, 1, 2].map((i) => <SkeletonCard key={i} lines={4} />)
    ) : matches.length ? (
      cards
    ) : (
      empty
    );
  const sortMenu = (
    <Menu
      label="Sort matches"
      align="right"
      triggerClassName="inline-flex h-10 items-center gap-2 rounded-full border border-default bg-surface px-4 t-body-strong text-primary hover:bg-brand-muted"
      trigger={
        <>
          Sort: {SORTS[sort]}
          <Icon name="chevron-down" size={18} />
        </>
      }
      items={Object.entries(SORTS).map(([k, label]) => ({ label, icon: sort === k ? 'check' : undefined, onClick: () => setSort(k) }))}
    />
  );

  return (
    <ClientShell active="Discover">
      {selecting ? (
        <MobileTopBar title="Select to compare" right={<TopBarAction to="/matches">Cancel</TopBarAction>} />
      ) : (
        <MobileTopBar title="Your matches" back={false} />
      )}

      {/* Mobile */}
      <main className="flex flex-col gap-5 px-5 pb-8 pt-3 lg:hidden">
        {selecting ? (
          <div className="flex items-center gap-3 rounded-lg bg-accent-subtle p-4">
            <Icon name="users" size={20} className="text-icon-accent" />
            <p className="t-label text-primary">Pick 2 or 3 psychologists to see them side by side on the same scales.</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <Button variant="secondary" size="M" iconLeft="filter" to="/matches/filters">
                Filters · {n}
              </Button>
              <Button variant="secondary" size="M" iconLeft="users" to="/compare/select">
                Compare
              </Button>
            </div>
            <div className="flex justify-end">{sortMenu}</div>
            <ActivePills />
            <FitSummary matchCount={q.count} loading={loading} />
          </>
        )}
        {body}
      </main>
      {selecting ? <CompareTray list={matches} /> : <TabBar />}

      {/* Desktop */}
      <main className="mx-auto hidden max-w-app gap-8 px-12 pb-12 pt-6 lg:flex">
        {!selecting && <FilterRail />}
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          {selecting ? (
            <>
              <PageHeader
                overline="Compare mode"
                title="Select psychologists to compare"
                subtitle="Tap cards to add them. You can compare up to 3 at once."
                actions={
                  <>
                    <Button variant="secondary" size="M" to="/matches">
                      Cancel
                    </Button>
                    <Button size="M" icon="arrow-right" to="/compare" disabled={compare.length < 2}>
                      Compare
                    </Button>
                  </>
                }
              />
              <div className="flex items-center gap-3 rounded-lg bg-accent-subtle p-4">
                <Icon name="users" size={20} className="text-icon-accent" />
                <p className="t-label text-primary">Pick 2 or 3 psychologists to see them side by side on the same scales.</p>
              </div>
            </>
          ) : (
            <>
              <PageHeader
                title="Your matches"
                subtitle="Sorted by fit. Price per session, credentials and a video intro on every card."
                actions={
                  <>
                    {sortMenu}
                    <Button variant="secondary" size="M" iconLeft="users" to="/compare/select">
                      Compare
                    </Button>
                  </>
                }
              />
              <ActivePills />
              <FitSummary matchCount={q.count} loading={loading} />
            </>
          )}
          <div className="grid grid-cols-3 gap-6 pb-20">{body}</div>
        </div>
      </main>

      {filtersOpen && <FiltersPanel onClose={() => navigate('/matches')} matchCount={q.count} loading={loading} />}
    </ClientShell>
  );
}
