import { useId, useState } from 'react';
import Icon from './Icon';

/*
 * Input — Figma "Input" set: Default · Focus (2px border/focus) · Error (1.5px danger).
 * `status="matched"` adds the success affordance used by the registration-number field.
 */
export default function Input({
  label,
  value,
  onChange,
  placeholder,
  hint,
  status = 'default', // default | matched | error
  trailing,
  type = 'text',
  className = '',
  inputClassName = '',
  ...rest
}) {
  const id = useId();
  const [focus, setFocus] = useState(false);
  const border =
    status === 'error'
      ? 'border-[1.5px] border-danger'
      : focus
        ? 'border-2 border-focus'
        : 'border border-default';
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label htmlFor={id} className="t-label text-secondary">
          {label}
        </label>
      )}
      <div className={`flex h-13 items-center gap-2 rounded-md bg-surface px-4 transition-colors ${border}`}>
        <input
          id={id}
          type={type}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange?.(e.target.value)}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          aria-invalid={status === 'error' || undefined}
          aria-describedby={hint ? `${id}-hint` : undefined}
          className={`min-w-0 flex-1 bg-transparent t-body text-primary outline-none placeholder:text-tertiary ${inputClassName}`}
          {...rest}
        />
        {status === 'matched' && <Icon name="check" size={18} className="text-icon-brand" />}
        {trailing}
      </div>
      {hint && (
        <p id={`${id}-hint`} className={`t-caption ${status === 'error' ? 'text-danger' : 'text-tertiary'}`}>
          {hint}
        </p>
      )}
    </div>
  );
}

/** Multi-line field used for one-liners, notes and free-text answers. */
export function TextArea({ value, onChange, placeholder, rows = 3, emphasis = false, className = '', label }) {
  const [focus, setFocus] = useState(false);
  return (
    <textarea
      aria-label={label || placeholder}
      value={value}
      rows={rows}
      placeholder={placeholder}
      onChange={(e) => onChange?.(e.target.value)}
      onFocus={() => setFocus(true)}
      onBlur={() => setFocus(false)}
      className={`w-full resize-none overflow-y-auto overscroll-contain rounded-md bg-surface p-4 text-primary outline-none placeholder:text-tertiary ${
        emphasis ? 't-body-l' : 't-body'
      } ${focus || emphasis ? 'border-2 border-focus' : 'border border-default'} ${className}`}
    />
  );
}

/** Compact boxed value (e.g. "₹ 4,400", "15%") used in pricing rows. */
export function InlineField({ prefix, value, onChange, width = 'w-24', suffix, className = '' }) {
  return (
    <label className={`flex h-10 items-center gap-1.5 rounded-md border border-default bg-surface px-3 ${width} ${className}`}>
      {prefix && <span className="t-label text-tertiary">{prefix}</span>}
      <input
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        className="min-w-0 flex-1 bg-transparent t-body-strong text-primary outline-none"
      />
      {suffix && <span className="t-caption text-tertiary">{suffix}</span>}
    </label>
  );
}
