"use client";

import * as React from "react";
import {
  IconCheck,
  IconChevronRight,
  IconCircleCheck,
  IconRepeat,
  IconSearch,
  IconSend,
  IconStarFilled,
  IconX,
} from "@tabler/icons-react";

import { cn } from "@/lib/utils";

import { Button } from "./button";
import { ChartCard, PRISM, useLookColors, useSlotColors, type ChartCardLook } from "./chart-card";
import { Heading } from "./heading";
import { MenuSelect } from "./menu-select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs";

/**
 * neo/ui: a business payments screen. A three-step send flow (who, how much, review) sits beside
 * the recent transfers, each of which can be paid again, with tabs for open invoices and
 * scheduled payments. At narrow widths the transfers move under the send flow.
 */
export interface PaymentsAppPayee {
  id: string;
  name: string;
  /** A shorter name for the favourites row. */
  shortName?: string;
  /** What they are, such as "Supplier" or "Person". */
  kind: string;
  /** Marked with a star in the favourites row. */
  favourite?: boolean;
}

export interface PaymentsAppTransfer {
  id: string;
  payeeId: string;
  amount: number;
  /** ISO date, such as "2026-11-27". */
  date: string;
  reference: string;
}

export interface PaymentsAppInvoice {
  id: string;
  number: string;
  customer: string;
  amount: number;
  /** ISO date the invoice falls due. */
  due: string;
}

export interface PaymentsAppPayment {
  payeeId: string;
  amount: number;
  date: string;
  reference: string;
}

export interface PaymentsAppProps
  extends Omit<React.ComponentProps<"section">, "children" | "title"> {
  title?: string;
  /** The business sending the money. */
  business: string;
  accountName?: string;
  /** Money available in the account before any payment made here. */
  balance: number;
  /** ISO date that counts as today. */
  today: string;
  /** In the order they should be offered: favourites and recent first. */
  payees: readonly PaymentsAppPayee[];
  /** Past payments, newest first. */
  transfers?: readonly PaymentsAppTransfer[];
  /** Open invoices owed to the business. */
  invoices?: readonly PaymentsAppInvoice[];
  scheduled?: readonly PaymentsAppTransfer[];
  /** ISO 4217 code. Defaults to GBP. */
  currency?: string;
  locale?: string;
  /** Runs when a payment is confirmed. A rejection shows its message and sends nothing. */
  onSend?: (payment: PaymentsAppPayment) => Promise<void>;
  onCreateInvoice?: (invoice: PaymentsAppInvoice) => void;
  onRemind?: (invoice: PaymentsAppInvoice) => void;
  onCancelScheduled?: (payment: PaymentsAppTransfer) => void;
  look?: ChartCardLook;
  accent?: string;
}

const FOCUS =
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-[color:var(--n-main)]";
const FIELD = cn(
  "h-10 w-full min-w-0 rounded-md border border-[var(--n-edge)] bg-transparent px-3 text-sm text-foreground placeholder:text-muted-foreground",
  FOCUS,
);
const BOX = "min-w-0 rounded-lg border border-[var(--n-line)] p-4";
const LABEL = "text-xs font-medium text-muted-foreground";
const STEPS = ["Who", "How much", "Review"] as const;
const SHOWN_TRANSFERS = 6;
const SHOWN_PAYEES = 4;

