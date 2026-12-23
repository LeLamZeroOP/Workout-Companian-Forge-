import { useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { ChevronLeft, ChevronRight, Dumbbell, Info, SunMoon, TriangleAlert, UserRound } from 'lucide-react';
import { useIsPhone } from './useIsPhone';

type GroupId = 'workout' | 'appearance' | 'data' | 'about' | 'danger';

export interface SettingsPageProps {
  workout: ReactNode;
  appearance: ReactNode;
  /** Sync, export, import and merge. */
  account: ReactNode;
  about: ReactNode;
  /** Reset controls. Leave out when there are none; the group is then not listed. */
  danger?: ReactNode;
  /** Unresolved sync conflicts. They open Account and data and stay announced on every group. */
  conflictCount?: number;
  /** What each group is set to now, shown in place of its general description. */
  summaries?: Partial<Record<GroupId, string>>;
}

/**
 * A list of setting groups: beside the content on wide screens, one sub-view at a time on phones.
 * Every group stays mounted, so a reviewed import, merge or running request survives moving between groups.
 */
export function SettingsPage({ workout, appearance, account, about, danger, conflictCount = 0, summaries = {} }: SettingsPageProps) {
  const phone = useIsPhone();
  const [selected, setSelected] = useState<GroupId | null>(() => conflictCount > 0 ? 'data' : null);
  const rows = useRef(new Map<GroupId, HTMLButtonElement>());
  const headings = useRef(new Map<GroupId, HTMLHeadingElement>());
  const groups = [
    { id: 'workout' as const, label: 'Workout', description: 'Rest alerts and screen', Icon: Dumbbell, content: workout },
    { id: 'appearance' as const, label: 'Appearance', description: 'Light or dark theme', Icon: SunMoon, content: appearance },
    { id: 'data' as const, label: 'Account and data', description: 'Backups, import and sync', Icon: UserRound, content: account },
    { id: 'about' as const, label: 'About and updates', description: 'Check for a newer version', Icon: Info, content: about },
    ...(danger ? [{ id: 'danger' as const, label: 'Danger zone', description: 'Reset saved records', Icon: TriangleAlert, content: danger }] : []),
  ];
  const shown: GroupId = selected ?? 'workout';
  const view = !phone ? 'split' : selected ? 'detail' : 'list';

  function open(id: GroupId) {
    flushSync(() => setSelected(id));
    if (!phone) return;
    document.documentElement.scrollTop = 0;
    headings.current.get(id)?.focus({ preventScroll: true });
  }
  function back() {
    const from = shown;
    flushSync(() => setSelected(null));
    rows.current.get(from)?.focus();
  }

  return <div className="settings-layout" data-view={view}>
    {conflictCount > 0 && <div className="settings-conflicts" role="alert">
      <span>{conflictCount === 1 ? '1 change conflicts' : `${conflictCount} changes conflict`} with a newer edit. Review it under Account and data.</span>
      {(view === 'list' || shown !== 'data') && <button type="button" className="secondary-action" onClick={() => open('data')}>Open Account and data</button>}
    </div>}
    <nav className="settings-groups" aria-label="Setting groups" hidden={view === 'detail'}>
      {groups.map(({ id, label, description, Icon }) => <button type="button" key={id} className={id === 'danger' ? 'settings-group is-danger' : 'settings-group'} aria-current={view === 'split' && shown === id ? 'true' : undefined} ref={node => { if (node) rows.current.set(id, node); }} onClick={() => open(id)}>
        <Icon size={18} aria-hidden="true" />
        <span><strong>{label}</strong><small>{summaries[id] ?? description}</small></span>
        {id === 'data' && conflictCount > 0 && <em className="settings-badge">Needs review</em>}
        <ChevronRight size={18} aria-hidden="true" />
      </button>)}
    </nav>
    <div className="settings-content" hidden={view === 'list'}>
      {groups.map(({ id, label, content }) => <section className="settings-panel" key={id} aria-labelledby={`settings-${id}-title`} hidden={shown !== id}>
        {view === 'detail' && <button type="button" className="text-action settings-back" onClick={back}><ChevronLeft size={18} aria-hidden="true" />Back</button>}
        <h2 id={`settings-${id}-title`} className={view === 'split' ? 'sr-only' : 'settings-panel-title'} tabIndex={-1} ref={node => { if (node) headings.current.set(id, node); }}>{label}</h2>
        {content}
      </section>)}
    </div>
  </div>;
}
