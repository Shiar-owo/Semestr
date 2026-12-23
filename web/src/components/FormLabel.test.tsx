import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FormLabel, RequiredFieldsNote } from './FormLabel';

describe('FormLabel (SMTR-170)', () => {
  it('renders a CSS asterisk marker when required without polluting accessible name', () => {
    render(
      <div>
        <FormLabel htmlFor="field-name" required>
          Nombre
        </FormLabel>
        <input id="field-name" type="text" required />
      </div>,
    );

    const input = screen.getByLabelText('Nombre');
    expect(input).toBeRequired();

    const label = screen.getByText('Nombre').closest('label');
    expect(label).toHaveAttribute('data-required', 'true');
    expect(label?.className).toContain("after:content-['*']");
  });

  it('does not render an asterisk for optional fields', () => {
    render(
      <div>
        <FormLabel htmlFor="field-optional">Código</FormLabel>
        <input id="field-optional" type="text" />
      </div>,
    );

    const label = screen.getByText('Código').closest('label');
    expect(label).not.toHaveAttribute('data-required');
  });

  it('renders the required fields legend in Spanish', () => {
    render(<RequiredFieldsNote />);
    expect(screen.getByText('Los campos marcados con * son obligatorios.')).toBeInTheDocument();
  });
});
