import clsx from 'clsx';
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactElement, type ReactNode } from 'react';
import { Icon, type IconName } from './Icon';
import { Popover, type PopoverTriggerProps } from './Popover';
import type { Placement } from './hooks/useAnchorPosition';
import './Menu.css';

export interface MenuActionItem {
  kind?: 'item';
  id: string;
  label: string;
  icon?: IconName;
  /** Display-only hint, e.g. "⌘D". */
  shortcut?: string;
  description?: string;
  destructive?: boolean;
  disabled?: boolean;
  onSelect: () => void;
}
export interface MenuCheckboxItem {
  kind: 'checkbox';
  id: string;
  label: string;
  icon?: IconName;
  shortcut?: string;
  checked: boolean;
  disabled?: boolean;
  onCheckedChange: (checked: boolean) => void;
}
export interface MenuSeparator {
  kind: 'separator';
  id?: string;
}
export interface MenuLabel {
  kind: 'label';
  id?: string;
  label: string;
}
export type MenuEntry = MenuActionItem | MenuCheckboxItem | MenuSeparator | MenuLabel;

/**
 * Tidy a menu built from parts: no separator at the start or end or twice in a row, and no group label
 * left with nothing under it (a group whose actions don't apply to this heat, say).
 */
export function tidyMenu(items: MenuEntry[]): MenuEntry[] {
  const isAction = (e: MenuEntry | undefined) => !!e && e.kind !== 'separator' && e.kind !== 'label';
  const out: MenuEntry[] = [];
  items.forEach((e, i) => {
    if (e.kind === 'label') {
      // A label only when an action follows before the next separator / label.
      let j = i + 1;
      while (j < items.length && items[j]?.kind === 'separator') j += 1;
      if (!isAction(items[j])) return;
      out.push(e);
      return;
    }
    if (e.kind === 'separator') {
      const prev = out[out.length - 1];
      if (!prev || prev.kind === 'separator' || prev.kind === 'label') return;
    }
    out.push(e);
  });
  while (out.length && (out[out.length - 1]?.kind === 'separator' || out[out.length - 1]?.kind === 'label')) out.pop();
  return out;
}

export interface MenuProps {
  trigger: ReactElement | ((props: PopoverTriggerProps, open: boolean) => ReactNode);
  items: MenuEntry[];
  /** Accessible name of the menu, e.g. "Heat actions". */
  label: string;
  placement?: Placement;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
}

/**
 * Action menu (role="menu"). Arrow keys / Home / End move, typing jumps to a matching item,
 * Enter or Space selects, Esc closes and returns focus to the trigger.
 */
export function Menu({ trigger, items, label, placement = 'bottom-start', open: openProp, onOpenChange, className }: MenuProps) {
  const [innerOpen, setInnerOpen] = useState(false);
  const open = openProp ?? innerOpen;
  const setOpen = (o: boolean) => {
    if (openProp === undefined) setInnerOpen(o);
    onOpenChange?.(o);
  };
  const panelRef = useRef<HTMLDivElement>(null);
  const focusLast = useRef(false);
  const typeahead = useRef({ text: '', at: 0 });

  const itemEls = () => [...(panelRef.current?.querySelectorAll<HTMLElement>('[data-menu-item]:not([aria-disabled="true"])') ?? [])];
  const focusAt = (i: number) => {
    const els = itemEls();
    if (els.length === 0) return;
    els[(i + els.length) % els.length]?.focus();
  };
  const currentIndex = () => itemEls().indexOf(document.activeElement as HTMLElement);

  const onTriggerKeyDown = (e: ReactKeyboardEvent<HTMLElement>, isOpen: boolean, set: (o: boolean) => void) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      focusLast.current = e.key === 'ArrowUp';
      if (!isOpen) set(true);
      else focusAt(focusLast.current ? -1 : 0);
    }
  };

  useEffect(() => {
    if (!open) return undefined;
    const raf = requestAnimationFrame(() => {
      if (!panelRef.current?.contains(document.activeElement)) focusAt(focusLast.current ? -1 : 0);
      focusLast.current = false;
    });
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const i = currentIndex();
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        focusAt(i + 1);
        return;
      case 'ArrowUp':
        e.preventDefault();
        focusAt(i < 0 ? -1 : i - 1);
        return;
      case 'Home':
        e.preventDefault();
        focusAt(0);
        return;
      case 'End':
        e.preventDefault();
        focusAt(-1);
        return;
      case 'Tab':
        setOpen(false);
        return;
      default:
        break;
    }
    if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const now = Date.now();
      const t = typeahead.current;
      t.text = now - t.at > 600 ? e.key.toLowerCase() : t.text + e.key.toLowerCase();
      t.at = now;
      const els = itemEls();
      const start = Math.max(0, i);
      const ordered = [...els.slice(start + (t.text.length === 1 ? 1 : 0)), ...els.slice(0, start + (t.text.length === 1 ? 1 : 0))];
      const match = ordered.find((el) => (el.dataset.label ?? '').toLowerCase().startsWith(t.text));
      match?.focus();
    }
  };

  return (
    <Popover
      trigger={trigger}
      open={open}
      onOpenChange={setOpen}
      placement={placement}
      role="menu"
      aria-label={label}
      haspopup="menu"
      autoFocus={false}
      panelRef={panelRef}
      onTriggerKeyDown={onTriggerKeyDown}
      className={clsx('ui-menu', className)}
    >
      {({ close }) => (
        <div className="ui-menu__list" onKeyDown={onKeyDown}>
          {tidyMenu(items).map((item, idx) => {
            if (item.kind === 'separator') return <div key={item.id ?? `sep-${idx}`} role="separator" className="ui-menu__separator" />;
            if (item.kind === 'label')
              return (
                <div key={item.id ?? `label-${idx}`} role="presentation" className="ui-menu__label">
                  {item.label}
                </div>
              );
            const checkbox = item.kind === 'checkbox';
            const select = () => {
              if (item.disabled) return;
              if (checkbox) item.onCheckedChange(!item.checked);
              else item.onSelect();
              close();
            };
            return (
              <div
                key={item.id}
                role={checkbox ? 'menuitemcheckbox' : 'menuitem'}
                aria-checked={checkbox ? item.checked : undefined}
                aria-disabled={item.disabled || undefined}
                tabIndex={-1}
                data-menu-item=""
                data-label={item.label}
                className={clsx('ui-menu__item', !checkbox && item.destructive && 'ui-menu__item--destructive', !checkbox && item.description && 'ui-menu__item--described')}
                onClick={select}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    select();
                  }
                }}
                onMouseMove={(e) => {
                  if (!item.disabled && document.activeElement !== e.currentTarget) e.currentTarget.focus({ preventScroll: true });
                }}
              >
                <span className="ui-menu__check" aria-hidden="true">
                  {checkbox && item.checked ? <Icon name="check" /> : null}
                </span>
                {item.icon ? <Icon name={item.icon} className="ui-menu__icon" /> : null}
                <span className="ui-menu__text">
                  <span className="ui-menu__itemlabel">{item.label}</span>
                  {!checkbox && item.description ? <span className="ui-menu__description" title={item.description}>{item.description}</span> : null}
                </span>
                {item.shortcut ? <kbd className="ui-menu__shortcut">{item.shortcut}</kbd> : null}
              </div>
            );
          })}
        </div>
      )}
    </Popover>
  );
}
