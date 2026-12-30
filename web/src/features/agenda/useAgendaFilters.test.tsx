import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { buildAgendaQueryParams, useAgendaFilters } from './useAgendaFilters';

function createWrapper(initialEntry = '/agenda') {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <MemoryRouter initialEntries={[initialEntry]}>{children}</MemoryRouter>;
  };
}

describe('useAgendaFilters', () => {
  it('defaults to unfiltered query params when omitted (§8)', () => {
    const { result } = renderHook(() => useAgendaFilters(), {
      wrapper: createWrapper('/agenda'),
    });

    expect(result.current.filters).toEqual({});
    expect(result.current.activeFilterCount).toBe(0);
    expect(result.current.toQueryParams()).toEqual({});
  });

  it('updates and resets filters and maps API query params cleanly', () => {
    const { result } = renderHook(() => useAgendaFilters(), {
      wrapper: createWrapper('/agenda'),
    });

    act(() => {
      result.current.setFilter('status', 'PENDIENTE');
    });
    act(() => {
      result.current.setFilter('q', 'cálculo');
    });
    act(() => {
      result.current.setFilter('periodId', 'current');
    });

    expect(result.current.activeFilterCount).toBe(3);
    expect(result.current.toQueryParams()).toEqual({
      status: 'PENDIENTE',
      q: 'cálculo',
      period_id: 'current',
    });

    act(() => {
      result.current.resetFilters();
    });

    expect(result.current.activeFilterCount).toBe(0);
    expect(result.current.toQueryParams()).toEqual({});
  });

  it('updates multiple params atomically via setFilters without overwriting', () => {
    const { result } = renderHook(() => useAgendaFilters(), {
      wrapper: createWrapper('/agenda?page=2'),
    });

    expect(result.current.filters).toEqual({ page: 2 });

    act(() => {
      result.current.setFilters({ priority: 'ALTA', page: undefined });
    });

    expect(result.current.filters).toEqual({ priority: 'ALTA' });
    expect(result.current.toQueryParams()).toEqual({ priority: 'ALTA' });
  });

  it('omits empty strings in buildAgendaQueryParams', () => {
    expect(
      buildAgendaQueryParams({
        q: '',
        courseId: 'c-1',
        overdue: true,
      }),
    ).toEqual({
      course_id: 'c-1',
      overdue: true,
    });
  });
});
