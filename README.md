# Aqua Flow

Aqua Flow is an Android water-purifier store with a web admin panel and a scheduled Instagram workflow. Customers can shop and book service. Approved dealers get wholesale pricing. The admin panel handles dealer applications, orders and service assignments.

[Admin panel](https://aquaflow-c504d-admin.vercel.app) · [Android test evidence](evidence/android/README.md) · [Assignment checklist](CHECKLIST.md) · [n8n runbook](automation/RUNBOOK.md)

## Verified status

- Firebase Auth, Firestore rules and the 50-product catalog were verified. Customer, dealer and admin role checks passed on the hosted release.
- [Android push](evidence/android/17-fcm-test.png), [email](evidence/email-confirmation.md) and [SMS](evidence/sms-confirmation.md) each passed a standalone delivery test. Native Razorpay checkout is on hold. Order-triggered delivery and paid-order synchronization still need verification.
- One [approved Instagram post](evidence/instagram-submission.md) was published by a timer. The [daily workflow tests](evidence/n8n-timer.md) used simulated providers. Recurring publishing is disabled. The last live Meta API check was blocked.

## Run locally

Use Node 24.12 or newer within major 24, npm, a Java runtime compatible with Gradle 8.11.1 and the Firebase emulator, Android platform 35 and Android build tools. Tested with Node 24.24.0 and JDK 23.0.1. Set JAVA_HOME and ANDROID_HOME. The repository uses a lockfile and legacy npm peer resolution.

1. Run `npm ci` on a fresh checkout. For configured integrations, copy `.env.example` to `.env.local` and follow [the configuration guide](DEPLOYMENT.md). Keep credentials, Android Firebase registration and private operator files out of Git.
2. Run `npm run dev` for the store and `npm run dev -- --mode admin --port 5174` in another terminal for admin. A build without client settings shows a clearly labeled demo catalog and disables sign-in.
3. Run `npm test`, `npm run test:rules` and `npm run test:browser` separately. The browser suite starts temporary clients, API, Auth and Firestore, creates synthetic users and products, then exercises customer, dealer and admin together. It needs Chrome or Edge, or CHROME_PATH. Keep ports 5173, 5174, 8787, 8080 and 9099 available. Local screenshots stay under ignored tmp.
4. For the configured demo, see [deployment](DEPLOYMENT.md). Run `npm run check:config` for a presence and project consistency check without printing values. Start the local API with `npm run api`. The mobile build needs a reachable HTTPS origin for privileged actions.
5. Run `npm run android` for type checking, both Vite builds, bundle checks and native synchronization. From `android/` run `.\gradlew.bat :app:assembleDebug`. The debug APK is at `android/app/build/outputs/apk/debug/app-debug.apk`.
6. Run `npm run social` to see today's selection offline. Publishing is separately gated. Do not enable external actions during emulator checks.
7. Run `npm run check:firebase` for the read-only live Auth configuration and anonymous Firestore denial checks. These do not sign in, seed data or deploy rules.

## Interview guide

Start with the [development report](DEVELOPMENT_REPORT.md) or its [printable PDF](Aqua_Flow_Development_Report.pdf) for the assignment checklist, test evidence and remaining work.

| Question | Where to look |
| --- | --- |
| What must the evaluator see? | [Requirements and priorities](SRS.md) |
| Which decisions protect prices, payments and private data? | [Architecture and trust boundaries](ARCHITECTURE.md) |
| What code exists, what changed and why? | [Feature records and milestone log](DEVELOPMENT_LOG.md) |
| What did we actually verify? | [Test cases and results](TESTING.md) |
| What must be configured, recorded and submitted? | [Integration and submission checklist](DEPLOYMENT.md) |

## Reading the status

- **Planned** means the design exists and no implementation is claimed.
- **Implemented** requires working source paths and an explanation of how they connect. Verification is tracked separately.
- **Tested** requires a recorded check with its environment, scope and actual pass or fail result. A passing unit test alone does not establish device or hosted behavior.
- **Pending** identifies a specific remaining dependency, correction or verification step.

At each milestone, update changed features in the log, replace proposals with verified source paths where applicable, record test outcomes and regressions, and revise setup or deployment steps that changed. Keep secrets, personal data and raw credentials out of documentation and evidence.
