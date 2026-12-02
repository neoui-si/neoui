"use client";

import * as React from "react";
import { IconLoader2 } from "@tabler/icons-react";

import { cn } from "@/lib/utils";

import { deepFill, lightInkOn, useLookColors, useSlotColors, type ChartCardLook } from "./chart-card";

/**
 * neo/ui: the plain button, in five variants and three sizes, with leading and trailing icons, an
 * icon-only form and a loading state that keeps its width. With `asChild` it styles its one child,
 * such as a router link, instead of drawing a `<button>`.
 */
export type ButtonVariant = "solid" | "soft" | "outline" | "ghost" | "link";
export type ButtonTone = "accent" | "neutral" | "danger";

export interface ButtonProps extends Omit<React.ComponentProps<"button">, "children"> {
  children?: React.ReactNode;
  /** solid fills with the colour, soft tints it, outline draws a line, ghost shows only on hover, link underlines. */
  variant?: ButtonVariant;
  /** accent takes the card's colour, neutral the text colour, danger red. Defaults to accent. */
  tone?: ButtonTone;
  /** 32, 40 or 48px tall. Defaults to md. */
  size?: "sm" | "md" | "lg";
  /** An icon with no label makes a square icon button: pass aria-label. */
  icon?: React.ReactNode;
  leadingIcon?: React.ReactNode;
  trailingIcon?: React.ReactNode;
  /** Fully rounded ends. */
  pill?: boolean;
  /** Fills the width of its container. */
  block?: boolean;
  /**
   * Shows a spinner and ignores presses, without changing width. The spinner takes the leading
   * icon's place when there is one, and covers the label otherwise. The button stays focusable.
   */
  loading?: boolean;
  /** Read out while loading. Defaults to "Loading". */
  loadingLabel?: string;
  /** Styles the one child element, such as an `<a>` or a router link, instead of drawing a button. */
  asChild?: boolean;
  /** The card look to follow. Defaults to vivid. */
  look?: ChartCardLook;
  /** Any CSS colour. Defaults to the first chart colour. */
  accent?: string;
}

const SIZES = {
  sm: { box: "h-8 px-3 text-xs gap-1.5 rounded-xl", square: "size-8 rounded-xl", svg: "[&_svg]:size-3.5", icon: 14 },
  md: { box: "h-10 px-4 text-sm gap-2 rounded-2xl", square: "size-10 rounded-2xl", svg: "[&_svg]:size-4", icon: 16 },
  lg: { box: "h-12 px-5 text-[15px] gap-2 rounded-2xl", square: "size-12 rounded-2xl", svg: "[&_svg]:size-[18px]", icon: 18 },
} as const;

const RED = "#b91c1c";

