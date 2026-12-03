import { useEffect, useState } from "react";

type Expense = {
  id: string;
  description: string;
  amount: number;
  paidBy: string;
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

function loadGroups(): Group[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((g) => ({
      ...g,
      expenses: Array.isArray(g.expenses) ? g.expenses : [],
    }));
  } catch {
    return [];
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
  const [expenseDesc, setExpenseDesc] = useState("");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expensePaidBy, setExpensePaidBy] = useState("");
  const [expenseError, setExpenseError] = useState("");

  useEffect(() => {
    setGroups(loadGroups());
  }, []);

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

  function addExpense() {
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
    const expense: Expense = {
      id: Date.now().toString(),
      description: expenseDesc.trim(),
      amount,
      paidBy: expensePaidBy,
      createdAt: new Date().toLocaleDateString(),
    };
    const next = groups.map((g) =>
      g.id === openGroup.id
        ? { ...g, expenses: [expense, ...g.expenses] }
        : g,
    );
    saveGroups(next);
    setExpenseDesc("");
    setExpenseAmount("");
    setExpensePaidBy("");
    setExpenseError("");
  }

  if (openGroup) {
    const total = openGroup.expenses.reduce((sum, e) => sum + e.amount, 0);
    const shareEach = (amount: number) =>
      amount / openGroup.members.length;
    return (
      <main className="mx-auto w-full max-w-2xl px-4 py-6">
        <button
          type="button"
          className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
          onClick={() => setOpenGroupId(null)}
        >
          Back to groups
        </button>

        <header className="mt-4">
          <h1 className="text-3xl font-bold text-slate-900">
            {openGroup.name}
          </h1>
          <p className="mt-1 text-slate-600">
            {openGroup.members.join(", ")}
          </p>
          <p className="mt-1 text-slate-600">
            Total spent so far: {money(total)}
          </p>
        </header>

        <section className="mt-6 rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="text-lg font-semibold text-slate-900">
            Add an expense
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            The amount is split equally between all{" "}
            {openGroup.members.length} members.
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

          {expenseError && (
            <p className="mt-3 text-sm text-red-700" role="alert">
              {expenseError}
            </p>
          )}

          <button
            type="button"
            className="mt-4 w-full rounded-md bg-blue-600 px-4 py-2 font-medium text-white"
            onClick={addExpense}
          >
            Add expense
          </button>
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
                    <h3 className="font-semibold text-slate-900">
                      {e.description}
                    </h3>
                    <span className="font-semibold text-slate-900">
                      {money(e.amount)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">
                    Paid by {e.paidBy} on {e.createdAt}
                  </p>
                  <p className="mt-1 text-sm text-slate-700">
                    {money(shareEach(e.amount))} each, split between{" "}
                    {openGroup.members.length} members
                  </p>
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
          Make a group, add the people in it, and split expenses equally.
        </p>
      </header>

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
            className="w-full rounded-md border border-slate-300 px-3 py-2"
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
            className="rounded-md bg-violet-600 px-4 py-2 font-medium text-white"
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
                  className="rounded-full px-2 py-1 text-slate-600"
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
                  <h3 className="font-semibold text-slate-900">{g.name}</h3>
                  <p className="mt-1 text-sm text-slate-600">
                    {g.members.length} members, {g.createdAt}
                  </p>
                  <p className="mt-2 text-sm text-slate-700">
                    {g.members.join(", ")}
                  </p>
                  <p className="mt-1 text-sm text-slate-700">
                    {g.expenses.length} expenses, total {money(total)}
                  </p>
                  <button
                    type="button"
                    className="mt-3 rounded-md bg-violet-600 px-4 py-2 text-sm font-medium text-white"
                    onClick={() => setOpenGroupId(g.id)}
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
