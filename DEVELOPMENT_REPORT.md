# Aqua Flow development report

**Califnco Software Developer, Round 1** · 19 December 2026 · [Current checklist](CHECKLIST.md) · [Earlier printable snapshot, 12:43 IST](Aqua_Flow_Development_Report.pdf)

**Status — hosted admin login, live Firestore catalog and one verified scheduled Instagram post.** A signed Android debug APK and separate admin build exist. The customer, dealer and administrator workflows ran together in Chrome against Firebase emulators. The payment provider was simulated. All three demo identities passed live role checks. The [physical Android run](evidence/android/README.md) verified registration, both roles, service and order status synchronization and push registration. The recipient confirmed the [standalone email](evidence/email-confirmation.md). TextBee reported [one standalone SMS delivered](evidence/sms-confirmation.md). The recording, native checkout, push receipt and order-linked alerts remain outstanding. Razorpay is on hold.

**Most urgent dependencies** — Cloud Firestore rules and catalog are live. Prioritize notification provider setup, a fresh applicant for recording and the final demonstration. Server credentials are configured and tested. The [Instagram submission evidence](evidence/instagram-submission.md) records the single approved post. Daily publishing remains disabled.

The working cutoff is **19 December at approximately 22:08 IST**. That estimate uses the user's original remaining time. The invitation receipt time has not been independently verified. The assignment allows 72 hours from receipt.

## What was accomplished

- **Android store** — React and TypeScript packaged with Capacitor. The catalog contains ten products in each of five categories. Five original AI-generated image sheets provide a matching product view for each of the 50 SKUs.
- **Dealer workflow** — Separate login, application, approval and rejection. All 50 wholesale prices were positive and below retail in the emulator. The approved dealer could place a simulated bulk order and see a separate history.
- **Admin and services** — The local panel displayed both buyers' orders, processed a status change and assigned a service request. Owner views updated automatically. A customer was denied access to the admin screen and API.
- **Order integrity** — The checkout screen handled simulated cancellation, decline and delayed capture without creating duplicate orders. The API calculates amounts in integer paise from protected prices. It checks Razorpay's signature, order, captured amount and currency. Two concurrent verification requests created one order in the emulator.
- **Build and configuration** — Both Firebase client registrations match. The configured APK has verified v1 and v2 signatures. Its 12 bundled web files matched the mobile output byte for byte. The phone installation and installed APK digest were verified.

**Example from the local demonstration.** One Pearl Wall RO cost the customer ₹11,990. The approved dealer paid a simulated ₹9,592 per unit, so ten units totaled ₹95,920. Both orders appeared in the local admin panel. Each buyer saw only their own order. The screenshots in the printable report show these test sessions.

## Progress against the assignment

Weights come from the original three-page Califnco brief. They describe evaluation priorities. No score or completion percentage has been assigned.

