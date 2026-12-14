import Icon from '../../components/ui/Icon';
import FilterGroup from '../../components/ui/FilterGroup';
import { RangeSlider } from '../../components/ui/Sliders';
import { Toggle, CheckRow } from '../../components/ui/Controls';
import { useApp } from '../../state/AppState';
import { options, inr } from '../../data/placeholder';

export const budgetLabel = ([lo, hi]) => `${inr(lo)} – ${inr(hi)}`;

/** Price-per-session group with the dual-knob range (and optional packages-only checkbox). */
export function PriceGroup({ showPackages = true }) {
  const { filters, updateFilter } = useApp();
  return (
    <section className="flex flex-col gap-2.5 py-4">
      <div className="flex items-center">
        <span className="flex-1 t-body-strong text-primary">Price per session</span>
        <span className="t-label text-brand">{budgetLabel(filters.budget)}</span>
      </div>
      <RangeSlider min={500} max={2500} step={100} value={filters.budget} onChange={(v) => updateFilter('budget', v)} />
      {showPackages && (
        <CheckRow checked={filters.packagesOnly} onChange={(v) => updateFilter('packagesOnly', v)}>
          <span className="text-secondary">Only psychologists who offer packages</span>
        </CheckRow>
      )}
    </section>
  );
}

/** The grouped preference filters shared by intake, the filter sheet, dialog and rail. */
export function PreferenceGroups({ groups = ['qualification', 'languages', 'gender', 'feel'], languages = options.languages }) {
  const { filters, updateFilter } = useApp();
  const defs = {
    sessionModes: { title: 'Session mode', options: options.sessionModes },
    qualification: { title: 'Qualification', options: options.qualification },
    languages: { title: 'Language', options: languages },
    gender: { title: 'Therapist gender', options: options.gender },
    feel: { title: 'How it should feel', options: options.feel },
    approach: { title: 'Approach', options: options.approach },
  };
  return groups.map((g) => (
    <FilterGroup
      key={g}
      title={defs[g].title}
      options={defs[g].options}
      value={filters[g]}
      onChange={(v) => updateFilter(g, v)}
      defaultOpen={g !== 'approach' || filters.approach.length > 0}
    />
  ));
}

export function VerifiedToggle({ label = 'Only show verified degree & licence', icon = true }) {
  const { filters, updateFilter } = useApp();
  return (
    <div className="flex items-center gap-3 border-t border-subtle py-4">
      {icon && <Icon name="shield-check" size={18} className="text-icon-brand" />}
      <span className={`flex-1 ${icon ? 't-body-strong' : 't-label'} text-primary`}>{label}</span>
      <Toggle checked={filters.verifiedOnly} onChange={(v) => updateFilter('verifiedOnly', v)} label={label} />
    </div>
  );
}

/** Active filters as removable pills (matches page). */
export function activeFilterPills(filters, updateFilter) {
  const pills = [];
  const q = filters.qualification.map((x) => x.replace(' psychologist', ''));
  if (q.length) pills.push({ label: q.join(' · '), clear: () => updateFilter('qualification', []) });
  if (filters.languages.length) pills.push({ label: filters.languages.join(', '), clear: () => updateFilter('languages', []) });
  if (filters.gender.length) pills.push({ label: filters.gender.join(', '), clear: () => updateFilter('gender', []) });
  if (filters.feel.length) pills.push({ label: filters.feel.join(', '), clear: () => updateFilter('feel', []) });
  if (filters.approach.length) pills.push({ label: filters.approach.join(', '), clear: () => updateFilter('approach', []) });
  const [lo, hi] = filters.budget;
  if (lo > 500 || hi < 2500) pills.push({ label: `₹${lo.toLocaleString('en-IN')}–${hi.toLocaleString('en-IN')}`, clear: () => updateFilter('budget', [500, 2500]) });
  return pills;
}

export const activeFilterCount = (f) =>
  [f.qualification, f.languages, f.gender, f.feel, f.approach, f.sessionModes].filter((a) => a.length).length +
  (f.budget[0] > 500 || f.budget[1] < 2500 ? 1 : 0);