function useTones(look: ChartCardLook, accent: string) {
  const colors = useLookColors(look, accent);
  const slots = useSlotColors(look);
  const main = colors.main;
  const text = look === "solid" ? "#ffffff" : `color-mix(in oklab, ${main} 68%, var(--color-foreground))`;
  // Avatar tiles take cool tones in turn; Plain keeps to the accent and Solid to white.
  const tiles = slots
    ? [PRISM.cyan, PRISM.violet, PRISM.blue, "var(--color-muted-foreground)"]
    : look === "solid" || look === "plain"
      ? [main]
      : ["#0d9488", main, "#6366f1", "#0284c7", "#4d7c0f", "#64748b"];
  const style = {
    "--n-main": main,
    "--n-text": text,
    // Solid's card is transparent, so the star badge needs its own fill.
    "--n-ground": look === "solid" ? `color-mix(in oklab, ${colors.accent} 50%, #0b1220)` : "var(--color-card)",
    "--n-line": "color-mix(in oklab, var(--color-foreground) 13%, transparent)",
    "--n-edge": "color-mix(in oklab, var(--color-foreground) 28%, transparent)",
    "--n-wash": "color-mix(in oklab, var(--color-foreground) 6%, transparent)",
    "--n-tint": `color-mix(in oklab, ${main} 13%, transparent)`,
    "--n-bad":
      look === "solid" ? "#ffffff" : look === "night" || look === "spectrum" ? "#ff9d9d" : "var(--color-destructive)",
  } as React.CSSProperties;
  const tile = (index: number): React.CSSProperties => {
    const tone = tiles[index % tiles.length]!;
    return {
      background: `color-mix(in oklab, ${tone} 14%, transparent)`,
      color: look === "solid" ? "#ffffff" : `color-mix(in oklab, ${tone} 55%, var(--color-foreground))`,
    };
  };
  return { style, tile };
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");

const utc = (iso: string) => new Date(`${iso}T00:00:00Z`);
const addDays = (iso: string, days: number) =>
  new Date(utc(iso).getTime() + days * 86_400_000).toISOString().slice(0, 10);
const daysBetween = (from: string, to: string) =>
  Math.round((utc(to).getTime() - utc(from).getTime()) / 86_400_000);

function Tile({ name, style, className }: { name: string; style: React.CSSProperties; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("grid size-9 shrink-0 place-items-center rounded-md text-xs font-bold", className)}
      style={style}
    >
      {initials(name)}
    </span>
  );
}

