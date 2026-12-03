# SplitMate, Smart Expense Splitter

I am building this app to split shared expenses with friends and see who owes whom. It is a small React app that saves everything in the browser, so there is no login and no backend.

Day 1 does one thing: create a group with a name and the people in it. Groups are saved in LocalStorage, so they stay after a refresh. Day 2 adds expenses: open a group, add an expense with a description, amount and who paid, and see it split equally between all members, with the expense list and total spent.

## How to run

1. Go into the app folder:
   `cd app`
2. Install the packages:
   `npm install`
3. Start it:
   `npm run dev`
4. Open the link it prints, usually http://localhost:5173

To make a production build, run `npm run build`.

## Tech used

React, Vite, TypeScript, Tailwind CSS, LocalStorage.

## What is in it now

- Create a group with a name and at least 2 members
- Member names are checked for empty and duplicate entries
- Group list with member names, date, expense count and total spent
- Open a group to add an expense: description, amount, who paid
- Each expense is split equally between all members, with the share shown
- Expense list with paid-by, date and per-person share
- Empty state when there are no groups or no expenses yet
- Amounts must be more than 0, and the payer must be a group member

## What comes next

Day 3: custom split. Then totals, who owes whom, settlement, and edit and delete.
