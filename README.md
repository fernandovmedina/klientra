<div align="center">
  <img src="public/icon-192.png" alt="Klientra logo" width="120" height="120">
  <h1>Klientra</h1>
  <p>Keep track of what your clients owe you, from your phone and without internet.</p>
</div>

<p align="center">
  <img src="assets/screenshot-home.png" alt="Client list with the remaining balance of each client" width="240">
  <img src="assets/screenshot-new-client.png" alt="Form to add a client with an optional deposit" width="240">
  <img src="assets/screenshot-payment.png" alt="Form to register a payment, showing the new balance" width="240">
</p>

## What it is

Klientra is a small app for people who sell on credit and collect in installments. It replaces the notebook: you write down who owes you and how much, record each payment, and the app does the subtraction.

It is a progressive web app (PWA). You open it once in the browser, add it to the home screen, and from then on it behaves like an installed app. The interface is in Spanish and amounts are in Mexican pesos.

## Goal

Answer one question at a glance: **who still owes me, and how much?**

Three ideas guide every decision:

- **It works without a connection.** Sales and payments happen where there may be no signal, so no feature depends on the network.
- **It is light.** It should open quickly and use little storage, data and battery on any phone.
- **It is simple.** One screen, one button to add clients, and one tap to record a payment.

## What you can do

- **See every client** with their remaining balance, plus the total you have left to collect. Clients who still owe appear first, in alphabetical order.
- **Add a client** with the `+` button in the bottom bar: name, total owed and an optional deposit.
- **Record a payment** by tapping a client. The new balance is shown as you type, and a payment can never exceed what is owed.
- **Add new debt** when you sell to the same person again, whether or not they have finished paying.
- **Recognize settled clients**, marked "Liquidado" at the end of the list.

## Current limits

- **There is no backup or sync.** Data exists only on the phone where it was entered. Losing the phone, clearing the browser data or, on some systems, removing the app deletes it.
- Clients and payments cannot be edited or deleted yet.
- The app stores the date of each payment but does not show a history.
- New debt is added to the client's total, without its own date.

## Install it on a phone

The app must be published on a site with HTTPS (see [Deployment](#deployment)).

1. Open the address once with an internet connection.
2. On Android, open the Chrome menu and choose the option to install the app or add it to the home screen. On iPhone, open it in Safari, tap Share, then "Add to Home Screen".
3. Open it from the new icon while still online, to make sure it is ready to work offline.

On iPhone, add clients only after installing: the installed app may not share its data with Safari.

---

## Technical overview

| Area | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router), exported as a static site |
| Interface | React 19 and Tailwind CSS 4 |
| Language | TypeScript |
| Storage | IndexedDB, without a wrapper library |
| Offline | Custom service worker generated after each build |
| Tests | Playwright |

There is no server, API, account or analytics. After the files are downloaded, everything runs on the phone.

### How data is stored

Data lives in **IndexedDB**, the database built into the browser. The alternatives were worse for this case:

- **JSON in `localStorage`** rewrites all the data on every change, blocks the interface while doing it and is limited to about 5 MB.
- **SQLite** has to be compiled to WebAssembly and downloaded with the app, which would weigh more than the app itself.

The `klientra` database has a single store, `clients`, with one record per client:

```ts
type Client = {
  id: number; // assigned by IndexedDB
  name: string;
  total: number; // everything the client has owed, in cents
  payments: { amount: number; at: number }[]; // cents and timestamp
  createdAt: number;
};
```

- **The balance is never stored.** It is always `total` minus the sum of `payments`, so the two cannot disagree.
- **Amounts are whole cents.** This avoids decimal rounding errors such as `0.1 + 0.2`.
- **Each change is one transaction.** The client is read, checked and written together, so two quick changes cannot overwrite each other or leave a negative balance.
- **A change counts as saved only when its transaction completes.** Until then the form stays open, and it shows an error if saving fails.
- **Persistent storage is requested** after adding a client, so the system is less likely to delete the data when space runs low. The browser decides whether to grant it.

### How it works offline

After `next build`, `scripts/build-sw.mjs` lists the files the app needs and writes `out/sw.js` with that list and a version based on their contents.

1. On the first visit, the service worker downloads and caches every file on the list.
2. From then on, the app loads from that cache, with or without a connection.
3. When a new version is published, it is downloaded in the background and takes over after the app is fully closed. Saved clients are not affected.

The service worker runs only in production builds, not in `pnpm dev`.

### Project structure

```text
app/                  Page, layout, styles, manifest and icons
assets/               Original logo and README images (not published)
components/           Client list, modals and form fields
lib/db.ts             Data model and IndexedDB access
lib/money.ts          Parsing and formatting of amounts
public/               Home screen icons
scripts/              Service worker template and generator
tests/                Playwright tests
.github/workflows/    Continuous integration
```

## Development

You need Node.js 26 (the version used in CI) and pnpm. The tests also need Google Chrome.

```bash
pnpm install
pnpm dev
```

| Command | What it does |
| --- | --- |
| `pnpm dev` | Starts the development server |
| `pnpm lint` | Checks the code with ESLint |
| `pnpm build` | Checks types and generates the site in `out/` |
| `pnpm test` | Tests the built site; run `pnpm build` first |
| `pnpm start` | Serves `out/` locally to try the final version |

The tests cover amount parsing, adding clients, payments, new debt and offline use. For the offline test, the server is actually shut down before the app is reloaded.

### Branches

1. Work happens on `develop`.
2. Merging into `testing` and pushing runs lint, the build and the tests on GitHub Actions.
3. If they pass, a pull request from `testing` to `main` is opened. If one is already open, it receives the new commits.

Merging into `main` is always a manual decision.

## Deployment

```bash
pnpm build
```

Upload the contents of `out/` to any static host, with two conditions:

- **HTTPS is required.** Browsers do not allow service workers without it.
- **Serve it from the root of the domain**, not from a subfolder such as `example.com/klientra/`.

Keep the same address once people are using the app. Browsers tie the data to the domain, so on a new one the app would start empty.
