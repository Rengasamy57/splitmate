# SplitMate, Smart Expense Splitter

I am building this app to split shared expenses with friends and see who owes whom. It is a small React app that saves everything in the browser, so there is no login and no backend.

Day 1 does one thing: create a group with a name and the people in it. Groups are saved in LocalStorage, so they stay after a refresh. Day 2 adds expenses: open a group, add an expense with a description, amount and who paid, and see it split equally between all members, with the expense list and total spent. Day 3 adds custom split: pick Equal or Custom when adding an expense, type each person's share, and the shares must add up to the total. Day 4 adds totals per person: for each member, how much they paid, how much their share is, and whether they get money back, owe money, or are settled up. Day 5 adds who owes whom: the fewest payments that settle the group up, for example "B pays A Rs 200". Day 6 adds edit and delete for expenses: fix a wrong amount or payer, or remove an expense, and the totals and who-owes-whom update at once. Deleting asks first, so a wrong tap does not wipe an expense. Day 7 splits the app into three screens: Groups, Group detail, and Summary. Group detail holds the expense form and the expense list; Summary holds the totals per person and who owes whom. A group with no expenses yet shows an empty state on the Summary screen with a button to add an expense, and a group that cannot be found shows an error screen with a way back to the groups list. If the saved groups cannot be read, the groups screen says so instead of showing a silent empty list. Day 8 is the responsive mobile check and anti-slop pass: long group, member and expense names wrap instead of overflowing on a narrow phone screen, the expense amount stays on its own side of the row, the member-name input can shrink next to the Add button, and the small remove button on a member chip is a full 44px tap target. The layout was already mobile-first (single column, full-width buttons, 44px minimum tap height, viewport meta), and the check found no gradients, glass, fake stats or dead buttons. Day 9 tested the settlement math with 10 sample cases and fixed one real bug: an equal split that does not divide evenly, like Rs 100 between 3 people, used to leave 1 paisa unsettled (the payer was shown Rs 66.67 back but the payments only added up to Rs 66.66). Shares and settlements are now worked out in paise, so Rs 100 between 3 people settles as Rs 33.34 + Rs 33.33 + Rs 33.33 and every case settles to exactly zero. The 10 cases cover a 2-person split, a 3-person dinner, everyone already even, a custom split, the Rs 100 and Rs 10 rounding cases, a 2-expense group, a mixed 4-person group, a custom split with a zero share, and totals updating correctly after deleting an expense. Day 10 finishes the project: this README, screenshots of the three screens, setup instructions, and a final build check. The build passes and the settlement tests still pass 10/10.

## Screenshots

The three screens, with a sample Goa trip group of three friends. Dinner Rs 900 paid by Arun and Taxi Rs 300 paid by Divya, Rs 1200 in total. The summary shows Arun gets back Rs 500, Bala owes Rs 400 and Divya owes Rs 100.

![Groups screen](screenshots/groups.png)

![Group detail screen](screenshots/group-detail.png)

![Summary screen](screenshots/summary.png)

## How to run

You need Node.js 18 or newer and npm.

1. Clone the repo:
   `git clone https://github.com/Rengasamy57/splitmate.git`
2. Go into the app folder:
   `cd splitmate/app`
3. Install the packages:
   `npm install`
4. Start it:
   `npm run dev`
5. Open the link it prints, usually http://localhost:5173

To make a production build, run `npm run build`. To check the settlement math, run `node settlement-tests.cjs` from the repo root, it runs 10 sample cases.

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
- Custom split: choose Equal or Custom per expense, type each person's share, and the shares must add up to the total before it saves
- Totals per person: each member's total paid, total share, and whether they get money back, owe money, or are settled up
- Who owes whom: the fewest payments that settle the group up, worked out from the per-person balances, with a settled-up message when no payments are needed
- Edit and delete expenses: change the description, amount, payer or shares of an expense, or delete it after a confirm step, and totals and who-owes-whom update at once
- Three screens: Groups, Group detail (add/edit expenses and the expense list), and Summary (totals per person and who owes whom)
- Empty states: a group with no expenses shows what to do next on the Summary screen, and a group with no groups yet shows how to create one
- Error states: a group that cannot be found shows an error screen with a button back to groups, and saved groups that cannot be read show a warning on the groups screen

## What comes next

Day 6: edit and delete expenses — done. Day 7: three screens with empty and error states — done. Day 8: responsive mobile check and anti-slop pass — done. Day 9: settlement tests, 10 cases pass, 1-paisa rounding bug fixed — done. Day 10: README, screenshots, setup instructions, final build verify — done. The project is finished. Next project is Warrantly, starting 12 Dec 2026.