function useTones(look: ChartCardLook, accent: string, tone: ButtonTone, variant: ButtonVariant, off: boolean) {
  const colors = useLookColors(look, accent);
  const inColour = useSlotColors(look) || look !== "plain";
  // Solid's card is transparent, so a filled piece needs its own ground to mix against.
  const ground = look === "solid" ? `color-mix(in oklab, ${colors.accent} 50%, #0b1220)` : "var(--color-card)";
  const main =
    tone === "danger"
      ? look === "solid"
        ? "#fecaca"
        : `color-mix(in oklab, ${RED} 80%, var(--color-foreground))`
      : tone === "neutral"
        ? look === "solid"
          ? "#ffffff"
          : "var(--color-foreground)"
        : inColour
          ? colors.main
          : "var(--color-foreground)";
  // The solid variant's fill is the colour darkened with deepFill, its label a light tint of that fill. On the Solid
  // look the fills are light (white, pale red), so they stay as they are: white takes the ground as ink, pale red a dark ink.
  const fill = look === "solid" ? main : deepFill(main);
  const ink = look === "solid" && tone !== "danger" ? ground : lightInkOn(fill);
  // Text on the card or a tint: a step toward the text colour so it clears 4.5:1.
  const text =
    tone === "neutral" || (!inColour && tone === "accent")
      ? look === "solid"
        ? "#ffffff"
        : "var(--color-foreground)"
      : look === "solid"
        ? main
        : tone === "accent" && look === "vivid"
          ? colors.ink
          : tone === "accent" && look === "night"
            ? main
            : `color-mix(in oklab, ${tone === "danger" ? RED : main} 70%, var(--color-foreground))`;
  const tint = (p: number) => `color-mix(in oklab, ${main} ${p}%, ${look === "solid" ? "transparent" : ground})`;

  let bg = "transparent";
  let hover = tint(12);
  let fg = text;
  let border = "transparent";
  if (variant === "solid") {
    bg = fill;
    hover = `color-mix(in oklab, ${fill} 86%, black)`;
    fg = ink;
  } else if (variant === "soft") {
    bg = tint(14);
    hover = tint(22);
  } else if (variant === "outline") {
    border = tone === "neutral" ? "color-mix(in oklab, currentColor 30%, transparent)" : tint(55);
    hover = tint(10);
  } else if (variant === "link") {
    hover = "transparent";
  }
  if (off) {
    const faint = `color-mix(in oklab, var(--color-foreground) 46%, ${ground})`;
    fg = look === "solid" ? "rgb(255 255 255 / 0.55)" : faint;
    if (variant === "solid" || variant === "soft") bg = hover = look === "solid" ? "rgb(255 255 255 / 0.12)" : `color-mix(in oklab, var(--color-foreground) 8%, ${ground})`;
    else hover = bg;
    if (variant === "outline") border = look === "solid" ? "rgb(255 255 255 / 0.3)" : `color-mix(in oklab, var(--color-foreground) 18%, ${ground})`;
  }
  return {
    "--b-bg": bg,
    "--b-hover": hover,
    "--b-fg": fg,
    "--b-border": border,
    "--b-ring": look === "solid" ? "#ffffff" : main,
  } as React.CSSProperties;
}

type AnyProps = Record<string, unknown>;

function mergeRefs<T>(...refs: (React.Ref<T> | undefined)[]) {
  return (node: T | null) => {
    for (const ref of refs) {
      if (typeof ref === "function") ref(node);
      else if (ref) (ref as React.RefObject<T | null>).current = node;
    }
  };
}

/** Puts the button's props on its child: classes and styles join, handlers run child first. */
function slot(child: React.ReactElement<AnyProps>, own: AnyProps, content: React.ReactNode, inert: boolean) {
  const theirs = child.props;
  const merged: AnyProps = { ...own, ...theirs };
  for (const key of Object.keys(own)) {
    const a = own[key];
    const b = theirs[key];
    if (/^on[A-Z]/.test(key) && typeof a === "function" && typeof b === "function") {
      merged[key] = (event: React.SyntheticEvent) => {
        (b as (e: React.SyntheticEvent) => void)(event);
        if (!event.defaultPrevented) (a as (e: React.SyntheticEvent) => void)(event);
      };
    }
  }
  if (inert) {
    // A disabled or loading link must not follow its href or run the child's handler.
    merged.onClick = (event: React.MouseEvent) => event.preventDefault();
  }
  merged.className = cn(own.className as string, theirs.className as string);
  merged.style = { ...(own.style as React.CSSProperties), ...(theirs.style as React.CSSProperties) };
  merged.ref = mergeRefs(own.ref as React.Ref<unknown>, theirs.ref as React.Ref<unknown>);
  return React.cloneElement(child, merged, content);
}

