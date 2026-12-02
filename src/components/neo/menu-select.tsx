"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { IconCheck, IconChevronDown } from "@tabler/icons-react";

import { cn } from "@/lib/utils";

export interface MenuSelectOption {
  value: string;
  label: React.ReactNode;
  disabled?: boolean;
}

export interface MenuSelectProps {
  /** Accessible name, e.g. "Role for Rhian". Leave empty when a wrapping `<label>` names it. */
  label: string;
  options: readonly MenuSelectOption[];
  value: string;
  /** Called after the menu closes, with focus back on the trigger. */
  onChange: (value: string, trigger: HTMLButtonElement) => void;
  /** Shown when there are no options; the trigger is disabled then. */
  placeholder?: React.ReactNode;
  disabled?: boolean;
  /** Marks a pending save: the trigger reads as busy to assistive technology. */
  busy?: boolean;
  /** Draws the destructive border, e.g. after a failed save. */
  invalid?: boolean;
  "aria-describedby"?: string;
  /** Which edge of the trigger the menu lines up with. */
  align?: "start" | "end";
  /** Trigger classes; the default is a compact bordered control. */
  className?: string;
  /** Menu classes, for a part that brings its own colours. */
  menuClassName?: string;
  /** Id for the trigger, so a visible `<label htmlFor>` can name it. */
  id?: string;
  /** Leading content inside the trigger, such as an icon. */
  children?: React.ReactNode;
}

/**
 * neo/ui: a value picker that opens neo's own menu instead of the browser's, taken from the chart
 * gallery's dropdown. It follows the select-only combobox pattern: the trigger is a combobox, the
 * menu a listbox, and arrow keys, Home, End, Enter, Space, Escape and a click outside work. The
 * menu renders in a portal so cards with hidden overflow cannot clip it, and slides open with the
 * theme's menu motion (200 ms on the standard curve in Ink).
 */
