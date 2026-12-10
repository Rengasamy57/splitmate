import { useEffect, useState } from "react";

type Expense = {
  id: string;
  description: string;
  amount: number;
  paidBy: string;
  splitMode: "equal" | "custom";
  shares: Record<string, number>;
  createdAt: string;
};

type Group = {
  id: string;
  name: string;
  members: string[];
  createdAt: string;
  expenses: Expense[];
};

const STORAGE_KEY = "splitmate-groups-v1";

type Screen = "groups" | "detail" | "summary";

function loadGroups(): { groups: Group[]; broken: boolean } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { groups: [], broken: false };
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return { groups: [], broken: true };
    return {
      groups: parsed.map((g) => ({
        ...g,
        expenses: Array.isArray(g.expenses)
          ? g.expenses.map((e: Partial<Expense>) => ({
              ...e,
              splitMode: e.splitMode === "custom" ? "custom" : "equal",
              shares:
                e.shares && typeof e.shares === "object" ? e.shares : {},
            }))
          : [],
      })),
      broken: false,
    };
  } catch {
    return { groups: [], broken: true };
  }
}

function money(n: number): string {
  return `₹${n.toFixed(2)}`;
}

export default function App() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [groupName, setGroupName] = useState("");
  const [memberName, setMemberName] = useState("");
  const [members, setMembers] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [openGroupId, setOpenGroupId] = useState<string | null>(null);
  const [screen, setScreen] = useState<Screen>("groups");
  const [storageError, setStorageError] = useState(false);
  const [expenseDesc, setExpenseDesc] = useState("");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expensePaidBy, setExpensePaidBy] = useState("");
  const [expenseError, setExpenseError] = useState("");
  const [splitMode, setSplitMode] = useState<"equal" | "custom">("equal");
  const [customShares, setCustomShares] = useState<Record<string, string>>(
    {},
  );
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(
    null,
  );

  useEffect(() => {
    const loaded = loadGroups();
    setGroups(loaded.groups);
    setStorageError(loaded.broken);
  }, []);

  function openGroupDetail(group: Group) {
    setOpenGroupId(group.id);
    setScreen("detail");
  }

  function backToGroups() {
    setOpenGroupId(null);
    setScreen("groups");
  }

  function saveGroups(next: Group[]) {
    setGroups(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  function addMember() {
    const name = memberName.trim();
    if (!name) {
      setError("Type a member name first.");
      return;
    }
    if (members.includes(name)) {
      setError("That member is already in the list.");
      return;
    }
    setMembers([...members, name]);
    setMemberName("");
    setError("");
  }

  function removeMember(name: string) {
    setMembers(members.filter((m) => m !== name));
  }

  function createGroup() {
    if (!groupName.trim()) {
      setError("Type a group name first.");
      return;
    }
    if (members.length < 2) {
      setError("Add at least 2 members to a group.");
      return;
    }
    const group: Group = {
      id: Date.now().toString(),
      name: groupName.trim(),
      members,
      createdAt: new Date().toLocaleDateString(),
      expenses: [],
    };
    saveGroups([group, ...groups]);
    setGroupName("");
    setMembers([]);
    setMemberName("");
    setError("");
  }

  const openGroup = groups.find((g) => g.id === openGroupId) || null;

  function pickSplitMode(mode: "equal" | "custom") {
    setSplitMode(mode);
    if (mode === "custom" && openGroup) {
      const amount = Number(expenseAmount);
      const next: Record<string, string> = {};
      const count = openGroup.members.length;
      if (expenseAmount && !Number.isNaN(amount) && amount > 0 && count > 0) {
        const each = Math.round((amount / count) * 100) / 100;
        let assigned = 0;
        openGroup.members.forEach((m, i) => {
          if (i === count - 1) {
            next[m] = (Math.round((amount - assigned) * 100) / 100).toFixed(2);
          } else {
            next[m] = each.toFixed(2);
            assigned += each;
          }
        });
      } else {
        openGroup.members.forEach((m) => {
          next[m] = "";
        });
      }
      setCustomShares(next);
    }
  }

  function customSharesTotal(): number {
    return Object.values(customShares).reduce(
      (sum, v) => sum + (Number(v) || 0),
      0,
    );
  }

  function saveExpense() {
    if (!openGroup) return;
    const amount = Number(expenseAmount);
    if (!expenseDesc.trim()) {
      setExpenseError("Type what the money was spent on.");
      return;
    }
    if (!expenseAmount || Number.isNaN(amount) || amount <= 0) {
      setExpenseError("Type an amount more than 0.");
      return;
    }
    if (!expensePaidBy) {
      setExpenseError("Pick who paid.");
      return;
    }
    let shares: Record<string, number> = {};
    if (splitMode === "custom") {
      for (const m of openGroup.members) {
        const raw = customShares[m];
        const value = Number(raw);
        if (raw === undefined || raw === "" || Number.isNaN(value)) {
          setExpenseError(`Type a share amount for ${m}.`);
          return;
        }
        if (value < 0) {
          setExpenseError("Shares cannot be less than 0.");
          return;
        }
        shares[m] = Math.round(value * 100) / 100;
      }
      const total = Object.values(shares).reduce((sum, v) => sum + v, 0);
      if (Math.abs(total - amount) > 0.01) {
        setExpenseError(
          `Shares add up to ${money(total)}, but the amount is ${money(amount)}. Fix the shares so they add up to the amount.`,
        );
        return;
      }
    }
    const next = groups.map((g) => {
      if (g.id !== openGroup.id) return g;
      if (editingExpenseId) {
        return {
          ...g,
          expenses: g.expenses.map((e) =>
            e.id === editingExpenseId
              ? {
                  ...e,
                  description: expenseDesc.trim(),
                  amount,
                  paidBy: expensePaidBy,
                  splitMode,
                  shares,
                }
              : e,
          ),
        };
      }
      const expense: Expense = {
        id: Date.now().toString(),
        description: expenseDesc.trim(),
        amount,
        paidBy: expensePaidBy,
        splitMode,
        shares,
        createdAt: new Date().toLocaleDateString(),
      };
      return { ...g, expenses: [expense, ...g.expenses] };
    });
    saveGroups(next);
    setExpenseDesc("");
    setExpenseAmount("");
    setExpensePaidBy("");
    setSplitMode("equal");
    setCustomShares({});
    setEditingExpenseId(null);
    setExpenseError("");
  }

  function startEditExpense(expense: Expense) {
    if (!openGroup) return;
    setEditingExpenseId(expense.id);
    setExpenseDesc(expense.description);
    setExpenseAmount(String(expense.amount));
    setExpensePaidBy(expense.paidBy);
    setSplitMode(expense.splitMode);
    if (expense.splitMode === "custom") {
      const next: Record<string, string> = {};
      openGroup.members.forEach((m) => {
        next[m] = (expense.shares[m] ?? 0).toFixed(2);
      });
      setCustomShares(next);
    } else {
      setCustomShares({});
    }
    setExpenseError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setEditingExpenseId(null);
    setExpenseDesc("");
    setExpenseAmount("");
    setExpensePaidBy("");
    setSplitMode("equal");
    setCustomShares({});
    setExpenseError("");
  }

  function deleteExpense(expense: Expense) {
    if (!openGroup) return;
    if (
      !window.confirm(
        `Delete "${expense.description}" (${money(expense.amount)})? This cannot be undone.`,
      )
    ) {
      return;
    }
    const next = groups.map((g) =>
      g.id === openGroup.id
        ? { ...g, expenses: g.expenses.filter((e) => e.id !== expense.id) }
        : g,
    );
    saveGroups(next);
    if (editingExpenseId === expense.id) {
      cancelEdit();
    }
  }

  if (screen !== "groups" && !openGroup) {
    return (
      <main className="mx-auto w-full max-w-2xl px-4 py-6">
        <h1 className="break-words text-3xl font-bold text-slate-900">
          This group could not be found
        </h1>
        <p className="mt-2 rounded-lg border border-slate-200 bg-white p-4 text-slate-600">
          It may have been deleted, or the saved groups could not be read.
          Your other groups are still on the groups screen.
        </p>
        <button
          type="button"
          className="mt-4 rounded-md bg-blue-600 px-4 py-2 font-medium text-white"
          onClick={backToGroups}
        >
          Back to groups
        </button>
      </main>
    );
  }

  if (openGroup) {
    const total = openGroup.expenses.reduce((sum, e) => sum + e.amount, 0);
    const shareEach = (amount: number) =>
      amount / openGroup.members.length;
    const totals = openGroup.members.map((m, memberIndex) => {
      const paid = openGroup.expenses
        .filter((e) => e.paidBy === m)
        .reduce((sum, e) => sum + e.amount, 0);
      // Work in paise so shares always add up to the exact amount.
      // An equal split of Rs 100 between 3 people is 33.34 + 33.33 + 33.33,
      // not 33.33 each, or 1 paisa would be left unsettled.
      const memberCount = openGroup.members.length;
      const sharePaise = openGroup.expenses.reduce((sum, e) => {
        if (e.splitMode === "custom") {
          return sum + Math.round((e.shares[m] ?? 0) * 100);
        }
        const paise = Math.round(e.amount * 100);
        const base = Math.floor(paise / memberCount);
        const extra = paise % memberCount;
        return (
          sum + base + (memberIndex >= memberCount - extra ? 1 : 0)
        );
      }, 0);
      const share = sharePaise / 100;
      return {
        member: m,
        paid: Math.round(paid * 100) / 100,
        share,
        balance: Math.round((paid - share) * 100) / 100,
      };
    });
    const settlements = (() => {
      type Owed = { name: string; amount: number }; // amount in paise
      const debtors: Owed[] = totals
        .filter((t) => Math.round(t.balance * 100) < 0)
        .map((t) => ({ name: t.member, amount: -Math.round(t.balance * 100) }))
        .sort((a, b) => b.amount - a.amount);
      const creditors: Owed[] = totals
        .filter((t) => Math.round(t.balance * 100) > 0)
        .map((t) => ({ name: t.member, amount: Math.round(t.balance * 100) }))
        .sort((a, b) => b.amount - a.amount);
      const result: { from: string; to: string; amount: number }[] = [];
      let i = 0;
      let j = 0;
      while (i < debtors.length && j < creditors.length) {
        const amount = Math.min(debtors[i].amount, creditors[j].amount);
        result.push({
          from: debtors[i].name,
          to: creditors[j].name,
          amount: amount / 100,
        });
        debtors[i].amount -= amount;
        creditors[j].amount -= amount;
        if (debtors[i].amount === 0) i += 1;
        if (creditors[j].amount === 0) j += 1;
      }
      return result;
    })();
    if (screen === "summary") {
      return (
        <main className="mx-auto w-full max-w-2xl px-4 py-6">
          <button
            type="button"
            className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
            onClick={() => setScreen("detail")}
          >
            Back to group
          </button>

          <header className="mt-4">
            <h1 className="break-words text-3xl font-bold text-slate-900">
              {openGroup.name} summary
            </h1>
            <p className="mt-1 break-words text-slate-600">
              {openGroup.members.join(", ")}
            </p>
            <p className="mt-1 text-slate-600">
              Total spent so far: {money(total)}
            </p>
          </header>

          <section className="mt-6">
            <h2 className="text-lg font-semibold text-slate-900">
              Totals per person
            </h2>
            {openGroup.expenses.length === 0 ? (
              <p className="mt-2 rounded-lg border border-slate-200 bg-white p-4 text-slate-600">
                No expenses yet, so there is nothing to total up. Add an
                expense on the group screen and the totals will show here.
              </p>
            ) : (
              <ul className="mt-3 space-y-3">
                {totals.map((t) => (
                  <li
                    key={t.member}
                    className="rounded-lg border border-slate-200 bg-white p-4"
                  >
                    <h3 className="break-words font-semibold text-slate-900">
                      {t.member}
                    </h3>
                    <p className="mt-1 text-sm text-slate-700">
                      Paid {money(t.paid)} · Share {money(t.share)}
                    </p>
                    <p className="mt-1 text-sm text-slate-700">
                      {Math.abs(t.balance) < 0.01
                        ? "Settled up."
                        : t.balance > 0
                          ? `Gets back ${money(t.balance)}`
                          : `Owes ${money(Math.abs(t.balance))}`}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="mt-6">
            <h2 className="text-lg font-semibold text-slate-900">
              Who owes whom
            </h2>
            {openGroup.expenses.length === 0 ? (
              <p className="mt-2 rounded-lg border border-slate-200 bg-white p-4 text-slate-600">
                No expenses yet, so there is nothing to settle. Add an
                expense on the group screen and the settlement will show
                here.
              </p>
            ) : settlements.length === 0 ? (
              <p className="mt-2 rounded-lg border border-slate-200 bg-white p-4 text-slate-600">
                Everyone is settled up. No payments needed.
              </p>
            ) : (
              <>
                <p className="mt-2 text-sm text-slate-600">
                  {settlements.length}{" "}
                  {settlements.length === 1 ? "payment" : "payments"} to
                  settle up. After these, everyone is even.
                </p>
                <ul className="mt-3 space-y-3">
                  {settlements.map((s, index) => (
                    <li
                      key={`${s.from}-${s.to}-${index}`}
                      className="rounded-lg border border-slate-200 bg-white p-4 break-words text-slate-900"
                    >
                      <span className="font-semibold">{s.from}</span> pays{" "}
                      <span className="font-semibold">{s.to}</span>{" "}
                      <span className="font-semibold">{money(s.amount)}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>

          {openGroup.expenses.length === 0 && (
            <button
              type="button"
              className="mt-6 w-full rounded-md bg-blue-600 px-4 py-2 font-medium text-white"
              onClick={() => setScreen("detail")}
            >
              Add an expense
            </button>
          )}
          <button
            type="button"
            className="mt-2 w-full rounded-md border border-slate-300 bg-white px-4 py-2 font-medium text-slate-700"
            onClick={backToGroups}
          >
            Back to groups
          </button>
        </main>
      );
    }
    return (
      <main className="mx-auto w-full max-w-2xl px-4 py-6">
        <button
          type="button"
          className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
          onClick={backToGroups}
        >
          Back to groups
        </button>

        <header className="mt-4">
          <h1 className="break-words text-3xl font-bold text-slate-900">
            {openGroup.name}
          </h1>
          <p className="mt-1 break-words text-slate-600">
            {openGroup.members.join(", ")}
          </p>
          <p className="mt-1 text-slate-600">
            Total spent so far: {money(total)}
          </p>
          <button
            type="button"
            className="mt-3 rounded-md bg-violet-600 px-4 py-2 text-sm font-medium text-white"
            onClick={() => setScreen("summary")}
          >
            View summary
          </button>
        </header>

        <section className="mt-6 rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="text-lg font-semibold text-slate-900">
            {editingExpenseId ? "Edit expense" : "Add an expense"}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Split it equally between all {openGroup.members.length} members,
            or pick Custom to set each person&apos;s share.
          </p>

          <label
            className="mt-4 block text-sm font-medium text-slate-700"
            htmlFor="expense-desc"
          >
            What was it for
          </label>
          <input
            id="expense-desc"
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
            type="text"
            placeholder="Dinner"
            value={expenseDesc}
            onChange={(e) => setExpenseDesc(e.target.value)}
          />

          <label
            className="mt-4 block text-sm font-medium text-slate-700"
            htmlFor="expense-amount"
          >
            Amount (Rs)
          </label>
          <input
            id="expense-amount"
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
            type="number"
            min="0"
            placeholder="600"
            value={expenseAmount}
            onChange={(e) => setExpenseAmount(e.target.value)}
          />

          <label
            className="mt-4 block text-sm font-medium text-slate-700"
            htmlFor="expense-paid-by"
          >
            Paid by
          </label>
          <select
            id="expense-paid-by"
            className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2"
            value={expensePaidBy}
            onChange={(e) => setExpensePaidBy(e.target.value)}
          >
            <option value="">Pick a member</option>
            {openGroup.members.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <fieldset className="mt-4">
            <legend className="text-sm font-medium text-slate-700">
              How to split
            </legend>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                aria-pressed={splitMode === "equal"}
                className={`rounded-md border px-4 py-2 text-sm font-medium ${
                  splitMode === "equal"
                    ? "border-blue-600 bg-blue-600 text-white"
                    : "border-slate-300 bg-white text-slate-700"
                }`}
                onClick={() => pickSplitMode("equal")}
              >
                Equal
              </button>
              <button
                type="button"
                aria-pressed={splitMode === "custom"}
                className={`rounded-md border px-4 py-2 text-sm font-medium ${
                  splitMode === "custom"
                    ? "border-blue-600 bg-blue-600 text-white"
                    : "border-slate-300 bg-white text-slate-700"
                }`}
                onClick={() => pickSplitMode("custom")}
              >
                Custom
              </button>
            </div>
          </fieldset>

          {splitMode === "custom" && (
            <div className="mt-4">
              <p className="text-sm font-medium text-slate-700">
                Each person&apos;s share
              </p>
              <p className="mt-1 text-sm text-slate-600">
                Shares add up to {money(customSharesTotal())}
                {expenseAmount && !Number.isNaN(Number(expenseAmount))
                  ? ` of ${money(Number(expenseAmount))}`
                  : ""}
                . They must add up to the full amount.
              </p>
              <ul className="mt-3 space-y-3">
                {openGroup.members.map((m) => (
                  <li key={m}>
                    <label
                      className="block text-sm text-slate-700"
                      htmlFor={`share-${m}`}
                    >
                      {m}
                    </label>
                    <input
                      id={`share-${m}`}
                      className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="0"
                      value={customShares[m] ?? ""}
                      onChange={(e) =>
                        setCustomShares({ ...customShares, [m]: e.target.value })
                      }
                    />
                  </li>
                ))}
              </ul>
            </div>
          )}

          {expenseError && (
            <p className="mt-3 text-sm text-red-700" role="alert">
              {expenseError}
            </p>
          )}

          <button
            type="button"
            className="mt-4 w-full rounded-md bg-blue-600 px-4 py-2 font-medium text-white"
            onClick={saveExpense}
          >
            {editingExpenseId ? "Save changes" : "Add expense"}
          </button>
          {editingExpenseId && (
            <button
              type="button"
              className="mt-2 w-full rounded-md border border-slate-300 bg-white px-4 py-2 font-medium text-slate-700"
              onClick={cancelEdit}
            >
              Cancel edit
            </button>
          )}
        </section>

        <section className="mt-6">
          <h2 className="text-lg font-semibold text-slate-900">Expenses</h2>
          {openGroup.expenses.length === 0 ? (
            <p className="mt-2 rounded-lg border border-slate-200 bg-white p-4 text-slate-600">
              No expenses yet. Add the first one above.
            </p>
          ) : (
            <ul className="mt-3 space-y-3">
              {openGroup.expenses.map((e) => (
                <li
                  key={e.id}
                  className="rounded-lg border border-slate-200 bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="min-w-0 flex-1 break-words font-semibold text-slate-900">
                      {e.description}
                    </h3>
                    <span className="shrink-0 font-semibold text-slate-900">
                      {money(e.amount)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">
                    Paid by {e.paidBy} on {e.createdAt}
                  </p>
                  {e.splitMode === "custom" ? (
                    <p className="mt-1 break-words text-sm text-slate-700">
                      Custom split:{" "}
                      {openGroup.members
                        .map((m) => `${m} ${money(e.shares[m] ?? 0)}`)
                        .join(", ")}
                    </p>
                  ) : (
                    <p className="mt-1 text-sm text-slate-700">
                      {Math.round(e.amount * 100) % openGroup.members.length ===
                      0
                        ? `${money(shareEach(e.amount))} each, split between ${openGroup.members.length} members`
                        : `Split equally between ${openGroup.members.length} members`}
                    </p>
                  )}
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
                      onClick={() => startEditExpense(e)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="rounded-md border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-700"
                      onClick={() => deleteExpense(e)}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-6">
      <header>
        <h1 className="text-3xl font-bold text-slate-900">SplitMate</h1>
        <p className="mt-1 text-slate-600">
          Make a group, add the people in it, and split expenses equally
          or set each person&apos;s share.
        </p>
      </header>

      {storageError && (
        <p className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          The saved groups could not be read, so the list is starting
          empty. Create a group again to start fresh.
        </p>
      )}

      <section className="mt-6 rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="text-lg font-semibold text-slate-900">
          Create a group
        </h2>

        <label className="mt-4 block text-sm font-medium text-slate-700" htmlFor="group-name">
          Group name
        </label>
        <input
          id="group-name"
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
          type="text"
          placeholder="Goa trip"
          value={groupName}
          onChange={(e) => setGroupName(e.target.value)}
        />

        <label className="mt-4 block text-sm font-medium text-slate-700" htmlFor="member-name">
          Member name
        </label>
        <div className="mt-1 flex gap-2">
          <input
            id="member-name"
            className="w-full min-w-0 rounded-md border border-slate-300 px-3 py-2"
            type="text"
            placeholder="Ravi"
            value={memberName}
            onChange={(e) => setMemberName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") addMember();
            }}
          />
          <button
            type="button"
            className="shrink-0 rounded-md bg-violet-600 px-4 py-2 font-medium text-white"
            onClick={addMember}
          >
            Add
          </button>
        </div>

        {members.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2">
            {members.map((m) => (
              <li
                key={m}
                className="flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-sm text-slate-800"
              >
                {m}
                <button
                  type="button"
                  aria-label={`Remove ${m}`}
                  className="flex min-h-11 min-w-11 items-center justify-center rounded-full px-2 py-1 text-slate-600"
                  onClick={() => removeMember(m)}
                >
                  x
                </button>
              </li>
            ))}
          </ul>
        )}

        {error && (
          <p className="mt-3 text-sm text-red-700" role="alert">
            {error}
          </p>
        )}

        <button
          type="button"
          className="mt-4 w-full rounded-md bg-blue-600 px-4 py-2 font-medium text-white"
          onClick={createGroup}
        >
          Create group
        </button>
      </section>

      <section className="mt-6">
        <h2 className="text-lg font-semibold text-slate-900">Your groups</h2>
        {groups.length === 0 ? (
          <p className="mt-2 rounded-lg border border-slate-200 bg-white p-4 text-slate-600">
            No groups yet. Create your first group above.
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {groups.map((g) => {
              const total = g.expenses.reduce((sum, e) => sum + e.amount, 0);
              return (
                <li
                  key={g.id}
                  className="rounded-lg border border-slate-200 bg-white p-4"
                >
                  <h3 className="break-words font-semibold text-slate-900">{g.name}</h3>
                  <p className="mt-1 text-sm text-slate-600">
                    {g.members.length} members, {g.createdAt}
                  </p>
                  <p className="mt-2 break-words text-sm text-slate-700">
                    {g.members.join(", ")}
                  </p>
                  <p className="mt-1 text-sm text-slate-700">
                    {g.expenses.length} expenses, total {money(total)}
                  </p>
                  <button
                    type="button"
                    className="mt-3 rounded-md bg-violet-600 px-4 py-2 text-sm font-medium text-white"
                    onClick={() => openGroupDetail(g)}
                  >
                    Open group
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