| Criterion | Points | Implementation and evidence | What remains |
| --- | ---: | --- | --- |
| Customer, dealer and admin | 30 | Sign-in, profile, cart, dealer decisions, bulk pricing, order histories, service desk and listener updates passed local workflow checks. | Live Android, hosted admin and Firestore status updates passed with temporary QA records. Show the same paid test order ID on all three views after checkout resumes. |
| UI and relevant imagery | 15 | 50 catalog cards, search, details and five decoded photo sheets. Chrome checks at 360 and 390 px. | All 50 Android detail transitions matched the cards. Frame pacing, per-image visual review and recovery still need attention. |
| Architecture and code | 10 | Separate clients, shared validation, protected API and rules. TypeScript, formatting and bundle checks passed. | Verify a clean checkout and reproducible setup. Git has no commits or remote at this snapshot. |
| Firebase Auth, Firestore and FCM | 8 | Auth metadata matched. Eight local rules tests passed. Rules deployed and 100 cloud catalog records verified. Native registration code exists. | Live sign-in, role restrictions and FCM registration passed. FCM validation passed. USB disconnected before receipt testing. |
| Razorpay test checkout | 5 | Android bridge and server verification implemented. Simulated success, cancellation, decline, delayed capture, tampering and duplicate callbacks tested. | Configure test keys on the deployed HTTPS API. Verify success, decline, cancellation and retry on Android. Reconcile any uncertain payment before another attempt. |
| Map and delivery address | 4 | Leaflet map, manual pin, typed address and validation implemented. Pin selection passed in Chrome. | Confirm tiles, attribution, changed pin, address persistence and checkout on the phone. |
| Email and SMS | 3 | Recipient confirmed both exact messages. TextBee verified a single SIM 1 delivery. Production secrets configured. | Verify order-linked delivery after the hold. Automatic failed-channel retry is unimplemented. |
| Scheduled daily Instagram workflow | 10 | Genuine n8n timer initiated the [single public post](https://www.instagram.com/p/DhFsxmFoGf9/). [Two accelerated automatic runs](evidence/n8n-timer.md) passed with fixtures. Daily 09:00 IST confirmed. | Recurring publishing disabled. Meta currently blocks API checks. Unattended live operation remains unverified. |
| AI-generated post image | 8 | Live Workers AI generation, reference-guided correction to one tap, signed upload and approved JPEG verified against the public post. | Automatic image accuracy across SKUs remains unverified. |
| AI caption and hashtags | 7 | Live Llama caption shortened by one sentence for approval. Exact approved text and three hashtags verified through Meta and signed-out Chrome. | Generation during a scheduled run remains untested. |
| **Base evaluation** | **100** | **75 app and admin points, 25 automation points** | **Final grading belongs to the evaluator.** |

**Deferred bonuses** — WhatsApp Status automation (+10) and app polish (+5 for features such as zoom, dark mode, referrals and animations). No bonus completion claimed. Live provider quotas and zero incremental cost still need confirmation.

## Verification and limitations

| Evidence | Result | Scope |
| --- | --- | --- |
| Unit and simulated-provider tests | 37/37 passed | Historical M19 run. Two notification tests passed separately at M23, including a new routing case. Pricing, validation, signatures, alerts, automation and listener. |
| Firestore security rules | 8/8 passed | Isolated emulator rerun. Covers ownership, roles, wholesale access, protected writes, profiles and bookings. |
| Cross-client browser tests | Passed locally | Auth and Firestore emulators, real local API and simulated Razorpay responses. Repeated seed rejected without overwrite. |
| Production bundle checks | Passed locally | Both entry points and configured secret exclusions rechecked. Earlier offline Chrome smoke tests covered both login screens and preview shopping. |
| Firebase live checks | Partial | Auth configuration returned 200. Anonymous Firestore read returned 403. All 100 records matched before provisioning. Both Admin SDK environments passed. Three accounts passed signed-in checks. FCM validation returned 200. Receipt remains pending. |
| Android artifact | Installed and verified | Package `com.aquaflow.store`, version 1.0, minimum SDK 23, target 35. The API 33 phone installed after approval. The final cold launch took 959 ms. |

The [27 acceptance scenarios](TESTING.md) are tracked separately from the automated suites. The ledger currently records **9 local passes, 2 device passes, 1 live scheduled pass, 13 partial, 1 pending and 1 untested**. Some scenarios combine multiple device and provider checks. Passing unit and rules tests alone cannot establish full acceptance.

**Debug APK** · 12,361,992 bytes · SHA-256 `695af01c78e39e39bcd0893cb1b30fc900d9a70b05f407ca72368148a6ba743c`. Local path `android/app/build/outputs/apk/debug/app-debug.apk`. This artifact is ignored by Git. Includes the Vercel HTTPS origin. Android installation passed. Native checkout remains on hold.

## What to finish first

1. **Prepare recording accounts.** Keep the approved dealer. Use a fresh applicant for the recording. Do not repeat the live catalog seed.
2. **Prepare delivery.** Retain email and SMS evidence. Verify the push notification on the phone. Re-register after signing out. Keep payments on hold.
3. **Prove the customer and dealer flows.** Test actual Razorpay test-mode outcomes, inspect matching IDs without a refresh, verify owner histories, service status and all three alerts. Capture delivery evidence separately from provider acceptance.
4. **Show the existing post.** Use the [submission record](evidence/instagram-submission.md) to explain the scheduled publication and the separate inactive daily workflow. Do not replay the consumed authorization.
5. **Record and submit.** Target 2:40 with a 3:00 maximum. Show phone, admin and Firestore together, login, catalog, pin, test payment, the matching ID, alerts, dealer approval and bulk history, then the scheduled post. Hold each sync view for about five seconds. Keep sync continuous at normal speed. Verify viewer access to project and recording links signed out, then submit through the invitation form.

## Interview guide and implementation references

| Question to prepare for | Decision and trade-off | Key files |
| --- | --- | --- |
| Why separate wholesale data? | A retail document would expose hidden fields to readers. Separate protected records add a second read but enforce price privacy. | [Rules](firestore.rules), [pricing](src/store.ts), [catalog seed](scripts/seed-catalog.ts) |
| How do orders reach both screens? | A shared order document drives Firestore listeners. Owner queries limit buyer visibility. Client-side sorting suits the small demo and would need pagination at scale. | [Session and listeners](src/session.tsx), [history](src/records.tsx), [admin](src/admin.tsx) |
| What prevents a duplicate order? | The server verifies the stored order and payment, then writes the order and payment mapping in one transaction. A lost callback still needs reconciliation. | [Checkout](src/checkout.tsx), [payment service](server/payments.ts), [browser test](tests/browser.ts) |
| Why can Firebase client setup pass while deployment fails? | Public app registration identifies the project. Project management requires a separately authorized operator, and the server needs its own credentials. | [Client](src/firebase.ts), [API](server/handler.ts), [operator checks](scripts/firebase-catalog.mjs) |
| How does the daily run avoid duplicates? | A persistent date record guards a single host. An uncertain publish stops for review. Multiple hosts would require shared locking. | [Schedule](automation/n8n.json), [pipeline](automation/pipeline.ts), [tests](tests/social.test.ts) |

See [requirements](SRS.md), [architecture](ARCHITECTURE.md), [milestone history](DEVELOPMENT_LOG.md), [test cases](TESTING.md) and the [deployment and recording guide](DEPLOYMENT.md) for detailed evidence.
