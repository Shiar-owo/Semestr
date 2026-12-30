import type { CSSProperties, ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

interface CollapsibleCourseGroupProps {
  courseName: string;
  courseColor: string;
  count: number;
  archived?: boolean;
  archivedLabel?: string;
  headingLevel: 'h2' | 'h3';
  expanded: boolean;
  onToggle: () => void;
  asSection?: boolean;
  children: ReactNode;
}

export function CollapsibleCourseGroup({
  courseName,
  courseColor,
  count,
  archived = false,
  archivedLabel,
  headingLevel,
  expanded,
  onToggle,
  asSection = false,
  children,
}: CollapsibleCourseGroupProps) {
  const buttonClassName =
    headingLevel === 'h2'
      ? 'w-full flex items-center justify-between gap-2 rounded-xl border border-border-subtle/80 bg-surface-card/90 hover:bg-surface-subtle/80 px-3 py-2 text-sm font-bold text-text-primary transition-colors cursor-pointer text-left'
      : 'w-full flex items-center justify-between gap-2 rounded-xl border border-border-subtle/80 bg-surface-card/90 hover:bg-surface-subtle/80 px-3 py-1.5 text-xs font-bold text-text-secondary transition-colors cursor-pointer text-left';

  const button = (
    <button
      type="button"
      aria-expanded={expanded}
      onClick={onToggle}
      className={buttonClassName}
    >
      <span className="flex flex-wrap items-center gap-2 min-w-0">
        <span
          className="w-2.5 h-2.5 rounded-full shrink-0"
          style={{ backgroundColor: courseColor }}
          aria-hidden="true"
        />
        <span className="truncate">{courseName}</span>
        {archived && archivedLabel && (
          <span className="rounded-full bg-surface-subtle border border-border-subtle px-2 py-0.5 text-[11px] font-medium text-text-muted">
            {archivedLabel}
          </span>
        )}
        <span className="rounded-full bg-surface-subtle border border-border-subtle px-2 py-0.5 text-[11px] text-text-secondary tabular-nums">
          {count}
        </span>
      </span>
      <ChevronDown
        aria-hidden="true"
        className={`w-4 h-4 text-text-muted shrink-0 transition-transform duration-150 ${
          expanded ? '' : '-rotate-90'
        }`}
      />
    </button>
  );

  const heading = headingLevel === 'h2' ? <h2>{button}</h2> : <h3>{button}</h3>;

  const content = expanded ? (
    <div
      className="course-tree-body"
      data-tree-branch="true"
      style={{ '--tree-color': courseColor } as CSSProperties}
    >
      {children}
    </div>
  ) : null;

  if (asSection) {
    return (
      <section aria-label={courseName}>
        {heading}
        {content}
      </section>
    );
  }

  return (
    <div>
      {heading}
      {content}
    </div>
  );
}
