import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { CourseDto } from '@/lib/api/schema';
import { CourseSelect } from './CourseSelect';

const COURSES: CourseDto[] = [
  { id: 'c-1', name: 'Cálculo II', code: 'MAT-201', color: '#2563EB', archived: false },
  { id: 'c-2', name: 'Física I', color: '#059669', archived: false },
];

describe('CourseSelect', () => {
  it('renders assigned course colors in options and selected trigger', async () => {
    const onChange = vi.fn();

    function Harness() {
      const [value, setValue] = useState('');
      return (
        <CourseSelect
          id="course-select"
          ariaLabel="Curso"
          courses={COURSES}
          value={value}
          emptyLabel="Sin curso asignado"
          onChange={(next) => {
            onChange(next);
            setValue(next);
          }}
        />
      );
    }

    const user = userEvent.setup();
    render(<Harness />);

    const trigger = screen.getByRole('combobox', { name: 'Curso' });
    expect(trigger).toHaveTextContent('Sin curso asignado');
    expect(screen.queryByTestId('course-select-selected-color')).not.toBeInTheDocument();

    await user.click(trigger);

    const calcOption = screen.getByRole('option', { name: /Cálculo II/i });
    const physicsOption = screen.getByRole('option', { name: /Física I/i });
    expect(calcOption).toHaveAttribute('data-course-color', '#2563EB');
    expect(physicsOption).toHaveAttribute('data-course-color', '#059669');
    expect(calcOption.querySelector('span[style*="background-color"]')).toHaveStyle({
      backgroundColor: '#2563EB',
    });

    await user.click(calcOption);

    expect(onChange).toHaveBeenCalledWith('c-1');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(trigger).toHaveTextContent('Cálculo II');
    expect(screen.getByTestId('course-select-selected-color')).toHaveAttribute(
      'data-course-color',
      '#2563EB',
    );
  });

  it('supports keyboard navigation (ArrowDown + Enter) and stops Escape propagation when open', async () => {
    const onChange = vi.fn();
    const windowEscHandler = vi.fn();
    const listener = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        windowEscHandler();
      }
    };
    window.addEventListener('keydown', listener);

    const user = userEvent.setup();
    render(
      <CourseSelect
        id="course-select-kbd"
        ariaLabel="Curso"
        courses={COURSES}
        value=""
        emptyLabel="Sin curso asignado"
        onChange={onChange}
      />,
    );

    const trigger = screen.getByRole('combobox', { name: 'Curso' });
    trigger.focus();

    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');
    expect(onChange).toHaveBeenCalledWith('c-1');

    await user.click(trigger);
    expect(screen.getByRole('listbox')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(windowEscHandler).not.toHaveBeenCalled();

    window.removeEventListener('keydown', listener);
  });
});
