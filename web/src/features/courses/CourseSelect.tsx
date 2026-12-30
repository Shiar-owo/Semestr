import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import type { CourseDto } from '@/lib/api/schema';

interface CourseSelectProps {
  id?: string;
  ariaLabel?: string;
  courses: CourseDto[];
  value: string;
  emptyLabel: string;
  disabled?: boolean;
  onChange: (courseId: string) => void;
  className?: string;
  triggerClassName?: string;
}

export function CourseSelect({
  id,
  ariaLabel,
  courses,
  value,
  emptyLabel,
  disabled = false,
  onChange,
  className = '',
  triggerClassName = '',
}: CourseSelectProps) {
  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const options = useMemo(
    () => [
      { id: '', name: emptyLabel, color: null as string | null, code: null as string | null },
      ...courses.map((course) => ({
        id: course.id,
        name: course.name,
        color: course.color,
        code: course.code ?? null,
      })),
    ],
    [courses, emptyLabel],
  );

  const selectedCourse = useMemo(
    () => courses.find((course) => course.id === value),
    [courses, value],
  );

  const selectedIndex = useMemo(() => {
    const idx = options.findIndex((option) => option.id === value);
    return idx >= 0 ? idx : 0;
  }, [options, value]);

  useEffect(() => {
    if (disabled && open) {
      setOpen(false);
    }
  }, [disabled, open]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const handleMouseDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, [open]);

  const openMenu = () => {
    if (disabled) {
      return;
    }
    setHighlightedIndex(selectedIndex);
    setOpen(true);
  };

  const selectOption = (courseId: string) => {
    onChange(courseId);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) {
      return;
    }

    if (event.key === 'Escape') {
      if (open) {
        event.preventDefault();
        event.stopPropagation();
        event.nativeEvent.stopImmediatePropagation();
        setOpen(false);
      }
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!open) {
        openMenu();
      } else {
        setHighlightedIndex((prev) => (prev + 1) % options.length);
      }
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        openMenu();
      } else {
        setHighlightedIndex((prev) => (prev - 1 + options.length) % options.length);
      }
      return;
    }

    if (event.key === 'Home' && open) {
      event.preventDefault();
      setHighlightedIndex(0);
      return;
    }

    if (event.key === 'End' && open) {
      event.preventDefault();
      setHighlightedIndex(options.length - 1);
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!open) {
        openMenu();
      } else {
        const target = options[highlightedIndex] ?? options[0];
        selectOption(target.id);
      }
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={handleKeyDown}
        style={
          selectedCourse
            ? {
                borderColor: `color-mix(in srgb, ${selectedCourse.color} 42%, var(--color-border-subtle))`,
              }
            : undefined
        }
        className={`w-full flex items-center gap-2 rounded-xl border border-border-subtle bg-surface-card px-3 py-2.5 text-sm text-left focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer transition-colors ${triggerClassName}`}
      >
        {selectedCourse ? (
          <span
            data-testid="course-select-selected-color"
            data-course-color={selectedCourse.color}
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: selectedCourse.color }}
            aria-hidden="true"
          />
        ) : (
          <span
            className="w-2.5 h-2.5 rounded-full border border-text-muted/60 shrink-0"
            aria-hidden="true"
          />
        )}
        <span
          className={`flex-1 min-w-0 truncate ${
            selectedCourse ? 'text-text-primary font-medium' : 'text-text-secondary'
          }`}
        >
          {selectedCourse ? selectedCourse.name : emptyLabel}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-text-muted shrink-0 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul
          id={listboxId}
          role="listbox"
          className="absolute left-0 right-0 z-30 mt-1 max-h-60 overflow-y-auto rounded-xl border border-border-subtle bg-surface-card p-1 shadow-lg space-y-0.5"
        >
          {options.map((option, index) => {
            const isSelected = option.id === value;
            const isHighlighted = index === highlightedIndex;
            return (
              <li
                key={option.id || '__none__'}
                role="option"
                aria-selected={isSelected}
                data-course-color={option.color ?? undefined}
                onMouseEnter={() => setHighlightedIndex(index)}
                onClick={() => selectOption(option.id)}
                style={
                  isSelected && option.color
                    ? {
                        backgroundColor: `color-mix(in srgb, ${option.color} 12%, var(--color-surface-card))`,
                      }
                    : undefined
                }
                className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer transition-colors ${
                  isHighlighted && !isSelected
                    ? 'bg-surface-subtle'
                    : isSelected && !option.color
                      ? 'bg-surface-subtle'
                      : 'hover:bg-surface-subtle'
                }`}
              >
                {option.color ? (
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: option.color }}
                    aria-hidden="true"
                  />
                ) : (
                  <span
                    className="w-3 h-3 rounded-full border border-text-muted/60 shrink-0"
                    aria-hidden="true"
                  />
                )}
                <span className="flex-1 min-w-0 truncate">{option.name}</span>
                {option.code && (
                  <span className="text-[11px] font-mono text-text-muted shrink-0">
                    {option.code}
                  </span>
                )}
                {isSelected && (
                  <Check className="w-3.5 h-3.5 ml-auto text-brand-text shrink-0" aria-hidden="true" />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
