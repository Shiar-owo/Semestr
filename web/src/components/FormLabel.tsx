import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

interface FormLabelProps {
  htmlFor: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}

export function FormLabel({
  htmlFor,
  required = false,
  className = 'block text-sm font-medium mb-1',
  children,
}: FormLabelProps) {
  return (
    <label
      htmlFor={htmlFor}
      data-required={required ? 'true' : undefined}
      className={
        required
          ? `${className} after:content-['*'] after:text-status-overdue after:ml-0.5 after:font-semibold`
          : className
      }
    >
      {children}
    </label>
  );
}

export function RequiredFieldsNote({ className = 'text-xs text-text-muted' }: { className?: string }) {
  const { t } = useTranslation();

  return (
    <p className={className}>
      <span aria-hidden="true" className="text-status-overdue font-semibold mr-0.5">
        *
      </span>
      {t('form.requiredFieldsHint')}
    </p>
  );
}
