import { useMemo, useState } from "react";
import { format } from "date-fns";
import { GroupedList } from "@/components/grouped-list";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { isInvestmentCategory } from "@/lib/finance/categories";
import type { Transaction } from "@/lib/finance/types";
import { useSettings } from "@/lib/ledger/use-settings";
import { parseISODate } from "@/lib/money";

export function savingsTotal(transactions: Transaction[]) {
  return transactions.reduce(
    (sum, tx) =>
      tx.type === "expense" && isInvestmentCategory(tx.categoryId) ? sum + tx.amount : sum,
    0,
  );
}

export function SavingsView({
  transactions,
  onOpen,
}: {
  transactions: Transaction[];
  onOpen: (id: string) => void;
}) {
  const { format: money } = useSettings();
  const [where, setWhere] = useState<string | null>(null);
  const saved = useMemo(() => {
    const rows = transactions.filter(
      (tx) => tx.type === "expense" && isInvestmentCategory(tx.categoryId),
    );
    const groups = new Map<string, { label: string; amount: number; items: Transaction[] }>();
    const months = new Map<string, number>();
    for (const tx of rows) {
      const label = tx.note.trim() || "Investments";
      const key = label.toLowerCase();
      const group = groups.get(key) ?? { label, amount: 0, items: [] };
      group.amount += tx.amount;
      group.items.push(tx);
      groups.set(key, group);
      const month = tx.date.slice(0, 7);
      months.set(month, (months.get(month) ?? 0) + tx.amount);
    }
    return {
      count: rows.length,
      total: rows.reduce((sum, tx) => sum + tx.amount, 0),
      where: [...groups.values()].sort((a, b) => b.amount - a.amount),
      months: [...months.entries()].sort((a, b) => b[0].localeCompare(a[0])),
    };
  }, [transactions]);
  const openGroup = saved.where.find((group) => group.label === where) ?? null;

  if (saved.count === 0) {
    return (
      <p className="rounded-2xl bg-surface px-4 py-8 text-center text-sm text-muted shadow-card">
        Nothing set aside yet. An expense in Investments adds up here, across every month.
      </p>
    );
  }

  return (
    <>
      <p className="px-1 text-xs text-muted">
        {saved.count} {saved.count === 1 ? "entry" : "entries"} across every month
      </p>
      <section className="rounded-2xl bg-surface p-4 shadow-card">
        <h2 className="mb-3 text-sm font-medium text-fg">Where</h2>
        <ul className="flex flex-col gap-3">
          {saved.where.map((group) => {
            const pct = Math.round((group.amount / saved.total) * 100);
            return (
              <li key={group.label}>
                <button
                  type="button"
                  onClick={() => setWhere(group.label)}
                  className="w-full rounded-xl py-1 text-left"
                >
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-sm text-fg">{group.label}</span>
                    <span className="shrink-0 text-xs tabular-nums text-invest">
                      {money(group.amount)} · {pct}%
                    </span>
                  </span>
                  <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-raised">
                    <span
                      className="block h-full rounded-full bg-invest"
                      style={{ width: `${Math.max((group.amount / saved.where[0]!.amount) * 100, 4)}%` }}
                    />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      <section className="rounded-2xl bg-surface p-4 shadow-card">
        <h2 className="mb-3 text-sm font-medium text-fg">By month</h2>
        <ul className="flex flex-col gap-2">
          {saved.months.map(([month, amount]) => (
            <li key={month} className="flex items-baseline justify-between gap-3 text-sm">
              <span className="text-fg">{format(parseISODate(`${month}-01`), "MMMM yyyy")}</span>
              <span className="tabular-nums text-invest">{money(amount)}</span>
            </li>
          ))}
        </ul>
      </section>
      <Drawer open={openGroup !== null} onOpenChange={(next) => { if (!next) setWhere(null); }}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>{openGroup?.label}</DrawerTitle>
            <DrawerDescription>
              {openGroup
                ? `${money(openGroup.amount)} · ${openGroup.items.length} ${openGroup.items.length === 1 ? "entry" : "entries"}`
                : ""}
            </DrawerDescription>
          </DrawerHeader>
          <DrawerBody>
            {openGroup ? (
              <GroupedList
                items={[...openGroup.items].sort(
                  (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
                )}
                onOpen={onOpen}
              />
            ) : null}
          </DrawerBody>
        </DrawerContent>
      </Drawer>
    </>
  );
}
