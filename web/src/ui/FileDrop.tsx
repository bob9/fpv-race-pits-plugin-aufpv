import clsx from 'clsx';
import { useRef, useState, type DragEvent, type KeyboardEvent, type ReactNode } from 'react';
import { t } from '@/i18n';
import { Icon, type IconName } from './Icon';
import { useStableId } from './hooks/useId';
import './FileDrop.css';

/** Read a file as a data: URL (for previews and for storing small logos when no upload endpoint exists). */
export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error(t('Could not read file')));
    reader.readAsDataURL(file);
  });
}

function formatBytes(n: number): string {
  if (n >= 1024 * 1024) return `${Math.round((n / (1024 * 1024)) * 10) / 10} MB`;
  return `${Math.round(n / 1024)} KB`;
}

function matchesAccept(file: File, accept: string): boolean {
  const rules = accept.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (rules.length === 0) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return rules.some((r) => (r.startsWith('.') ? name.endsWith(r) : r.endsWith('/*') ? type.startsWith(r.slice(0, -1)) : type === r));
}

export interface FileDropProps {
  label: string;
  /** e.g. "image/*" or "image/png,image/svg+xml,.ico" */
  accept?: string;
  multiple?: boolean;
  /** Reject files over this size with a friendly message. */
  maxBytes?: number;
  onFiles: (files: File[]) => void;
  /** Current image URL to preview (data URL or http). */
  value?: string;
  /** Called by the "Remove" button when a value is shown. */
  onClear?: () => void;
  hint?: ReactNode;
  icon?: IconName;
  disabled?: boolean;
  /** Preview background: checkerboard shows transparency; `dark`/`light` show a logo on that mode. */
  previewBackground?: 'checker' | 'light' | 'dark';
  className?: string;
  /** What to call the file in the prompt (default "an image"). */
  noun?: string;
}

/** Drop zone for images: drag & drop, click or keyboard to browse, with preview and validation. */
export function FileDrop({
  label,
  accept = 'image/*',
  multiple,
  maxBytes,
  onFiles,
  value,
  onClear,
  hint,
  icon = 'image',
  disabled,
  previewBackground = 'checker',
  className,
  noun,
}: FileDropProps) {
  const id = useStableId(undefined, 'filedrop');
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handle = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const files = Array.from(list).slice(0, multiple ? undefined : 1);
    const wrong = files.find((f) => !matchesAccept(f, accept));
    if (wrong) {
      setError(t('“{name}” isn’t a supported file type.', { name: wrong.name }));
      return;
    }
    const big = maxBytes ? files.find((f) => f.size > maxBytes) : undefined;
    if (big && maxBytes) {
      setError(t('“{name}” is {size}. The limit is {limit}.', { name: big.name, size: formatBytes(big.size), limit: formatBytes(maxBytes) }));
      return;
    }
    setError(null);
    onFiles(files);
  };
  const browse = () => {
    if (!disabled) input.current?.click();
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    if (!disabled) handle(e.dataTransfer.files);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      browse();
    }
  };

  return (
    <div className={clsx('ui-filedrop', className)}>
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled || undefined}
        aria-labelledby={`${id}-label ${id}-cta`}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        className={clsx('ui-filedrop__zone', over && 'is-over', value && 'has-value', disabled && 'is-disabled')}
        onClick={browse}
        onKeyDown={onKey}
        onDragEnter={(e) => {
          e.preventDefault();
          if (!disabled) setOver(true);
        }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        data-testid="filedrop-zone"
      >
        {value ? (
          <span className={clsx('ui-filedrop__preview', `ui-filedrop__preview--${previewBackground}`)}>
            <img src={value} alt="" />
          </span>
        ) : (
          <span className="ui-filedrop__icon">
            <Icon name={icon} size={28} />
          </span>
        )}
        <span className="ui-filedrop__text" aria-hidden="true">
          <span id={`${id}-label`} className="ui-filedrop__label">
            {label}
          </span>
          <span id={`${id}-cta`} className="ui-filedrop__cta">{value ? t('Drop to replace, or click to choose') : t('Drop {noun} here, or click to choose', { noun: noun ?? t('an image') })}</span>
        </span>
      </div>
      <input
        ref={input}
        id={id}
        type="file"
        accept={accept}
        multiple={multiple}
        hidden
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          handle(e.target.files);
          e.target.value = '';
        }}
      />
      <div className="ui-filedrop__footer">
        {error ? (
          <p id={`${id}-error`} className="ui-filedrop__error" role="alert">
            {error}
          </p>
        ) : hint ? (
          <p id={`${id}-hint`} className="ui-filedrop__hint">
            {hint}
          </p>
        ) : (
          <span />
        )}
        {value && onClear ? (
          <button type="button" className="ui-filedrop__clear" onClick={onClear} disabled={disabled}>
            {t('Remove')}
          </button>
        ) : null}
      </div>
    </div>
  );
}