function PaymentsApp({
  title = "Payments",
  business,
  accountName = "main account",
  balance,
  today,
  payees,
  transfers = [],
  invoices = [],
  scheduled = [],
  currency = "GBP",
  locale = "en-GB",
  onSend,
  onCreateInvoice,
  onRemind,
  onCancelScheduled,
  look = "vivid",
  accent = "var(--color-chart-1)",
  className,
  style,
  ...props
}: PaymentsAppProps) {
  const tones = useTones(look, accent);
  const auto = React.useId();
  const money = (value: number) => new Intl.NumberFormat(locale, { style: "currency", currency }).format(value);
  const day = (iso: string) =>
    new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })
      .format(utc(iso))
      .replace(/,/g, "");
  const ago = (iso: string) => {
    const days = daysBetween(iso, today);
    return days <= 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`;
  };

  const [tab, setTab] = React.useState("send");
  const [step, setStep] = React.useState(0);
  const [payeeId, setPayeeId] = React.useState<string | null>(null);
  const [query, setQuery] = React.useState("");
  const [amount, setAmount] = React.useState("");
  const [reference, setReference] = React.useState("");
  const [when, setWhen] = React.useState(today);
  const [error, setError] = React.useState<string | null>(null);
  const [sending, setSending] = React.useState(false);
  const [done, setDone] = React.useState<PaymentsAppPayment | null>(null);
  const [sent, setSent] = React.useState<PaymentsAppTransfer[]>([]);
  const [added, setAdded] = React.useState<PaymentsAppTransfer[]>([]);
  const [cancelled, setCancelled] = React.useState<ReadonlySet<string>>(new Set());
  const [all, setAll] = React.useState(false);
  const [drafting, setDrafting] = React.useState(false);
  const [created, setCreated] = React.useState<PaymentsAppInvoice[]>([]);
  const [reminded, setReminded] = React.useState<ReadonlySet<string>>(new Set());
  const [customer, setCustomer] = React.useState("");
  const [total, setTotal] = React.useState("");
  const [term, setTerm] = React.useState("14");
  const [draftError, setDraftError] = React.useState<string | null>(null);
  const [note, setNote] = React.useState("");

  // Focus follows the flow after a press, never on first paint.
  const heading = React.useRef<HTMLHeadingElement>(null);
  const moved = React.useRef(false);
  React.useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    heading.current?.focus();
  }, [step, done, tab, payeeId]);

  const history = [...sent, ...transfers];
  const upcoming = [...scheduled, ...added]
    .filter((item) => !cancelled.has(item.id))
    .sort((a, b) => a.date.localeCompare(b.date));
  const bills = [...created, ...invoices];
  const available = balance - sent.reduce((sum, item) => sum + item.amount, 0);
  const payee = payees.find((item) => item.id === payeeId) ?? null;
  const payeeAt = (id: string) => Math.max(0, payees.findIndex((item) => item.id === id));
  const nameOf = (id: string) => payees.find((item) => item.id === id)?.name ?? "Unknown payee";
  const value = Number(amount.replace(/[,\s]/g, ""));
  const words = query.trim().toLowerCase();
  const found = words
    ? payees.filter((item) => `${item.name} ${item.kind}`.toLowerCase().includes(words))
    : payees.slice(0, SHOWN_PAYEES);
  const dates = Array.from({ length: 15 }, (_, at) => addDays(today, at)).filter(
    (iso, at) => at === 0 || ![0, 6].includes(utc(iso).getUTCDay()),
  );

  const go = (next: number) => {
    moved.current = true;
    setError(null);
    setStep(next);
  };

  const choose = (id: string, again?: PaymentsAppTransfer) => {
    if (sending) return;
    setPayeeId(id);
    setAmount(again ? again.amount.toFixed(2) : "");
    setReference(again?.reference ?? "");
    setDone(null);
    setTab("send");
    go(1);
  };

  const restart = () => {
    setPayeeId(null);
    setAmount("");
    setReference("");
    setWhen(today);
    setQuery("");
    setDone(null);
    go(0);
  };

  const check = (event: React.FormEvent) => {
    event.preventDefault();
    if (!/^\d+(\.\d{1,2})?$/.test(amount.replace(/[,\s]/g, "")) || value <= 0) {
      setError("Enter an amount above zero, with no more than two decimals.");
      return;
    }
    if (when === today && value > available) {
      setError(`That is more than the ${money(available)} available today.`);
      return;
    }
    go(2);
  };

  const confirm = async () => {
    if (!payee || sending) return;
    const payment = { payeeId: payee.id, amount: value, date: when, reference: reference.trim() || "Payment" };
    setSending(true);
    setError(null);
    try {
      await onSend?.(payment);
      const row = { ...payment, id: `${auto}-${sent.length + added.length}` };
      if (payment.date === today) setSent((was) => [row, ...was]);
      else setAdded((was) => [...was, row]);
      moved.current = true;
      setDone(payment);
    } catch (problem) {
      setError(problem instanceof Error && problem.message ? problem.message : "The payment did not go through. Nothing left your account.");
    } finally {
      setSending(false);
    }
  };

  const schedule = () => {
    if (sending) return;
    const later = when === today ? (dates[1] ?? today) : when;
    setTab("send");
    setWhen(later);
    setError(null);
    if (done) {
      setPayeeId(null);
      setAmount("");
      setReference("");
      setDone(null);
      setStep(0);
    } else if (step === 2) setStep(1);
    setNote(`Paying later, on ${day(later)}. Change the date under How much.`);
  };

  const createInvoice = (event: React.FormEvent) => {
    event.preventDefault();
    const sum = Number(total.replace(/[,\s]/g, ""));
    if (!customer.trim() || !(sum > 0)) {
      setDraftError("Add a customer and an amount above zero.");
      return;
    }
    const highest = Math.max(0, ...bills.map((item) => Number(item.number.replace(/\D/g, "")) || 0));
    const invoice = {
      id: `${auto}-invoice-${created.length}`,
      number: `INV-${highest + 1}`,
      customer: customer.trim(),
      amount: sum,
      due: addDays(today, Number(term)),
    };
    setCreated((was) => [invoice, ...was]);
    onCreateInvoice?.(invoice);
    setCustomer("");
    setTotal("");
    setDraftError(null);
    setDrafting(false);
    setNote(`${invoice.number} added for ${invoice.customer}.`);
  };

  const button = { look, accent } as const;

  const sendPanel = (
    <div data-slot="payments-app-send" className={cn(BOX, "@container/send grid content-start gap-4")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Heading level={4} base={3} className="text-[15px] font-semibold">
          Send money
        </Heading>
        <ol aria-label="Steps" className="flex w-full max-w-72 items-start">
          {STEPS.map((label, at) => {
            const current = !done && at === step;
            const passed = Boolean(done) || at < step;
            const mark = (
              <>
                <span
                  aria-hidden="true"
                  className={cn(
                    "grid size-6 place-items-center rounded-full border-[1.5px] text-xs font-semibold",
                    current || passed
                      ? "border-[var(--n-main)] bg-[var(--n-tint)] text-[color:var(--n-text)]"
                      : "border-[var(--n-edge)] text-muted-foreground",
                  )}
                >
                  {passed ? <IconCheck className="size-3.5" /> : at + 1}
                </span>
                <span className={cn("text-xs whitespace-nowrap", current ? "font-semibold text-foreground" : "text-muted-foreground")}>
                  {label}
                </span>
              </>
            );
            return (
              <li key={label} aria-current={current ? "step" : undefined} className={cn("flex items-start", at > 0 && "flex-1")}>
                {at > 0 ? <span aria-hidden="true" className="mx-0.5 mt-3 h-px min-w-2 flex-1 bg-[var(--n-edge)]" /> : null}
                {passed && !done ? (
                  <button
                    type="button"
                    onClick={() => go(at)}
                    className={cn("grid w-17 cursor-pointer justify-items-center gap-1 rounded-md bg-transparent text-foreground", FOCUS)}
                  >
                    {mark}
                  </button>
                ) : (
                  <span className="grid w-17 justify-items-center gap-1">{mark}</span>
                )}
              </li>
            );
          })}
        </ol>
      </div>

      {done ? (
        <div className="grid justify-items-center gap-3 py-8 text-center">
          <IconCircleCheck aria-hidden="true" className="size-11 text-[color:var(--n-main)]" stroke={1.5} />
          <Heading level={5} base={3} ref={heading} tabIndex={-1} className={cn("rounded-sm text-lg font-semibold", FOCUS)}>
            {done.date === today ? `${money(done.amount)} sent` : `${money(done.amount)} scheduled`}
          </Heading>
          <p className="max-w-sm text-sm text-muted-foreground">
            {done.date === today
              ? `${nameOf(done.payeeId)} · ${done.reference}. ${money(available)} is still available.`
              : `${nameOf(done.payeeId)} will be paid on ${day(done.date)}. It is listed under Scheduled.`}
          </p>
          <Button {...button} size="sm" onClick={restart}>
            New payment
          </Button>
        </div>
      ) : step === 0 || !payee ? (
        <div className="grid gap-3">
          <Heading level={5} base={3} ref={heading} tabIndex={-1} className={cn("rounded-sm text-lg font-semibold tracking-tight", FOCUS)}>
            Who are you paying?
          </Heading>
          <p id={`${auto}-favs`} className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
            Favourites and recent
          </p>
          <ul aria-labelledby={`${auto}-favs`} className="grid grid-cols-3 gap-2 @[25rem]/send:grid-cols-6">
            {payees.slice(0, 6).map((item, at) => (
              <li key={item.id} className="min-w-0">
                <button
                  type="button"
                  onClick={() => choose(item.id)}
                  aria-label={`Pay ${item.name}${item.favourite ? ", favourite" : ""}`}
                  className={cn("grid w-full cursor-pointer justify-items-center gap-1.5 rounded-md bg-transparent py-1 text-foreground hover:bg-[var(--n-wash)]", FOCUS)}
                >
                  <span className="relative">
                    <Tile name={item.name} style={tones.tile(at)} className="size-12 text-[15px]" />
                    {item.favourite ? (
                      <span
                        aria-hidden="true"
                        className="absolute -right-1.5 -bottom-1.5 grid size-[18px] place-items-center rounded-full border border-[var(--n-line)] bg-[var(--n-ground)] text-[color:var(--n-main)]"
                      >
                        <IconStarFilled className="size-2.5" />
                      </span>
                    ) : null}
                  </span>
                  <span className="w-full truncate text-center text-xs font-semibold">{item.shortName ?? item.name}</span>
                </button>
              </li>
            ))}
          </ul>
          <label className="relative block">
            <span className="sr-only">Search suppliers and people</span>
            <IconSearch aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search suppliers and people"
              className={cn(FIELD, "pl-9")}
            />
          </label>
          {found.length ? (
            <ul className="divide-y divide-[var(--n-line)]">
              {found.map((item) => {
                const last = history.find((row) => row.payeeId === item.id);
                return (
                  <li key={item.id} className="py-0.5">
                    <button
                      type="button"
                      onClick={() => choose(item.id)}
                      className={cn("flex w-full cursor-pointer items-center gap-3 rounded-md bg-transparent py-2 text-left text-foreground hover:bg-[var(--n-wash)]", FOCUS)}
                    >
                      <Tile name={item.name} style={tones.tile(payeeAt(item.id))} />
                      <span className="grid min-w-0 flex-1">
                        <span className="truncate text-sm font-semibold">{item.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {item.kind}
                          {last ? ` · last paid ${money(last.amount)} · ${ago(last.date)}` : " · not paid yet"}
                        </span>
                      </span>
                      <IconChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">No supplier or person matches “{query.trim()}”.</p>
          )}
        </div>
      ) : (
        <div className="grid gap-4">
          <Heading level={5} base={3} ref={heading} tabIndex={-1} className={cn("rounded-sm text-lg font-semibold tracking-tight", FOCUS)}>
            {step === 1 ? "How much?" : "Check and send"}
          </Heading>
          <div className="flex items-center gap-3">
            <Tile name={payee.name} style={tones.tile(payeeAt(payee.id))} />
            <span className="grid min-w-0 flex-1">
              <span className="truncate text-sm font-semibold">{payee.name}</span>
              <span className="text-xs text-muted-foreground">{payee.kind}</span>
            </span>
            <Button {...button} size="sm" variant="outline" tone="neutral" disabled={sending} onClick={() => go(0)}>
              Change
            </Button>
          </div>
          {step === 1 ? (
            <form noValidate onSubmit={check} className="grid gap-3">
              <label className="grid gap-1.5">
                <span className={LABEL}>Amount ({currency})</span>
                <input
                  inputMode="decimal"
                  value={amount}
                  onChange={(event) => {
                    setAmount(event.target.value);
                    setError(null);
                  }}
                  placeholder="0.00"
                  aria-invalid={error ? true : undefined}
                  aria-describedby={`${auto}-left${error ? ` ${auto}-error` : ""}`}
                  className={cn(FIELD, "h-14 text-2xl font-semibold tabular-nums", error && "border-[var(--n-bad)]")}
                />
              </label>
              <p id={`${auto}-left`} className="text-xs text-muted-foreground">
                {money(available)} available today
              </p>
              <div className="grid gap-3 @[25rem]/send:grid-cols-[1fr_auto]">
                <label className="grid gap-1.5">
                  <span className={LABEL}>Reference</span>
                  <input value={reference} maxLength={32} onChange={(event) => setReference(event.target.value)} placeholder="What is it for?" className={FIELD} />
                </label>
                <div className="grid content-start gap-1.5">
                  <span aria-hidden="true" className={LABEL}>When</span>
                  <MenuSelect
                    label="When"
                    value={when}
                    onChange={(next) => {
                      setWhen(next);
                      setError(null);
                    }}
                    options={dates.map((iso) => ({ value: iso, label: iso === today ? "Today" : day(iso) }))}
                    className="h-10 min-w-36 bg-transparent text-sm"
                  />
                </div>
              </div>
              {error ? (
                <p id={`${auto}-error`} role="alert" className="text-sm font-medium text-[color:var(--n-bad)]">
                  {error}
                </p>
              ) : null}
              <div className="flex flex-wrap justify-end gap-2">
                <Button {...button} type="button" size="sm" variant="outline" tone="neutral" onClick={() => go(0)}>
                  Back
                </Button>
                <Button {...button} type="submit" size="sm">
                  Review payment
                </Button>
              </div>
            </form>
          ) : (
            <div className="grid gap-3">
              <dl className="divide-y divide-[var(--n-line)] rounded-md border border-[var(--n-line)] px-3 text-sm">
                {[
                  ["Amount", money(value)],
                  ["Reference", reference.trim() || "Payment"],
                  ["When", when === today ? `Today, ${day(today)}` : day(when)],
                  ["From", `${business}, ${accountName}`],
                  [when === today ? "Left after this" : "Available today", money(when === today ? available - value : available)],
                ].map(([name, detail]) => (
                  <div key={name} className="flex items-baseline justify-between gap-4 py-2.5">
                    <dt className="shrink-0 text-muted-foreground">{name}</dt>
                    <dd className="min-w-0 text-right font-semibold break-words tabular-nums">{detail}</dd>
                  </div>
                ))}
              </dl>
              {error ? (
                <p role="alert" className="text-sm font-medium text-[color:var(--n-bad)]">
                  {error}
                </p>
              ) : null}
              <div className="flex flex-wrap justify-end gap-2">
                <Button {...button} size="sm" variant="outline" tone="neutral" disabled={sending} onClick={() => go(1)}>
                  Back
                </Button>
                <Button {...button} size="sm" loading={sending} loadingLabel="Sending" leadingIcon={<IconSend />} onClick={confirm}>
                  {when === today ? `Send ${money(value)}` : `Schedule ${money(value)}`}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );

  const recent = (
    <div data-slot="payments-app-recent" className={cn(BOX, "grid content-start gap-2")}>
      <div className="flex items-center justify-between gap-3">
        <Heading level={4} base={3} className="text-[15px] font-semibold">
          Recent transfers
        </Heading>
        {history.length > SHOWN_TRANSFERS ? (
          <Button {...button} size="sm" variant="outline" tone="neutral" aria-expanded={all} onClick={() => setAll((was) => !was)}>
            {all ? "Fewer" : "All"}
          </Button>
        ) : null}
      </div>
      {history.length ? (
        <ul className="divide-y divide-[var(--n-line)]">
          {history.slice(0, all ? history.length : SHOWN_TRANSFERS).map((item) => (
            <li key={item.id} className="flex items-center gap-2.5 py-2.5">
              <Tile
                name={nameOf(item.payeeId)}
                style={{ background: "var(--n-wash)", color: "var(--color-foreground)" }}
                className="hidden @[24rem]/chart-card:grid"
              />
              <span className="grid min-w-0 flex-1">
                <span className="truncate text-[13px] font-semibold">{nameOf(item.payeeId)}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {day(item.date)} · {item.reference}
                </span>
              </span>
              <span className="shrink-0 text-[13px] font-semibold whitespace-nowrap tabular-nums">−{money(item.amount)}</span>
              <Button
                {...button}
                size="sm"
                variant="outline"
                tone="neutral"
                icon={<IconRepeat />}
                aria-label={`Pay ${nameOf(item.payeeId)} ${money(item.amount)} again`}
                title="Pay again"
                onClick={() => choose(item.payeeId, item)}
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-6 text-center text-sm text-muted-foreground">No transfers yet.</p>
      )}
    </div>
  );

  return (
    <ChartCard
      look={look}
      accent={accent}
      title={title}
      icon={<IconSend />}
      description={`${business} · ${accountName} · ${money(available)} available`}
      action={
        <>
          <Button {...button} size="sm" variant="outline" tone="neutral" onClick={schedule}>
            Schedule
          </Button>
          <Button
            {...button}
            size="sm"
            onClick={() => {
              setTab("invoices");
              setDrafting(true);
            }}
          >
            New invoice
          </Button>
        </>
      }
      className={cn("[&>header_:is(h1,h2,h3,h4,h5,h6)]:text-base [&>header_:is(h1,h2,h3,h4,h5,h6)]:text-foreground!", className)}
      style={{ ...tones.style, ...style }}
      {...props}
    >
      <Tabs
        look={look}
        accent={accent}
        size="sm"
        value={tab}
        onValueChange={(next) => {
          setTab(next);
          setNote("");
        }}
        className="gap-4"
      >
        <TabsList aria-label={`${title} sections`}>
          {/* The second word gives way on a phone, so all three tabs fit. */}
          <TabsTrigger value="send">
            Send<span className="hidden @[24rem]/chart-card:inline"> money</span>
          </TabsTrigger>
          <TabsTrigger value="invoices" count={bills.length} countLabel="open">
            Invoices
          </TabsTrigger>
          <TabsTrigger value="scheduled">Scheduled</TabsTrigger>
        </TabsList>

        <p role="status" className={cn("flex items-start justify-between gap-3 rounded-md bg-[var(--n-tint)] px-3 py-2 text-sm", !note && "sr-only")}>
          <span>{note}</span>
          {note ? (
            <button type="button" aria-label="Dismiss message" onClick={() => setNote("")} className={cn("grid size-5 shrink-0 cursor-pointer place-items-center rounded-sm bg-transparent text-foreground", FOCUS)}>
              <IconX aria-hidden="true" className="size-4" />
            </button>
          ) : null}
        </p>

        <TabsContent value="send">
          <div className="grid gap-3 @[46rem]/chart-card:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            {sendPanel}
            {recent}
          </div>
        </TabsContent>

        <TabsContent value="invoices">
          <div className={cn(BOX, "grid content-start gap-3")}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Heading level={4} base={3} className="text-[15px] font-semibold">
                Open invoices · {money(bills.reduce((sum, item) => sum + item.amount, 0))}
              </Heading>
            </div>
            {drafting ? (
              <form noValidate onSubmit={createInvoice} aria-label="New invoice" className="grid gap-3 rounded-md bg-[var(--n-wash)] p-3">
                <div className="grid gap-3 @[36rem]/chart-card:grid-cols-[1fr_9rem_auto]">
                  <label className="grid gap-1.5">
                    <span className={LABEL}>Customer</span>
                    <input value={customer} onChange={(event) => setCustomer(event.target.value)} className={FIELD} />
                  </label>
                  <label className="grid gap-1.5">
                    <span className={LABEL}>Amount ({currency})</span>
                    <input inputMode="decimal" value={total} onChange={(event) => setTotal(event.target.value)} className={cn(FIELD, "tabular-nums")} />
                  </label>
                  <div className="grid content-start gap-1.5">
                    <span aria-hidden="true" className={LABEL}>Due in</span>
                    <MenuSelect
                      label="Due in"
                      value={term}
                      onChange={setTerm}
                      options={["7", "14", "30"].map((days) => ({ value: days, label: `${days} days` }))}
                      className="h-10 min-w-28 bg-transparent text-sm"
                    />
                  </div>
                </div>
                {draftError ? (
                  <p role="alert" className="text-sm font-medium text-[color:var(--n-bad)]">
                    {draftError}
                  </p>
                ) : null}
                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    {...button}
                    type="button"
                    size="sm"
                    variant="outline"
                    tone="neutral"
                    onClick={() => {
                      setDrafting(false);
                      setDraftError(null);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button {...button} type="submit" size="sm">
                    Add invoice
                  </Button>
                </div>
              </form>
            ) : null}
            {bills.length ? (
              <ul className="divide-y divide-[var(--n-line)]">
                {bills.map((item) => {
                  const days = daysBetween(today, item.due);
                  return (
                    <li key={item.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
                      <span className="grid min-w-40 flex-1">
                        <span className="truncate text-sm font-semibold">{item.customer}</span>
                        <span className="text-xs text-muted-foreground">
                          {item.number} ·{" "}
                          {days < 0 ? (
                            <span className="font-semibold text-[color:var(--n-bad)]">
                              {-days === 1 ? "1 day overdue" : `${-days} days overdue`}
                            </span>
                          ) : days === 0 ? (
                            "due today"
                          ) : (
                            `due ${day(item.due)}`
                          )}
                        </span>
                      </span>
                      <span className="text-sm font-semibold tabular-nums">{money(item.amount)}</span>
                      <Button
                        {...button}
                        size="sm"
                        variant="outline"
                        tone="neutral"
                        disabled={reminded.has(item.id)}
                        aria-label={reminded.has(item.id) ? `Reminder sent for ${item.number}` : `Send a reminder for ${item.number}`}
                        onClick={() => {
                          setReminded((was) => new Set(was).add(item.id));
                          onRemind?.(item);
                          setNote(`Reminder for ${item.number} sent to ${item.customer}.`);
                        }}
                        className="w-20"
                      >
                        {reminded.has(item.id) ? "Sent" : "Remind"}
                      </Button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="py-6 text-center text-sm text-muted-foreground">No open invoices.</p>
            )}
          </div>
        </TabsContent>

        <TabsContent value="scheduled">
          <div className={cn(BOX, "grid content-start gap-2")}>
            <Heading level={4} base={3} className="text-[15px] font-semibold">
              Going out · {money(upcoming.reduce((sum, item) => sum + item.amount, 0))}
            </Heading>
            {upcoming.length ? (
              <ul className="divide-y divide-[var(--n-line)]">
                {upcoming.map((item) => (
                  <li key={item.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
                    <Tile name={nameOf(item.payeeId)} style={tones.tile(payeeAt(item.payeeId))} />
                    <span className="grid min-w-32 flex-1">
                      <span className="truncate text-sm font-semibold">{nameOf(item.payeeId)}</span>
                      <span className="text-xs text-muted-foreground">
                        {day(item.date)} · {item.reference}
                      </span>
                    </span>
                    <span className="text-sm font-semibold tabular-nums">{money(item.amount)}</span>
                    <Button
                      {...button}
                      size="sm"
                      variant="outline"
                      tone="neutral"
                      aria-label={`Cancel the ${money(item.amount)} payment to ${nameOf(item.payeeId)}`}
                      onClick={() => {
                        setCancelled((was) => new Set(was).add(item.id));
                        onCancelScheduled?.(item);
                        setNote(`Payment to ${nameOf(item.payeeId)} on ${day(item.date)} cancelled.`);
                      }}
                    >
                      Cancel
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-6 text-center text-sm text-muted-foreground">Nothing scheduled.</p>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </ChartCard>
  );
}

export { PaymentsApp };
