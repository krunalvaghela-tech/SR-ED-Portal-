# SR&ED Records Portal

A records portal for companies that claim Canada’s SR&ED tax credit, by KV WebDesign Inc.
It keeps the evidence a CRA reviewer asks for, filed as the work happens.

- **Projects**: goal, uncertainty, work done and results, matched to Form T661 lines 242, 244 and 246
- **Records**: dated when filed, then locked
- **Timesheets**: hours split by project each week and checked against payroll
- **Costs and grants**, and an **equipment register**
- **To do**, **Deadlines** and **Claim strength**: what is missing and when it is due
- **Claim package**: a worksheet in the order of Form T661
- **Binder**: one folder with a print-ready binder, spreadsheets and the uploaded files
- **Change history**: who added, changed or removed what

The portal organizes records. It does not decide whether work qualifies, and it never files a claim.

## Two modes

- **Sample company**: what you see while `config.js` has no Supabase details, or with `?demo=1`.
  Everything is made up and nothing is saved.
- **Live**: members sign in by email and their records are saved in Supabase.
  Follow `supabase/SETUP.md`, then `supabase/STRIPE.md` for memberships.

`config.js` is public. It only holds public values, never a secret key.

## Run it on a computer

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Publish

GitHub Pages serves the `main` branch from the root. When a file in `assets/` changes, raise the
`?v=` number in `index.html` so browsers fetch the new version.