function Button({
  children,
  variant = "solid",
  tone = "accent",
  size = "md",
  icon,
  leadingIcon,
  trailingIcon,
  pill = false,
  block = false,
  loading = false,
  loadingLabel = "Loading",
  asChild = false,
  look = "vivid",
  accent = "var(--color-chart-1)",
  disabled = false,
  type = "button",
  className,
  style,
  onClick,
  ...props
}: ButtonProps) {
  const tones = useTones(look, accent, tone, variant, disabled);
  const s = SIZES[size];
  const child = asChild && React.isValidElement<AnyProps>(children) ? children : null;
  const label = child ? (child.props.children as React.ReactNode) : children;
  const iconOnly = icon != null && (label == null || label === false);
  const link = variant === "link";
  const inert = disabled || loading;
  const spinnerInLead = loading && leadingIcon != null && !iconOnly;
  const state = disabled ? "disabled" : loading ? "loading" : "idle";

  const fade = "transition-[opacity,scale] duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none";
  const content = (
    <>
      {iconOnly ? (
        <span aria-hidden="true" className={cn("grid place-items-center", fade, loading ? "scale-75 opacity-0" : "scale-100 opacity-100")}>
          {icon}
        </span>
      ) : (
        <>
          {leadingIcon != null ? (
            <span aria-hidden="true" data-slot="button-icon" className="grid shrink-0 place-items-center">
              <span className={cn("col-start-1 row-start-1 grid place-items-center", fade, spinnerInLead ? "scale-50 opacity-0" : "scale-100 opacity-100")}>{leadingIcon}</span>
              <IconLoader2
                size={s.icon}
                className={cn("col-start-1 row-start-1 animate-spin motion-reduce:animate-none", fade, spinnerInLead ? "scale-100 opacity-100" : "scale-50 opacity-0")}
              />
            </span>
          ) : null}
          <span
            data-slot="button-label"
            className={cn(
              "min-w-0 truncate",
              fade,
              link && "underline decoration-1 underline-offset-4 transition-[text-decoration-thickness,text-underline-offset,opacity,scale] group-hover/btn:decoration-2 group-hover/btn:underline-offset-[3px]",
              loading && !spinnerInLead ? "scale-95 opacity-0" : "scale-100 opacity-100",
            )}
          >
            {label}
          </span>
          {trailingIcon != null ? (
            <span aria-hidden="true" data-slot="button-icon" className={cn("grid shrink-0 place-items-center", fade, loading && !spinnerInLead ? "opacity-0" : "opacity-100")}>
              {trailingIcon}
            </span>
          ) : null}
        </>
      )}
      {loading && !spinnerInLead ? (
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center">
          <IconLoader2 size={s.icon} className="animate-spin [animation-duration:700ms] motion-reduce:animate-none" />
        </span>
      ) : null}
      <span role="status" className="sr-only">
        {loading ? loadingLabel : ""}
      </span>
    </>
  );

  const classes = cn(
    "group/btn relative inline-flex shrink-0 items-center justify-center border font-medium whitespace-nowrap select-none outline-none",
    "bg-[var(--b-bg)] text-[color:var(--b-fg)] border-[color:var(--b-border)] hover:bg-[var(--b-hover)]",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-[color:var(--b-ring)]",
    // Colours ease; the press dips fast and springs back on release.
    "[transition:background-color_150ms_ease-out,border-color_150ms_ease-out,color_150ms_ease-out,scale_260ms_cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none",
    !inert && !link && "active:scale-[0.96] active:[transition-duration:90ms] motion-reduce:active:scale-100",
    // Small buttons keep a 40px target with an invisible hit area.
    size === "sm" && "after:absolute after:top-1/2 after:left-1/2 after:size-full after:min-h-10 after:min-w-10 after:-translate-x-1/2 after:-translate-y-1/2",
    iconOnly ? s.square : s.box,
    s.svg,
    "leading-none",
    link && !iconOnly && "rounded-sm px-0.5",
    pill && "rounded-(--radius-pill)",
    block && !iconOnly && "w-full",
    disabled ? "cursor-not-allowed" : loading ? "cursor-progress" : "cursor-pointer",
    className,
  );

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (inert) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };

  const shared = {
    ...props,
    "data-slot": "button",
    "data-variant": variant,
    "data-tone": tone,
    "data-state": state,
    "aria-busy": loading || undefined,
    style: { ...tones, ...style },
    className: classes,
  };

  if (child) {
    return slot(
      child,
      {
        ...shared,
        "aria-disabled": inert || undefined,
        tabIndex: disabled ? -1 : (props.tabIndex as number | undefined),
        onClick: handleClick,
      },
      content,
      inert,
    );
  }

  return (
    <button {...shared} type={type} disabled={disabled} aria-disabled={loading || undefined} onClick={handleClick}>
      {content}
    </button>
  );
}

export { Button };
