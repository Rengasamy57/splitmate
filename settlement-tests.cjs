// Day 9 settlement test harness for SplitMate.
// Replicates the totals + settlements logic from app/src/App.tsx exactly
// (copied, not imported — App.tsx is a React component with inline logic).

function compute(members, expenses) {
  const totals = members.map((m, memberIndex) => {
    const paid = expenses
      .filter((e) => e.paidBy === m)
      .reduce((sum, e) => sum + e.amount, 0);
    const memberCount = members.length;
    const sharePaise = expenses.reduce((sum, e) => {
      if (e.splitMode === "custom") {
        return sum + Math.round((e.shares[m] ?? 0) * 100);
      }
      const paise = Math.round(e.amount * 100);
      const base = Math.floor(paise / memberCount);
      const extra = paise % memberCount;
      return sum + base + (memberIndex >= memberCount - extra ? 1 : 0);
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
    const debtors = totals
      .filter((t) => Math.round(t.balance * 100) < 0)
      .map((t) => ({ name: t.member, amount: -Math.round(t.balance * 100) }))
      .sort((a, b) => b.amount - a.amount);
    const creditors = totals
      .filter((t) => Math.round(t.balance * 100) > 0)
      .map((t) => ({ name: t.member, amount: Math.round(t.balance * 100) }))
      .sort((a, b) => b.amount - a.amount);
    const result = [];
    let i = 0;
    let j = 0;
    while (i < debtors.length && j < creditors.length) {
      const amount = Math.min(debtors[i].amount, creditors[j].amount);
      result.push({ from: debtors[i].name, to: creditors[j].name, amount: amount / 100 });
      debtors[i].amount -= amount;
      creditors[j].amount -= amount;
      if (debtors[i].amount === 0) i += 1;
      if (creditors[j].amount === 0) j += 1;
    }
    return result;
  })();
  return { totals, settlements };
}

function check(name, members, expenses, expectedSettlements) {
  const { totals, settlements } = compute(members, expenses);
  const got = settlements.map((s) => `${s.from} pays ${s.to} ${s.amount.toFixed(2)}`);
  const want = expectedSettlements;
  const pass = JSON.stringify(got) === JSON.stringify(want);
  // Invariant: applying settlements must zero every balance within 1 paisa,
  // and total paid in settlements must equal total owed.
  const after = {};
  totals.forEach((t) => (after[t.member] = Math.round(t.balance * 100) / 100));
  settlements.forEach((s) => {
    after[s.from] = Math.round((after[s.from] + s.amount) * 100) / 100;
    after[s.to] = Math.round((after[s.to] - s.amount) * 100) / 100;
  });
  const leftover = Object.entries(after).filter(([, v]) => Math.abs(v) > 0.005);
  const settled = leftover.length === 0;
  console.log(`${pass && settled ? "PASS" : "FAIL"} — ${name}`);
  console.log(`  balances: ${totals.map((t) => `${t.member} ${t.balance.toFixed(2)}`).join(", ")}`);
  console.log(`  settlements: ${got.join(" | ") || "(none)"}`);
  if (!pass) console.log(`  expected: ${want.join(" | ") || "(none)"}`);
  if (!settled) console.log(`  LEFTOVER after settlements: ${JSON.stringify(leftover)}`);
  return pass && settled;
}

let all = true;
all = check("1. Two people, A pays 600", ["A", "B"],
  [{ amount: 600, paidBy: "A", splitMode: "equal", shares: {} }],
  ["B pays A 300.00"]) && all;

all = check("2. Three people, A pays 900 dinner", ["A", "B", "C"],
  [{ amount: 900, paidBy: "A", splitMode: "equal", shares: {} }],
  ["B pays A 300.00", "C pays A 300.00"]) && all;

all = check("3. Everyone even, 300 each", ["A", "B", "C"],
  [
    { amount: 300, paidBy: "A", splitMode: "equal", shares: {} },
    { amount: 300, paidBy: "B", splitMode: "equal", shares: {} },
    { amount: 300, paidBy: "C", splitMode: "equal", shares: {} },
  ],
  []) && all;

all = check("4. Custom split, A pays 1000 (500/300/200)", ["A", "B", "C"],
  [{ amount: 1000, paidBy: "A", splitMode: "custom", shares: { A: 500, B: 300, C: 200 } }],
  ["B pays A 300.00", "C pays A 200.00"]) && all;

all = check("5. Rounding: 100 among 3, A paid", ["A", "B", "C"],
  [{ amount: 100, paidBy: "A", splitMode: "equal", shares: {} }],
  ["C pays A 33.34", "B pays A 33.33"]) && all;

all = check("6. Two expenses: A 600, B 300, C 0", ["A", "B", "C"],
  [
    { amount: 600, paidBy: "A", splitMode: "equal", shares: {} },
    { amount: 300, paidBy: "B", splitMode: "equal", shares: {} },
  ],
  ["C pays A 300.00"]) && all;

all = check("7. Four people mixed: A 1000, B 500, C 100, D 0", ["A", "B", "C", "D"],
  [
    { amount: 1000, paidBy: "A", splitMode: "equal", shares: {} },
    { amount: 500, paidBy: "B", splitMode: "equal", shares: {} },
    { amount: 100, paidBy: "C", splitMode: "equal", shares: {} },
  ],
  ["D pays A 400.00", "C pays A 200.00", "C pays B 100.00"]) && all;

all = check("8. Tiny: 10 among 3, A paid", ["A", "B", "C"],
  [{ amount: 10, paidBy: "A", splitMode: "equal", shares: {} }],
  ["C pays A 3.34", "B pays A 3.33"]) && all;

all = check("9. Custom split with zero share for C", ["A", "B", "C"],
  [{ amount: 400, paidBy: "A", splitMode: "custom", shares: { A: 200, B: 200, C: 0 } }],
  ["B pays A 200.00"]) && all;

// 10. Delete consistency: same as case 6, then delete B's 300 expense.
all = check("10. After deleting B's 300 expense (only A 600 left)", ["A", "B", "C"],
  [{ amount: 600, paidBy: "A", splitMode: "equal", shares: {} }],
  ["B pays A 200.00", "C pays A 200.00"]) && all;

console.log(all ? "\nALL CASES PASS" : "\nSOME CASES FAIL");
process.exit(all ? 0 : 1);
