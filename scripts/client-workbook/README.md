# Client fee estimator workbook

These scripts make **Pricing 2027 - Client Fee Estimator.xlsx**, the workbook clients fill in to estimate their fee.
The scripts take two things as input:

- the prices and formulas in the firm's **Pricing 2027 - Quote Calculator.xlsx**, which they read but never change
- the questions on the website's fee estimator, from `src/data/quoteQuestions.js`, so the workbook and the website ask the same things in the same words

Because the prices are read from the Quote Calculator, rebuilding is all the client workbook needs after a price change. Staff can also change a rate by hand on its hidden Calculation sheet, as the SOP explains. The next rebuild replaces the whole file, though, so a hand edit only lasts if the Quote Calculator has the same change.

## When to rebuild

Rebuild after any of these:

- A price, rate or minimum changes in the Quote Calculator workbook. Update `src/data/quoteCalculator.js` for the website too.
- The wording of a question changes in `src/data/quoteQuestions.js`.
- A line is added to or removed from the Quote Calculator. This also needs the matching change in `src/data/quoteCalculator.js` and in `src/components/quoteAnswers.js`. The build stops if the number of lines differs.
- The firm's phone number, email, address or booking link changes. These are set in `make-spec.mjs`, under `texts`.

## How to rebuild

You need Windows with Microsoft Excel installed, and Node.js. Close the client workbook in Excel first, then run this from the project folder:

```
powershell -ExecutionPolicy Bypass -File scripts\client-workbook\build.ps1
```

A good run ends with **ALL EXCEL CHECKS PASSED** and **Done**. It takes about two minutes.

The new file replaces the old one only when every check passes. If a check fails, the build stops, the old workbook stays as it was, and the work files are kept so you can see what went wrong.

Options:

| Option | Default | Use |
|---|---|---|
| `-Original` | `Pricing 2027 - Quote Calculator.xlsx` | The firm's workbook to read prices from, for example next year's file |
| `-Output` | `Pricing 2027 - Client Fee Estimator.xlsx` | Where to write the client workbook |
| `-Checks` | `300` | How many random answer sets to test, on top of the 8 named ones |
| `-KeepWork` | off | Keep the work folder, which holds the spec, the test answers and PDFs of both sheets for a visual check |

Example for a new year:

```
powershell -ExecutionPolicy Bypass -File scripts\client-workbook\build.ps1 -Original "Pricing 2028 - Quote Calculator.xlsx" -Output "Pricing 2028 - Client Fee Estimator.xlsx" -KeepWork
```

## What the checks cover

- All 552 formulas calculate without an error.
- All three sheets are protected, and the workbook structure is protected. The **Calculation** sheet is hidden.
- Exactly the 125 gold answer cells are unlocked. Typing over a question is blocked.
- For every test client, the answers are typed into Excel. The fee Excel shows must match the fee from a separate copy of the original workbook's formulas (`xlsx-reference.mjs`). The test clients include the Quote Calculator's own sample, which should come to $2,000.
- The original workbook is unchanged byte for byte.

## Files

| File | What it does |
|---|---|
| `build.ps1` | Runs the steps below in order, then copies the finished workbook into place |
| `make-spec.mjs` | Describes the workbook as JSON: rows, answer cells, dropdown lists, formulas, prices and wording |
| `build-excel.ps1` | Builds the workbook in Excel from that description: layout, colours, validation, grey-outs, protection and print setup |
| `make-scenarios.mjs` | Makes the test clients and works out each one's expected fee |
| `verify-excel.ps1` | Opens the new workbook in Excel and runs the checks above |
| `xlsx-reference.mjs` | Reads the original workbook's prices and repeats its formulas in JavaScript, separately from the website code, to give the expected fees |

The PowerShell files must stay plain ASCII, because Windows PowerShell 5.1 misreads other characters. All client-facing text comes from the JavaScript side.
