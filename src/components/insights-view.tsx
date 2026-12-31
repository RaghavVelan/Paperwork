import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { format } from "date-fns";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { EmptyState } from "@/components/empty-state";
import { GroupedList } from "@/components/grouped-list";
import { CategoryIcon } from "@/components/category-icon";
import { SavingsView, savingsTotal } from "@/components/savings-view";
import { YearView } from "@/components/year-insights";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { categoryById, isInvestmentCategory, PAYMENTS, paymentLabel } from "@/lib/finance/categories";
import { yearRollup, type MonthSummary } from "@/lib/finance/selectors";
import { useSheetStore } from "@/lib/finance/sheet";
import { useFinanceStore } from "@/lib/finance/store";
import type { CategoryId, PaymentMethod } from "@/lib/finance/types";
import { useSettings } from "@/lib/ledger/use-settings";
import { daysInMonth, parseISODate, startOfMonth, toISODate } from "@/lib/money";
import { cn } from "@/lib/utils";

export function InsightsView({
  month,
  summary,
  budget,
  onAdd,
  autoPayTotal,
  canGoForward,
  onPrevMonth,
  onNextMonth,
  span,
  onSpan,
  year,
  canGoYearForward,
  onPrevYear,
  onNextYear,
  onOpenMonth,
  categoryBudgets,
}: {
  month: string;
  summary: MonthSummary;
  budget: number;
  onAdd: () => void;
  autoPayTotal: number;
  canGoForward: boolean;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  span: "month" | "year" | "savings";
  onSpan: (span: "month" | "year" | "savings") => void;
  year: string;
  canGoYearForward: boolean;
  onPrevYear: () => void;
  onNextYear: () => void;
  onOpenMonth: (month: string) => void;
  categoryBudgets: Record<string, number>;
}) {
  const { format: money, todayIso, monthKey: currentMonth } = useSettings();
  const transactions = useFinanceStore((s) => s.transactions);
  const custom = useFinanceStore((s) => s.categories);
  const openEdit = useSheetStore((s) => s.openEdit);
  const [categoryId, setCategoryId] = useState<CategoryId | null>(null);
  const [paymentId, setPaymentId] = useState<PaymentMethod | null>(null);
  useEffect(() => {
    setCategoryId(null);
    setPaymentId(null);
  }, [month]);
  const monthDate = parseISODate(`${month}-01`);
  const start = startOfMonth(monthDate);
  const dim = daysInMonth(start);
  const lastDay = month === currentMonth ? Number(todayIso.slice(8, 10)) : dim;

  const daily = useMemo(() => {
    return Array.from({ length: lastDay }, (_, i) => {
      const iso = toISODate(new Date(start.getFullYear(), start.getMonth(), i + 1));
      const roll = summary.byDay.get(iso);
      const expense = roll?.expense ?? 0;
      const invested = transactions
        .filter(
          (tx) =>
            tx.date === iso &&
            tx.type === "expense" &&
            isInvestmentCategory(tx.categoryId),
        )
        .reduce((sum, tx) => sum + tx.amount, 0);
      return {
        day: String(i + 1),
        spend: Math.max(0, expense - invested),
        invest: invested,
      };
    });
  }, [lastDay, start, summary.byDay, transactions]);

  const cats = useMemo(() => {
    return [...summary.byCategory.entries()]
      .map(([id, amount]) => ({ id, amount }))
      .sort((a, b) => b.amount - a.amount);
  }, [summary.byCategory]);

  const categoryRows = useMemo(() => {
    if (!categoryId) return [];
    return transactions
      .filter(
        (tx) =>
          tx.type === "expense" &&
          tx.categoryId === categoryId &&
          tx.date.startsWith(month),
      )
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [categoryId, month, transactions]);
  const categoryTotal = categoryRows.reduce((sum, tx) => sum + tx.amount, 0);
  const categoryLabel = categoryId ? categoryById(categoryId, custom).label : "";
  const paymentRows = useMemo(() => {
    if (!paymentId) return [];
    return transactions
      .filter(
        (tx) => tx.type === "expense" && tx.payment === paymentId && tx.date.startsWith(month),
      )
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [paymentId, month, transactions]);
  const paymentTotal = paymentRows.reduce((sum, tx) => sum + tx.amount, 0);
  const pockets = useMemo(() => {
    let cash = 0;
    let bank = 0;
    let cashSpent = 0;
    let bankSpent = 0;
    const spent = new Map<PaymentMethod, number>();
    for (const tx of transactions) {
      if (!tx.date.startsWith(month)) continue;
      const signed = tx.type === "income" ? tx.amount : -tx.amount;
      if (tx.payment === "cash") cash += signed;
      else bank += signed;
      if (tx.type === "expense") {
        spent.set(tx.payment, (spent.get(tx.payment) ?? 0) + tx.amount);
        if (tx.payment === "cash") cashSpent += tx.amount;
        else bankSpent += tx.amount;
      }
    }
    const payments = PAYMENTS.map((item) => ({
      id: item.id,
      label: item.label,
      amount: spent.get(item.id) ?? 0,
    }))
      .filter((item) => item.amount > 0)
      .sort((a, b) => b.amount - a.amount);
    return { cash, bank, cashSpent, bankSpent, payments };
  }, [month, transactions]);
  const rate =
    summary.income > 0
      ? Math.round(((summary.income - summary.expense) / summary.income) * 100)
      : null;
  const spentPct = budget > 0 ? Math.min(summary.expense / budget, 1.4) : 0;
  const over = budget > 0 && summary.expense > budget;
  const empty = summary.count === 0;
  const net = summary.income - summary.expense;
  const yearNet = yearRollup(transactions, year).reduce(
    (sum, row) => sum + row.income - row.expense,
    0,
  );
  const saved = savingsTotal(transactions);
  const shownNet = span === "year" ? yearNet : net;
  const title =
    span === "savings" ? "Savings" : span === "year" ? year : format(parseISODate(`${month}-01`), "MMMM, yyyy");

  return (
    <div className="flex flex-col gap-4 px-4 pt-2 pb-8">
      <div className="flex items-end justify-between gap-3">
        <div className="flex items-center gap-0.5">
          {span === "savings" ? null : (
            <button
              type="button"
              aria-label={span === "year" ? "Previous year" : "Previous month"}
              onClick={span === "year" ? onPrevYear : onPrevMonth}
              className="grid size-7 place-items-center rounded-full text-muted"
            >
              <ChevronLeft className="size-4" />
            </button>
          )}
          <h1 className="font-display text-xl font-semibold tracking-tight text-fg">{title}</h1>
          {span === "savings" ? null : (
            <button
              type="button"
              aria-label={span === "year" ? "Next year" : "Next month"}
              disabled={span === "year" ? !canGoYearForward : !canGoForward}
              onClick={span === "year" ? onNextYear : onNextMonth}
              className="grid size-7 place-items-center rounded-full text-muted disabled:opacity-30"
            >
              <ChevronRight className="size-4" />
            </button>
          )}
        </div>
        <p className="pb-0.5 text-right text-xs text-muted">
          {span === "savings" ? "All time" : span === "year" ? "This year" : "This month"}{" "}
          <span
            className={cn(
              "font-medium tabular-nums",
              span === "savings" ? "text-invest" : shownNet < 0 ? "text-expense" : "text-fg",
            )}
          >
            {span === "savings" ? money(saved) : `${shownNet < 0 ? "−" : ""}${money(Math.abs(shownNet))}`}
          </span>
        </p>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-4 text-sm">
          <button
            type="button"
            onClick={() => onSpan("year")}
            className={span === "year" ? "font-medium text-fg" : "text-muted"}
          >
            <span className="mr-1.5 inline-block size-1.5 rounded-full bg-invest align-middle" />
            Yearly
          </button>
          <button
            type="button"
            onClick={() => onSpan("month")}
            className={span === "month" ? "font-medium text-fg" : "text-muted"}
          >
            <span className="mr-1.5 inline-block size-1.5 rounded-full bg-income align-middle" />
            Monthly
          </button>
          <button
            type="button"
            onClick={() => onSpan("savings")}
            className={span === "savings" ? "font-medium text-fg" : "text-muted"}
          >
            <span className="mr-1.5 inline-block size-1.5 rounded-full bg-invest align-middle" />
            Savings
          </button>
        </div>
        <button
          type="button"
          aria-label="Add entry"
          onClick={onAdd}
          className="grid size-9 place-items-center rounded-full bg-raised text-fg"
        >
          <Plus className="size-4" strokeWidth={2.25} />
        </button>
      </div>

      {span === "savings" ? (
        <SavingsView transactions={transactions} onOpen={openEdit} />
      ) : span === "year" ? (
        <YearView
          embedded
          eyebrow="Insights"
          year={year}
          transactions={transactions}
          canGoForward={canGoYearForward}
          onPrev={onPrevYear}
          onNext={onNextYear}
          onShowMonth={() => onSpan("month")}
          onOpenMonth={onOpenMonth}
          currentMonth={currentMonth}
        />
      ) : empty ? (
        <EmptyState
          title="No picture yet"
          body="Add an expense or some income this month and the bars will fill in."
          action="Add entry"
          onAction={onAdd}
        />
      ) : (
        <>
          <section className="rounded-3xl bg-surface px-4 pt-3.5 pb-4 shadow-card">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.16em] text-subtle">Spent</p>
                <p className="mt-1.5 font-display text-3xl leading-none font-semibold tracking-tight tabular-nums text-expense">
                  {money(summary.expense)}
                </p>
                <p className="mt-2 text-xs leading-snug tabular-nums text-muted">
                  Cash {money(pockets.cashSpent)}
                  <span className="mx-1 text-subtle">·</span>
                  Bank {money(pockets.bankSpent)}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.16em] text-subtle">Balance</p>
                <p
                  className={cn(
                    "mt-1.5 font-display text-3xl leading-none font-semibold tracking-tight tabular-nums",
                    net < 0 ? "text-expense" : "text-fg",
                  )}
                >
                  {signedMoney(net, money)}
                </p>
                <p className="mt-2 text-xs leading-snug tabular-nums text-muted">
                  Cash {signedMoney(pockets.cash, money)}
                  <span className="mx-1 text-subtle">·</span>
                  Bank {signedMoney(pockets.bank, money)}
                </p>
              </div>
            </div>
          </section>
          {rate !== null ? (
            <p className="px-1 text-xs text-muted">
              {rate >= 0 ? `${rate}% of income kept` : `${Math.abs(rate)}% over income`}
            </p>
          ) : null}

          <section className="rounded-2xl bg-surface p-4 shadow-card">
            <h2 className="text-sm font-medium text-fg">Daily spend</h2>
            <p className="mt-1 mb-3 text-xs text-muted">
              {month === currentMonth
                ? "Through today. A later day shows up once it has a spend."
                : "Every day in this month."}
            </p>
            {summary.expense === 0 ? (
              <p className="py-10 text-center text-sm text-muted">
                Daily bars show up once you add an expense.
              </p>
            ) : (
              <div className="h-40 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={daily} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <XAxis
                      dataKey="day"
                      tick={{ fill: "var(--color-subtle)", fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                      interval={lastDay <= 10 ? 0 : 4}
                      padding={{ left: 8, right: 8 }}
                    />
                    <YAxis hide />
                    <Tooltip
                      cursor={{ fill: "color-mix(in oklab, var(--color-fg) 4%, transparent)" }}
                      content={({ active, payload, label }) => {
                        if (!active || !payload?.length) return null;
                        const spend = Number(payload.find((item) => item.dataKey === "spend")?.value ?? 0);
                        const invest = Number(payload.find((item) => item.dataKey === "invest")?.value ?? 0);
                        return (
                          <div className="rounded-lg bg-raised px-2.5 py-1.5 text-xs shadow-float">
                            <span className="text-muted">Day {label}</span>
                            <span className="ml-2 tabular-nums text-fg">{money(spend + invest)}</span>
                          </div>
                        );
                      }}
                    />
                    <Bar
                      dataKey="spend"
                      name="Spend"
                      stackId="day"
                      fill="var(--color-expense)"
                      radius={[3, 3, 0, 0]}
                      isAnimationActive={false}
                    />
                    <Bar
                      dataKey="invest"
                      name="Invested"
                      stackId="day"
                      fill="var(--color-invest)"
                      radius={[3, 3, 0, 0]}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          <section className="rounded-2xl bg-surface p-4 shadow-card">
            <h2 className="mb-3 text-sm font-medium text-fg">Where it went</h2>
            {cats.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted">
                Categories fill in as you spend.
              </p>
            ) : (
              <ul className="flex flex-col gap-3">
                {cats.map((row) => (
                  <CategoryBar
                    key={row.id}
                    id={row.id}
                    amount={row.amount}
                    max={cats[0]?.amount ?? 1}
                    total={summary.expense}
                    money={money}
                    cap={categoryBudgets[row.id] ?? 0}
                    onOpen={() => setCategoryId(row.id)}
                    custom={custom}
                  />
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl bg-surface p-4 shadow-card">
            <h2 className="mb-3 text-sm font-medium text-fg">How you paid</h2>
            {pockets.payments.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted">Payment types show up as you spend.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {pockets.payments.map((row) => {
                  const max = pockets.payments[0]?.amount ?? 1;
                  const pct = summary.expense > 0 ? Math.round((row.amount / summary.expense) * 100) : 0;
                  return (
                    <li key={row.id}>
                      <button
                        type="button"
                        onClick={() => setPaymentId(row.id)}
                        className="w-full rounded-xl py-1 text-left"
                      >
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="text-sm text-fg">{paymentLabel(row.id)}</span>
                          <span className="text-xs tabular-nums text-muted">
                            {money(row.amount)} · {pct}%
                          </span>
                        </span>
                        <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-raised">
                          <span
                            className="block h-full rounded-full bg-expense/80"
                            style={{ width: `${Math.max((row.amount / max) * 100, 4)}%` }}
                          />
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="rounded-2xl bg-surface p-4 shadow-card">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-medium text-fg">Monthly spend limit</h2>
            <p className="mt-1 text-xs text-muted">
              {budget > 0 ? money(budget) : "No cap — set one in profile"}
            </p>
          </div>
          <Link to="/profile" className="text-xs font-medium text-muted hover:text-fg">
            Edit
          </Link>
        </div>
        {autoPayTotal > 0 ? (
          <p className="mt-2 text-xs text-muted">
            {money(autoPayTotal)} of this month is auto pays.
          </p>
        ) : null}
        {budget > 0 ? (
          <div className="mt-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted">
                {money(summary.expense)} of {money(budget)}
              </span>
              <span className={over ? "text-expense" : "text-muted"}>
                {Math.round((summary.expense / budget) * 100)}%
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-raised">
              <div
                className={cn(
                  "h-full rounded-full transition-[width] duration-200 ease-out",
                  over ? "bg-expense" : "bg-accent",
                )}
                style={{ width: `${Math.min(spentPct, 1) * 100}%` }}
              />
            </div>
          </div>
        ) : null}
      </section>
        </>
      )}

      <Drawer open={categoryId !== null} onOpenChange={(next) => { if (!next) setCategoryId(null); }}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>{categoryLabel}</DrawerTitle>
            <DrawerDescription>
              {categoryRows.length === 0
                ? "Nothing in this category this month."
                : `${money(categoryTotal)} · ${categoryRows.length} ${categoryRows.length === 1 ? "entry" : "entries"}`}
            </DrawerDescription>
          </DrawerHeader>
          <DrawerBody>
            {categoryRows.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted">No entries this month.</p>
            ) : (
              <GroupedList items={categoryRows} onOpen={openEdit} />
            )}
          </DrawerBody>
        </DrawerContent>
      </Drawer>
      <Drawer open={paymentId !== null} onOpenChange={(next) => { if (!next) setPaymentId(null); }}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>{paymentId ? paymentLabel(paymentId) : ""}</DrawerTitle>
            <DrawerDescription>
              {paymentRows.length === 0
                ? "Nothing paid this way this month."
                : `${money(paymentTotal)} · ${paymentRows.length} ${paymentRows.length === 1 ? "entry" : "entries"}`}
            </DrawerDescription>
          </DrawerHeader>
          <DrawerBody>
            {paymentRows.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted">No entries this month.</p>
            ) : (
              <GroupedList items={paymentRows} onOpen={openEdit} />
            )}
          </DrawerBody>
        </DrawerContent>
      </Drawer>
    </div>
  );
}

function signedMoney(amount: number, money: (n: number) => string) {
  return `${amount < 0 ? "−" : ""}${money(Math.abs(amount))}`;
}

function CategoryBar({
  id,
  amount,
  max,
  total,
  money,
  cap,
  onOpen,
  custom,
}: {
  id: CategoryId;
  amount: number;
  max: number;
  total: number;
  money: (n: number) => string;
  cap: number;
  onOpen: () => void;
  custom: { id: string; label: string; type: "expense" | "income" }[];
}) {
  const cat = categoryById(id, custom);
  const invest = isInvestmentCategory(id);
  const pct = total > 0 ? Math.round((amount / total) * 100) : 0;
  const width = max > 0 ? Math.max((amount / max) * 100, 4) : 0;
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className="flex w-full items-center gap-3 rounded-xl py-1 text-left transition-colors duration-150 hover:bg-raised"
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-raised text-muted">
          <CategoryIcon id={id} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <span className="truncate text-sm text-fg">{cat.label}</span>
            <span className={cn("shrink-0 text-xs tabular-nums", invest ? "text-invest" : "text-muted")}>
              {money(amount)}
              {cap > 0 ? ` / ${money(cap)}` : ""} · {pct}%
            </span>
          </span>
          <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-raised">
            <span
              className={cn(
                "block h-full rounded-full transition-[width] duration-200 ease-out",
                invest ? "bg-invest" : "bg-expense/80",
              )}
              style={{ width: `${width}%` }}
            />
          </span>
        </span>
      </button>
    </li>
  );
}