function MenuSelect({
  label,
  options,
  value,
  onChange,
  placeholder,
  disabled = false,
  busy = false,
  invalid = false,
  "aria-describedby": describedBy,
  align = "start",
  className,
  menuClassName,
  id: triggerId,
  children,
}: MenuSelectProps) {
  const id = React.useId();
  const [open, setOpen] = React.useState(false);
  const selected = options.findIndex((option) => option.value === value);
  const [active, setActive] = React.useState(Math.max(0, selected));
  const [place, setPlace] = React.useState<React.CSSProperties>({});
  const [mounted, setMounted] = React.useState(false);
  const trigger = React.useRef<HTMLButtonElement>(null);
  const list = React.useRef<HTMLUListElement>(null);
  const empty = options.length === 0;
  const enabled = options
    .map((option, at) => (option.disabled ? -1 : at))
    .filter((at) => at >= 0);

  React.useEffect(() => setMounted(true), []);

  const position = React.useCallback(() => {
    const box = trigger.current?.getBoundingClientRect();
    if (!box) return;
    // Open upward when the menu would run past the bottom of the window.
    const height = Math.min(288, options.length * 28 + 10);
    const up = box.bottom + 4 + height > window.innerHeight && box.top - 4 - height > 0;
    // The menu sits on the body, so it lifts itself above any layer the trigger is in.
    let layer = 50;
    for (let node = trigger.current?.parentElement; node; node = node.parentElement) {
      const z = parseInt(getComputedStyle(node).zIndex, 10);
      if (Number.isFinite(z)) layer = Math.max(layer, z + 1);
    }
    setPlace({
      zIndex: layer,
      ...(up ? { bottom: window.innerHeight - box.top + 4 } : { top: box.bottom + 4 }),
      minWidth: box.width,
      ...(align === "end"
        ? { right: document.documentElement.clientWidth - box.right }
        : { left: box.left }),
    });
  }, [align, options.length]);

  const show = (at = selected) => {
    position();
    setActive(enabled.includes(at) ? at : (enabled[0] ?? 0));
    setOpen(true);
  };
  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) trigger.current?.focus();
  };
  const pick = (at: number) => {
    const option = options[at];
    if (!option || option.disabled) return;
    close();
    if (option.value !== value && trigger.current) onChange(option.value, trigger.current);
  };
  const step = (from: number, by: 1 | -1) => {
    const at = enabled.indexOf(from);
    return enabled[Math.min(enabled.length - 1, Math.max(0, at + by))] ?? from;
  };

  // Focus moves into the list once it is open, so the arrow keys work straight away.
  React.useEffect(() => {
    if (open) list.current?.focus();
  }, [open]);
  React.useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!trigger.current?.contains(target) && !list.current?.contains(target)) close(false);
    };
    // The menu is placed against the trigger, so it follows the trigger when the page scrolls or
    // the window resizes.
    let frame = 0;
    const onMove = (event: Event) => {
      if (list.current?.contains(event.target as Node)) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(position);
    };
    document.addEventListener("pointerdown", onPointer);
    window.addEventListener("scroll", onMove, true);
    window.addEventListener("resize", onMove);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("scroll", onMove, true);
      window.removeEventListener("resize", onMove);
    };
  }, [open, position]);
  React.useEffect(() => {
    if (disabled && open) close(false);
  }, [disabled, open]);

  const menu = (
    <ul
      ref={list}
      id={`${id}-list`}
      role="listbox"
      aria-label={label || undefined}
      aria-labelledby={label ? undefined : triggerId}
      tabIndex={-1}
      // Closed, the menu stays mounted for its fade-out but is inert: no focus, no clicks, not read.
      inert={!open}
      aria-activedescendant={open ? `${id}-option-${active}` : undefined}
      data-slot="menu-select-list"
      onKeyDown={(event) => {
        if (event.key === "ArrowDown") setActive((at) => step(at, 1));
        else if (event.key === "ArrowUp") setActive((at) => step(at, -1));
        else if (event.key === "Home") setActive(enabled[0] ?? 0);
        else if (event.key === "End") setActive(enabled[enabled.length - 1] ?? 0);
        else if (event.key === "Enter" || event.key === " ") pick(active);
        else if (event.key === "Escape") close();
        else if (event.key === "Tab") return close(false);
        else return;
        event.preventDefault();
      }}
      style={place}
      className={cn(
        "fixed grid max-h-72 origin-top gap-px overflow-y-auto rounded-md border border-border bg-popover p-1 text-xs text-popover-foreground shadow-lg outline-none",
        "transition-[opacity,transform] duration-[var(--neo-duration-base,200ms)] ease-[var(--neo-ease-standard,cubic-bezier(0.2,0,0,1))] motion-reduce:transition-none",
        open
          ? "translate-y-0 scale-100 opacity-100"
          : "pointer-events-none -translate-y-1 scale-[0.98] opacity-0",
        menuClassName,
      )}
    >
      {options.map((option, at) => {
        const on = at === selected;
        return (
          <li
            key={option.value}
            id={`${id}-option-${at}`}
            role="option"
            data-value={option.value}
            aria-selected={on}
            aria-disabled={option.disabled || undefined}
            onPointerEnter={() => !option.disabled && setActive(at)}
            onClick={() => pick(at)}
            className={cn(
              "flex cursor-pointer items-center justify-between gap-4 rounded-sm px-2 py-1.5 whitespace-nowrap",
              at === active && "bg-[color-mix(in_oklab,currentColor_10%,transparent)]",
              on && "font-medium",
              option.disabled && "cursor-not-allowed text-muted-foreground",
            )}
          >
            {option.label}
            <IconCheck
              aria-hidden="true"
              className={cn("size-3.5 shrink-0", on ? "opacity-100" : "opacity-0")}
            />
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      <button
        ref={trigger}
        id={triggerId}
        type="button"
        role="combobox"
        aria-label={label || undefined}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-busy={busy || undefined}
        aria-describedby={describedBy}
        data-slot="menu-select"
        data-value={value}
        data-error={invalid || undefined}
        disabled={disabled || empty}
        onClick={() => (open ? close(false) : show())}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            show(
              event.key === "ArrowUp" ? (enabled[enabled.length - 1] ?? 0) : selected,
            );
          }
        }}
        className={cn(
          "inline-flex h-8 max-w-full cursor-pointer items-center gap-2 rounded-md border border-input bg-card ps-3 pe-2 text-xs font-medium whitespace-nowrap text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60 aria-busy:cursor-wait data-[error]:border-destructive",
          className,
        )}
      >
        {children}
        <span className="truncate">{empty ? placeholder : options[selected]?.label}</span>
        <IconChevronDown
          aria-hidden="true"
          stroke={1.7}
          className={cn(
            "ms-auto size-3.5 shrink-0 opacity-60 transition-transform duration-200 motion-reduce:transition-none",
            open && "rotate-180",
          )}
        />
      </button>
      {mounted ? createPortal(menu, document.body) : null}
    </>
  );
}

export { MenuSelect };
