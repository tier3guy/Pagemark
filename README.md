# Pagemark

An SSC CGL practice desk built with Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, Magic UI, Framer Motion and Hugeicons Free. The interface uses locally hosted Geist, a Hugeicons book mark and vector dot patterns.

## Run locally

Use Node.js 24 LTS and npm. The project also targets Node 22.18 or later. No account, database provisioning or API keys are needed for guest practice.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Run the following in the project root for tests and production.

```sh
npm test
npm run check
npm run build
npm start
```

The preparation script runs before testing, development and building. For a type check on a fresh clone, run the tests first. Run the npm scripts instead of calling the Next CLI directly. If you switch build modes, stop the dev process and clear the previous .next and out directories before rebuilding. Deploy only the new output.

## Practise

- **Find a topic** opens with the slash key or the search control. Search by subject, chapter or topic, then select a result to set up a focused round.
- **By topic** starts with all four core subjects. Clear the selection and open the topics control on any subject to build a focused set. Use the search box to narrow the list, then select visible topics. You can combine selections across subjects.
- **Random mix** rotates all eligible subjects and their subtopics. A round draws without replacement and shortens to the number of available questions. More options filters difficulty, format and previous attempts.
- **Daily challenge** draws ten core questions for the device's local calendar day. It gives ten minutes and shows answers after submission.
- **Timer** uses an absolute deadline, including time away from the tab. Resume an unfinished round from the practice page. An expired round submits on reopening. Untimed rounds have no deadline. Time taken includes time away.
- **Assessment** offers feedback after each question or after the round. The default awards two points for a correct answer. Optional negative marking subtracts half a point per wrong answer. Skips score zero. Accuracy excludes skips. This is a study scoring rule, not an official exam simulator.
- **Answers** use the source key. Numerical comparisons accept equivalent plain decimals and fractions in the requested units. Enter 25 or 25% for 25 percent. Enter exact fractions where needed. Short answers use normalised text matching. Use the manual correction option for equivalent wording or algebra. These adjustments change history and accuracy.
- **Review** includes flags, mistakes, retries, bookmarks and subject accuracy. A later correct attempt clears a mistake. Progress highlights low-accuracy topics for targeted revision. The app retains the last 100 rounds. The Export progress control produces a JSON snapshot. There is no import control.
- **Study notes** searches notes, chapters and glossary terms. Each note has further reading. A topic with exercises links back to session setup. The resource index links to original publishers.

## Configuration

Copy .env.example to .env.local only when changing the defaults. Rebuild after changing flags. Only the exact value true enables a feature. Do not expose secrets with a NEXT_PUBLIC_ prefix.

| Setting | Default | Effect |
| --- | --- | --- |
| NEXT_PUBLIC_CLERK_ENABLED | false | Enables optional Clerk sign-in, account menu, sign-out and per-user SQLite sync |
| NEXT_PUBLIC_PAYMENTS_ENABLED | false | Enables a voluntary support dialog with a UPI QR, UPI intent link, hosted Razorpay link or both |

### Storage and accounts

With Clerk off, the build produces a static site in out. Each browser keeps practice data in IndexedDB. Clearing site data removes local records. The private hosted preview uses this mode.

With Clerk on, provide NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY from the same Clerk application. Configure its allowed host. Run the Node build on a single server with a writable persistent volume. Set PAGEMARK_SQLITE_PATH to an absolute path on the volume. The default is .local/progress.sqlite. A static file host cannot run account sync. See [Clerk for Next.js](https://clerk.com/docs/quickstarts/nextjs).

Signing in is optional. Guest and account profiles stay separate. The progress API authenticates with Clerk and scopes reads and writes to that identity. SQLite creates its schema at first use and uses optimistic revision checks. If a newer account version exists, export the local copy before choosing to use account data. Use one active tab per profile. Cached progress remains on the device after sign-out. Use a private browser on shared computers. Synced progress is self-reported. Avoid using this app for proctored testing.

### Payments in India

The payment option supports voluntary one-time contributions. Practice stays free. Set NEXT_PUBLIC_UPI_ID and NEXT_PUBLIC_UPI_NAME to an approved merchant address and display name to render a local QR and mobile UPI link. No external QR service is used. Optionally set NEXT_PUBLIC_RAZORPAY_LINK to an existing hosted payment page or short link. Customers choose the amount in their payment app or on the hosted page. Confirm receipt through the provider. No PIN or card data enters Pagemark. There is no automated settlement verification, subscription or paid entitlement. Check [provider fees](https://razorpay.com/pricing/) and test your account and UPI apps before public use.

## Data and attribution
 
The private book collection was imported from the supplied SSC_CGL_Question_Bank.json. Run node --max-old-space-size=4096 scripts/import-bank.mjs PATH_TO_JSON to regenerate data/catalog.json and public/qbank. The 21,525 keyed records include 3,025 OCR entries available only by explicit opt-in. Unresolved keys are excluded. Dated SSC CGL records span 2019–2025. These are practice sets grouped by date and may combine shifts. Keep this deployment and the corresponding source private. Before any public or commercial release, remove or license the book content. Lucent is searchable reference text. The other collection supplies the General Awareness exercises.


data/master.json contains the original English research snapshot, dated 25 December 2026. It includes the source index, rights, per-question attribution and coverage limitations. The additional collection has 1,072 sourced practice exercises in 89 of 334 subtopics, 334 notes and 646 resource records. There are no authenticated SSC previous-year papers. Most exercises are numerical or short-answer. Content and difficulty labels are editorial. Some publisher links have not been directly verified.

scripts/prepare.mjs validates the bank, then emits a smaller client dataset and the appropriate account entry points. Update the master file using its existing schema and stable IDs. Update the snapshot counts in tests when expanding the bank. The app bundles answer keys for self-assessment.

The source archive is intended for personal study. Keep the original attribution, licence URLs and revision evidence with any permitted adaptations. The data has mixed rights. The 34 noncommercial questions are excluded from payment-enabled client builds. The source master still contains them. Do not publish the master as a public asset or assume payment filtering clears every right. Review all source terms, including share-alike obligations and local public-domain status before redistribution. The app does not include linked textbooks or publisher PDFs.

The shadcn/ui and Magic UI components were adapted from their public registries. See NOTICES.txt for their MIT notices and public/fonts for the font licences.
