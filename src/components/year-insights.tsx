import { ChevronLeft, ChevronRight } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { yearRollup } from "@/lib/finance/selectors";
import type { Transaction } from "@/lib/finance/types";
import { useSettings } from "@/lib/ledger/use-settings";
import { daysInMonth, parseISODate, toISODate } from "@/lib/money";
import { cn } from "@/lib/utils";

function dayKeys(month: string) {
  const start = parseISODate(`${month}-01`);
  const count = daysInMonth(start);
  return Array.from({ length: count }, (_, index) =>
    toISODate(new Date(start.getFullYear(), start.getMonth(), index + 1)),
  );
}

export function YearView({
  eyebrow,
  year,
  transactions,
  canGoForward,
  onPrev,
  onNext,
  onShowMonth,
  onOpenMonth,
  currentMonth,
  embedded = false,
}: {
  eyebrow: string;
  year: string;
  transactions: Transaction[];
  canGoForward: boolean;
  onPrev: () => void;
  onNext: () => void;
  onShowMonth: () => void;
  onOpenMonth: (month: string) => void;
  currentMonth: string;
  /** Month cards only, for a page that already has its own header. */
  embedded?: boolean;
}) {
  const { format: money } = useSettings();
  const rows = yearRollup(transactions, year);
  const income = rows.reduce((n, row) => n + row.income, 0);
  const expense = rows.reduce((n, row) => n + row.expense, 0);
  const spent = new Map<string, number>();
  for (const tx of transactions) {
    if (tx.type === "income" || !tx.date.startsWith(year)) continue;
    spent.set(tx.date, (spent.get(tx.date) ?? 0) + tx.amount);
  }
  const hottest = Math.max(1, ...spent.values());

  const list = (
    <ul className="grid grid-cols-2 gap-3">
      {rows.map((row) => {
        const future = row.month > currentMonth;
        const name = format(parseISODate(`${row.month}-01`), "MMMM");
        return (
          <li key={row.month}>
            <article
              className={cn(
                "flex h-full flex-col rounded-3xl bg-surface p-3 shadow-card",
                future && "opacity-40",
              )}
            >
              <p className="text-sm font-medium text-fg">{name}</p>
              <div className="mt-3 grid flex-1 grid-cols-7 gap-[3px]">
                {dayKeys(row.month).map((iso) => {
                  const amount = spent.get(iso) ?? 0;
                  const heat = amount / hottest;
                  return (
                    <span
                      key={iso}
                      title={amount > 0 ? money(amount) : undefined}
                      className="aspect-square rounded-[4px] bg-raised"
                      style={
                        amount > 0
                          ? {
                              backgroundColor: `color-mix(in oklab, var(--color-expense) ${Math.round(28 + heat * 72)}%, var(--color-raised))`,
                            }
                          : undefined
                      }
                    />
                  );
                })}
              </div>
              <button
                type="button"
                disabled={future}
                onClick={() => onOpenMonth(row.month)}
                className="mt-3 h-9 w-full rounded-xl bg-raised text-sm font-medium text-fg disabled:opacity-50"
              >
                View
              </button>
            </article>
          </li>
        );
      })}
    </ul>
  );

  if (embedded) return list;

  return (
    <div className="flex flex-col gap-6 px-5 pt-2 pb-8">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-subtle">{eyebrow}</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-fg">{year}</h1>
          <p className="mt-1 text-sm text-muted">
            {money(income)} in · {money(expense)} out
          </p>
        </div>
        <div className="flex items-center gap-1 pt-1">
          <Button variant="ghost" size="sm" className="rounded-full" onClick={onShowMonth}>
            Month
          </Button>
          <Button variant="ghost" size="icon" aria-label="Previous year" onClick={onPrev}>
            <ChevronLeft className="size-5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Next year"
            disabled={!canGoForward}
            onClick={onNext}
          >
            <ChevronRight className="size-5" />
          </Button>
        </div>
      </header>

      {list}
    </div>
  );
}
