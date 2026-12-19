# Verification ledger

**18 December · Local verification.** Local passes apply to synthetic inputs, isolated Firebase emulators or stubbed HTTP as marked. Pending means the named live dependency is outstanding. Partial cases retain their missing steps. See the command log below.

## Verification order

1. Build Android and admin early. Once scripts exist, record exact clean install, lint, formatting, type-check, unit test and production build commands with exits. Review dependency warnings and staged files for credentials.
2. Use isolated data for logic tests and Firebase emulators for positive and negative rules checks. Exercise the server independently since Admin SDK requests bypass rules.
3. Test native bridges and alerts on Android with test credentials and consenting recipients. Label simulated provider cases explicitly. Repeat critical checks against the intended hosted demo.
4. Review changed files, regressions and unresolved risks. Run the final recording sequence on the same device and network as the demo.

## Acceptance cases

| ID | Feature and precondition | Steps | Expected observation | Actual | Status |
| --- | --- | --- | --- | --- | --- |
| T01 | Customer account exists | Try bad password, then sign in correctly. Edit profile, reopen and sign out. | Bad login denied. Own changes persist. Sign-out clears private views. | Invalid password showed error. Valid login, profile reload and sign-out with private view removal passed in emulators. | Pass (local) |
| T02 | Two buyers and an admin | As buyer A, request buyer B's profile, orders and bookings. Open admin URL and call admin API. Try a role edit. | Rules and API deny unauthorized operations. No private data leaks. | Customer denied admin UI and API. Owner isolation and protected writes passed rules tests. | Pass (local) |
| T03 | Pending dealer and admin | Try dealer login and wholesale read, then approve as admin. Sign in through dealer entry. | No early access. Approved dealer reads wholesale products. | Dealer applied and received live approval and lower price in Chrome. Pending reads denied in rules. | Pass (local) |
| T04 | Second pending applicant | Reject, retry dealer login, query wholesale and submit wholesale checkout directly. | Explicit rejection, no privileged read or purchase. | Rejection visible and protected prices denied. Rejected checkout covered in unit test. | Pass (local) |
| T05 | Seeded catalog on Android | Count unique active SKUs, review every thumbnail and detail image against its name and category. | At least 50 distinct items across five groups. All images realistic, relevant and loadable. | Phone displayed 50 matching cards and all 50 detail names and image positions, five decoded image sheets. Individual visual relevance review remains partial. | Partial |
| T06 | Small Android screen | Navigate list, details and back. Simulate loading, empty, failed image and network recovery. | Readable layout, usable controls, stable navigation and actionable errors. | 392px Android catalog, search, no results, detail and back passed without overflow. Frame pacing and fault recovery still need work. | Partial |
| T07 | Retail and approved accounts | Compare every SKU, add a bulk quantity and switch users. | Same selection. Each wholesale price is positive and lower. No dealer data persists in retail session. | 50/50 lower wholesale values and retail prices verified on Android. Switching accounts restored retail and separate histories. | Pass (device) |
| T08 | Fixture at 12,345 paise per item | Add twice, change to three units, remove, try checkout empty. | One line, 37,035 paise at quantity three, zero after removal. Empty checkout blocked. | 37,035 paise fixture, edit, removal and empty list validation passed. Two-unit browser total ₹23,980. | Pass (local) |
| T09 | Checkout API with test catalog | Send zero, negative, fractional, excessive or duplicate quantities, unknown SKU and falsified prices or role. | Reject invalid items and quantities. Caller cannot reduce price or claim a new role. | Input bounds, duplicate SKU, inactive products, client price tampering and rejected role covered by unit tests. | Pass (local) |
| T10 | Map available | Pin location, type address, edit pin, retry with invalid coordinates or blank address. Deny GPS. | Confirmed pin and text persist together. Invalid data blocked. Manual pin works without GPS. | Chrome placed a map pin. Unit checks rejected invalid coordinates and short text. Simulated checkout saved the address and numeric pin. Android loaded six tiles per checkout. Moving the pin preserved the text in both carts. No paid submission. | Partial |
| T11 | Authorized Razorpay test keys | Pay with test card, compare stored quote, provider record and receipt. | Same amount and INR currency. Exactly one paid order after verified capture. | Only mocked provider responses used. Native test payment not executed. | Pending |
| T12 | Test checkout open | Exercise cancellation and declined test payment separately, then retry. | No paid order on either failure. Cart retained and retry available. | Simulated cancellation and decline kept the cart and order count unchanged. Verification retry succeeded after delayed capture. Native test still pending. | Partial |
| T13 | Test payment fixture | Alter signature, owner, provider order, amount, currency or capture state one at a time. | No false success or paid record. Unconfirmed capture is recoverable. | Unit tests rejected altered signature, mismatches and uncaptured status. Wrong owner rejected in emulator transaction test. | Pass (local) |
| T14 | One checkout attempt | Double tap, replay callback concurrently and retry after dropped response. | Stable order ID, one payment mapping, no duplicate alert dispatch for confirmed channels. | Two concurrent fixture callbacks produced one order. Request key replay and stubbed alert deduplication passed. Native interruption and recovery pending. | Partial |
| T15 | Phone, live admin and Firestore open | Place a customer test order. Observe all three without refresh for about five seconds each. | Identical ID, items and total in all views. No reload or manual insert. | Matching ID and live admin update in emulators using simulated payment. Live QA status sync verified with two temporary processing records. Paid checkout and recording remain pending. | Partial |
| T16 | Approved dealer | Place bulk test order, reopen history and compare with admin. Change fixture price after purchase in isolated test. | Correct buyer and historical wholesale amount. Other customers cannot read order. | 10-unit dealer order and separate histories passed with simulated capture. Earlier wholesale total survived a fixture price change and reload. Android bulk cart and temporary history passed. Native purchase pending. | Partial |
| T17 | Paid order | Advance status in admin. Attempt backward or buyer-authored transition. | Valid change visible to owner. Invalid changes rejected. | Processing update and restrictions passed locally. Both live temporary records reached shipped, then were removed. | Pass (local) |
| T18 | Customer and service admin | Reject empty issue or past date. Submit valid booking, assign and resolve. | Single owner-linked request, live desk update and correct resulting status. | Physical booking and assignment synced live. Browser booking, assignment and resolution synced in emulators. Empty issue, past date and cross-owner write denied. | Pass (local) |
| T19 | Registered Android device | Allow notifications, background app and place test order. Check receipt. Repeat with permission denied. | Correct device receives push. Denial does not prevent checkout. | Live Android registration and owner binding passed after consent fix. Permission denial tested in emulator fixture. FCM validate_only returned 200. USB disconnected before delivery. Receipt pending. | Partial |
| T20 | Authorized demo inbox | Pay and inspect inbox for the order reference. | Matching email arrives. No private payment or address details exposed. | [One live standalone confirmation](evidence/email-confirmation.md) arrived with exact text, confirmed by the recipient. A checkout-triggered email remains untested. | Partial |
| T21 | Authorized phone and included SMS allowance | Trigger order alert and check receiving device. | Matching SMS actually received at zero incremental cost. | [TextBee reported delivery](evidence/sms-confirmation.md) for one standalone confirmation, SIM 1, one attempt. Recipient confirmed exact text. Owner confirmed carrier allowance. Hosted checkout dispatch remains untested. | Partial |
| T22 | Isolated provider failure | Simulate invalid token or provider outage. Retry failed alert. | Paid order survives. Failed channel identified. Successful channels untouched. | Stubbed failures isolated from accepted and disabled channels. Failed-channel retry not implemented. | Partial |
| T23 | AI and hosting access | Generate from a known SKU and fetch output anonymously. | Public, matching AI image and relevant AI caption with hashtags. No invented claims. | Midnight RO preview passed visual and delivery checks after a reference-guided edit. Llama caption and three hashtags verified live. Human correction was required. Scheduled end-to-end output remains untested. | Partial |
| T24 | Authorized Instagram test account, active schedule | Allow timed run without clicking execute. Compare run time, SKU, media ID and post. | One live matching post, daily trigger visible and past scheduled execution retained. | Date-specific Schedule Trigger initiated one real post. Execution row, receipt and public screenshot retained. Daily schedule remains inactive. See M14. | Pass (live scheduled) |
| T25 | Isolated automation state | Replay same day, simulate quota failure and publication timeout, then advance a day. | No duplicate post. Uncertain result flagged. Next day selects a product automatically. | Two genuine isolated timer executions passed with different simulated days. Both same-day replays were suppressed. Mocked timeout stopped repeat publication. Simulated quota exhaustion stopped before reservation. India date changed the SKU. Live scheduling remains off. Meta API access is blocked. See M26. | Partial |
| T26 | Candidate APK and Vercel URL | Install on clean device, launch away from development server, open admin in private browser. | App boots, hosted login reachable, restricted data requires admin identity. | Installed and launched on API 33 after retry. Live Firebase sign-in, hosted admin, customer and dealer restrictions passed. | Pass (device) |
| T27 | Final recording and links | Play full recording signed out. Open each intended viewer link. | All required scenes visible within 3 min, sync uninterrupted, no secrets, links usable. | No recording or submission links produced. | Not tested |

## Baseline diagnostics

These are development-environment observations only. See [milestone 0](DEVELOPMENT_LOG.md) for unresolved dependencies.

| Check on 18 December | Actual result | Outcome |
| --- | --- | --- |
| `git status --short --branch` before and after `git init -b main` | Initially outside a Git repository. Initialization succeeded after sandbox permission was granted. Empty main branch observed. | Resolved |
| `node --version`, `npm.cmd --version`, `git --version` | v22.19.0, 10.9.3, 2.51.0.windows.1 | Passed for tool discovery |
| JDK 23 binary with `-version`, Android SDK directory inspection | Initial sandboxed combined probe stalled and was stopped. Direct invocation reports Java 23.0.1. Installed platforms 37.0 and 37.1. Proposed platform 35 absent. | Build pending |
| Android platform-tools `adb.exe devices` | ADB started, no attached devices listed. | Device checks blocked |
| `docker version --format '{{.Server.Version}}'` | Could not connect to dockerDesktopLinuxEngine. | Docker workflow blocked |
| `git check-ignore -v` followed by `git check-ignore --quiet` per path | Seven initial matches. A further project-prefixed Firebase filename escaped the initial rule. After correction, 14 excluded paths and five includable paths matched expectations. | Failed then passed for sampled paths |
| Documentation check with inline Python using pathlib and regular expressions | Six Markdown files, 21 local links, consistent table column counts, no trailing spaces and all nine requirements mapped to 27 distinct unrun cases. | Passed |

## Execution log · 18 December 2026

| Command or check | Result and scope |
| --- | --- |
| `npm test` then direct Vitest rerun with the same three files | 20 passed initially. Added a failure isolation test for alerts. 21 passed on Node 24.24.0. No external payment or alert services used. |
| `npm run test:rules` and Firebase emulator rerun after upgrades | Six passed before and after Firebase dependency upgrades. Local demo-aquaflow only. |
| `npm run test:browser` and repeated emulator runs with Node 24 | First failed on invalid emulator credential option, then on an idle-network timeout. Corrected both. Final run passed invalid login, role denial, profile, service, approval, rejection, cart and both buyer histories. Payment HTTP was simulated. |
| `npm audit --omit=dev` | 12 initial findings. After Firebase 13.5.1 and Admin 14.7.0, zero reported runtime findings. Does not cover Gradle or all development tools. |
| `npm run social` | Offline date selection only. No network calls, image generation, schedule activation or publishing. |
| Prettier check, TypeScript and Vite | Formatting and type checks passed. Separate builds passed. A bundle assertion initially matched shared login text. Revised feature-specific checks passed. |
| `gradlew.bat :app:assembleDebug` | Initial distribution download timed out. Verified alternate binary by checksum and built successfully. Native Google Services resources were generated with the matching Android registration. |

See [development log](DEVELOPMENT_LOG.md) for root causes, paths, provider boundaries and remaining risks. Local screenshots and test artifacts are ignored. No live or device result is inferred from emulator behavior.

### Configured build · 18 December 2026, 07:38 IST

- `node scripts/check-config.mjs` matched all five web values, web app ID prefix, project ID, Android package and sender. The overall preflight remains incomplete because the HTTPS API origin, server credentials and test payment keys are absent. The file contents were not printed.
- `npm run android` passed after both client configurations were present. `node tests/production.mjs` ran with network access restricted to the local preview. The configured sign-in controls were enabled, admin had no preview, and mobile search, details, cart and clear passed at 360 px. No live login was attempted.
- `gradlew.bat :app:assembleDebug --offline` passed. `aapt dump badging` reported com.aquaflow.store, version 1.0, min SDK 23 and target 35. `apksigner verify --verbose` passed v1 and v2 signature checks. All 12 mobile output files in the archive matched the Vite output byte for byte. The archive contains all five photo sheets. ADB still listed zero devices. Gradle reported deprecated features that would need attention before a Gradle 9 upgrade.
- Debug APK at `android/app/build/outputs/apk/debug/app-debug.apk`, 12,361,834 bytes. SHA-256 `8c7609e21e6959237dbb6476141999a72d169a7a7b3cb108b018544a45d1bc63`. This fingerprint identifies only this build.
- Read-only live checks using the configured public web client key returned HTTP 200 from Firebase Auth project configuration. The numeric project number and authorized auth domain matched the Android and web settings. An unauthenticated Firestore read of `products/af-001` returned HTTP 403 PERMISSION_DENIED. This establishes that the anonymous request was denied. It cannot prove the document exists, the intended rules are deployed or a signed-in customer can read it. Firebase CLI reported zero signed-in accounts at preflight.

### Catalog release preflight · 18 December

- TypeScript and Prettier checks passed for the shared seed and CLI adapter. A local round-trip check serialized and decoded 100 unique Firestore paths with exact field equality.
- Repeated the isolated Auth and Firestore browser suite using the shared create-only seed. All 50 wholesale amounts were positive and below the corresponding retail amounts. Repeated seed rejected with ALREADY_EXISTS. The suite passed both buyer histories, approval, rejection, restricted admin access, profile reload, cart, map pin, service changes and duplicate fixture payments.
- Live CLI preflight was blocked by 403 responses from rules and database metadata for both signed-in accounts. The active rules, catalog state and cloud commit remain unverified. No live seed results are inferred from the local tests.

### M9 · Firebase CLI retest · 18 December 2026

| Read-only check against aquaflow-c504d | Previous account | Directory owner login |
| --- | --- | --- |
| `npm run catalog:cli -- inspect aquaflow-c504d` | Rules release list returned HTTP 403 | Read and backed up deny-all rules. Zero top-level collections. No products or wholesale collections. |
| `firebase firestore:databases:get --project aquaflow-c504d` | HTTP 403 | Returned the expected default database |

After switching, `firebase login:list` confirmed the owner and `firebase projects:list` returned the target as ACTIVE. Project IAM policy confirmed direct Owner membership. The permission test granted firebase.projects.get, firebaserules.releases.list/update, firebaserules.rulesets.create/get, datastore.databases.get and datastore.entities.create/get/list. No write was attempted. Client access, deployment and seeding remain separate checks.

### M10–M11 · T23 live preview · 18 December 2026

The first upload attempts returned 403 for missing create permission. After the permission change, `npm run social:retry` reused the cached JPEG and succeeded. A separate anonymous fetch compared each response with its local file. The generation guard rejected an existing original. The schedule was inactive, the publish setting empty and no daily run directory existed.

| Midnight RO evidence | Dimensions | Bytes | Anonymous retrieval |
| --- | --- | ---: | --- |
| Workers AI original | 1024 × 1024 | 312,760 | 200, exact match |
| Cloudinary transformed JPEG | 1080 × 1080 | 63,214 | 200, exact match |

### M12 · Approval draft and caption · 18 December 2026

- [Corrected image and final copy](evidence/midnight-ro-review.md). One tap observed. Anonymous download returned 200 and matched the corrected 1080 × 1080 JPEG byte for byte. The M11 asset is superseded for review.
- Three live Workers AI caption calls returned HTTP 200. Two plain prompts failed the original content checks due to additional notes. The chat request passed with 151 input tokens and 51 output tokens. Review retained the first sentence and all three hashtags. Cloudinary Free usage read 0.18/25 credits. See M12 in the development log for the assumptions behind the AI estimate.
- `node node_modules/vitest/vitest.mjs run tests/social.test.ts tests/api.test.ts tests/store.test.ts` passed 36 tests, including six new caption cases. `npm run build` passed type checking, both Vite builds and secret exclusion checks. No Instagram write or timed run.

### M13 · n8n integration · 18 December 2026

- Final rerun passed 37/37 tests in three suites and `tsc --noEmit`. The new local HTTP test verified 403 responses for missing authorization, wrong path and wrong method, a successful callback and a sanitized 503 on provider failure.
- n8n 2.49.9 validated the interval and produced `10 0 9 * * *` for the test node key in Asia/Kolkata. The seconds offset can vary by node key.
- `docker compose -f automation/compose.check.yaml run --rm --no-deps -T n8n-check` exited 0. The inactive workflow with a temporary manual entry point and header credential imported successfully. One authenticated POST reached the shared receiver. The anonymous request was refused. Networking outside the container was disabled.
- A manual CLI test does not establish scheduled execution. No live caption or image generation was triggered by n8n. No media creation or Instagram publication occurred.

### M14 · T24 live scheduled publication · 18 December 2026

- [Submission evidence](evidence/instagram-submission.md) includes a [sanitized execution record](evidence/instagram-execution.json) and [signed-out screenshot](evidence/instagram-public.png). Media ID `18157223473549355`. Workflow ID `AquaOnceMidRO006`. Execution 1, mode trigger, status success, one authenticated dispatch.
- Preflight and trigger-time reads both confirmed the intended owner, no existing media, both grants, publishing quota 0/100, the approved caption and an exact SHA-256 match for the Cloudinary JPEG. The one-time host script initially failed to parse before making requests. The missing line break was fixed before the scheduled time.
- The timer started at 17:28:00.067 IST. Meta recorded publication at 17:28:15. Exact caption readback passed. Anonymous HTTP returned 200 with owner and hashtags. Fresh signed-out Chrome displayed the image and matching copy. The final API read returned one media item with one exact match. No duplicate or retry.
- The one-time workflow was unpublished after success and its container exited. The daily workflow export remained inactive and both publishing and trigger settings were empty. No multi-day run was attempted.

### M15–M17 · Dry run, cloud and Android · 18 December 2026

| Check | Observed result |
| --- | --- |
| `docker compose -f automation/compose.check.yaml run --rm --no-deps -T n8n-check` | Passed after correcting the Node flag. Genuine n8n import and manual CLI execution. Confirmed daily 09:00 Asia/Kolkata, unauthenticated POST denied, one authenticated request. The real daily function completed a full fixture replay and suppressed a duplicate. No outbound network, model quota, cloud upload or Instagram request. |
| `npm test`, `npm run test:rules` | 37/37 and 6/6 passed. Firebase CLI warned a future release will need Java 25. |
| `npm run test:browser` | Passed catalog, access denial, profile reload, cart, map, service booking/assignment, dealer decisions and pricing, simulated payment callbacks, shared order/status and separate histories in emulators. |
| `firebase deploy --only firestore:rules --project aquaflow-c504d` | Successful rules-only release after snapshot. |
| `npm run catalog:cli -- seed aquaflow-c504d`, then `npm run catalog:cli -- verify aquaflow-c504d` | Live create-only commit accepted. Both comparisons matched 100/100 and deployed rules matched. Do not repeat the seed. |
| `node scripts/check-firebase.mjs` | Live Auth 200 matched and anonymous read 403 denied. |
| `npm run android`, `node tests/production.mjs`, `android/gradlew.bat :app:assembleDebug --offline` from the Android project | Both builds, bundle checks, native sync, browser smoke and APK assembly passed. 12/12 assets matched. APK size 12,361,841 bytes. SHA-256 `72f9c203c25ac7294b7da3a31d1c718bccc0309139d77e04bd3b0555d73bbf4b`. v1 and v2 verified. |
| `adb install` | Failed on the connected phone. Android returned INSTALL_FAILED_USER_RESTRICTED. No device checkout or push receipt inferred. |
| `node scripts/check-config.mjs` | Incomplete. Web and Android registration checks passed. Missing HTTPS API, server credential, test payment keys, demo buyer UID, email and SMS settings. Delivery off. |

### M18 · Pre-deployment checks · 18 December 2026

| Command | Result and scope |
| --- | --- |
| `npm run test:rules` | 8/8 passed in Firestore emulator, including protected server records and refusal of client role writes. |
| `npm run test:browser` | Chrome + Auth/Firestore emulators passed. Missing and invalid tokens, unauthorized role and order changes, unexpected origin, method rejection, no-store, invalid identifiers, removal of admin access and disabled account were checked. Both simulated buyer flows still passed. |
| `npm run build`, `npm test`, `node tests/production.mjs` | TypeScript, mobile/admin production builds, 37/37 unit tests and both local production smoke checks passed. |
| `node scripts/check-build.mjs`, `node tests/build-security.mjs` | Both clean trees passed. A dummy secret, key header and forbidden field in a temporary CSS file each caused a redacted failure. |
| `node scripts/check-firebase.mjs`, `node --import tsx scripts/firebase-catalog.mjs verify aquaflow-c504d` | Live Auth project 200, anonymous read 403, two collections, identical active rules and 100/100 catalog matches. |
| `node scripts/stage-admin.mjs` | 25 selected inputs after fixing the marker pattern. Vercel API showed Hobby and no trial. New demo project created. No hosted authorization or payment result inferred. |

### M19 · Hosted smoke and additional regressions · 18 December 2026

- `node tests/hosted.mjs https://aquaflow-c504d-admin.vercel.app` failed twice with GET 500. See M19 in [the log](DEVELOPMENT_LOG.md) for both causes. After the runtime fix deployment `dpl_CQaRMGGK9gU9rSHW4EzgGK7ojv27` passed. Chrome confirmed HTTP 200, the enabled sign-in form, no private view, frame denial, no-referrer and nosniff. The /api/status endpoint returned GET 405, POST 401 with the expected JSON and OPTIONS 204. All three included no-store and the expected Capacitor origin.
- `tsc --noEmit` and `npm run test:browser` passed on final rerun after fixing two test setup issues. The fixture order remained unchanged after an emulator price mutation. Sign-out, dealer-to-customer switch and service resolution passed. `npm run test:rules` passed 8/8 including empty issue denial. `npm test` passed 37/37 after the import change.
- No hosted account was created, modified or signed in. The hosted check sent no credentials, order identifiers, messages or payments. Do not count a signed-out rejection as live role authorization evidence.

### M20 · HTTPS Android candidate and browser payment recovery · 18 December 2026

- `npm run android` passed. Capacitor detected PushNotifications 7.0.7 and capacitor-razorpay 1.3.0. Gradle `:app:assembleDebug --offline` completed. Warnings included flatDir repositories and the SDK XML version. `apksigner verify --verbose` exited 0, v1 and v2 true. It reported META-INF entries outside JAR signing coverage.
- `android/app/build/outputs/apk/debug/app-debug.apk` contains 12,361,863 bytes. SHA-256 `96c301e4971bba1c17fe8a92659328bc475eafbc6a8d2ace66e7d467acdc363e`. Python ZipFile CRC and 12/12 mobile asset comparisons passed. The HTTPS origin was present. Additional public entries were cordova.js and cordova_plugins.js. The latest ADB query found no device or emulator. No native launch or delivery claim.
- `node tests/build-security.mjs` and `node tests/production.mjs` passed after adding the HTTPS origin. Prettier checked the eight changed test, build and configuration files. The expanded browser test was then reformatted. `tsc --noEmit` and `npm run test:browser` passed with the simulated bridge, real local API and emulators. No real order, Razorpay operation or alert was submitted. See M20 in [the interview log](DEVELOPMENT_LOG.md).
- `node scripts/check-config.mjs` reports matching registrations and HTTPS origin. Server identity, test payment keys, demo buyer UID, EmailJS and TextBee remain pending. Delivery is off.
- The source archive check initially rejected the literal private key header used in a negative test. The test now assembles that inert header at runtime. The build scanner still rejected all three synthetic leaks on rerun. No exclusion was added to the archive scanner.

### M21–M23 · Live Firebase and release checks · 19 December 2026

| Check | Actual result |
| --- | --- |
| `node scripts/check-admin.mjs` and hosted --hosted variant | Both passed Auth lookup and retail/wholesale reads. Vercel production deployment `dpl_HWqhZJVHqNyejpddTFd3u8fDscte` was READY. Verified production-only sensitive metadata and the hosted check's success line. |
| `npm run test:rules`, `node scripts/check-firebase.mjs`, `node --import tsx scripts/firebase-catalog.mjs verify aquaflow-c504d` | 8/8 emulator cases passed, live Auth 200 and anonymous Firestore denial 403, deployed rules matched and 100/100 product and wholesale records matched. This preceded the admin grant. |
| `npm run build`, `node tests/build-security.mjs`, `node tests/production.mjs`, `node tests/hosted.mjs https://aquaflow-c504d-admin.vercel.app` | Production builds, three negative scanner checks, two local Chrome smoke tests and hosted login/header checks passed. GET 405, POST 401, OPTIONS 204. |
| `node tests/live-roles.mjs` | All three signed in and out. Buyer and applicant received 403 for protected operations and wholesale. Admin opened Orders, read wholesale and reached 400 invalid-record validation. No order data changed. |
| `node tests/live-store.mjs` | Customer on 390 × 844 Chrome passed 50 retail names, prices and photo positions, five decoded sheets, af-001 detail, quantity two at ₹23,980 and cart clearing. Dealer application gate passed without a submission. No native Android execution inferred. |
| `tsc --noEmit`, `vitest run tests/api.test.ts -t alert`, Prettier | Type check and formatting passed. Both alert tests passed. Three payment-related cases skipped by filter. Simulated push, email and SMS each ran once for the authorized fixture despite overlapping callbacks. No messages or payments sent. |
| `python scripts/audit-release.py` plus separate hosted reads | Scanned source, 17 frontend files, 26 deployment inputs, root project log, 555 APK entries and earlier source archives. Five in-memory rejection cases passed. Scanned Vercel build output, a 15-minute runtime log sample, public HTML and four referenced assets. No known credential or demo login markers found. |

The latest ADB probe returned no device. Local buyer UID is configured, delivery stays off, email and SMS settings are missing. Actual push registration, receipt of all three messages, live dealer submission and decision, physical service workflow, test checkout and recording remain pending. Razorpay is on hold.

### M24–M25 · Physical Android results · 19 December 2026

The [Android test evidence](evidence/android/README.md) supersedes earlier installation blockers. It distinguishes the initial APK workflows, the first update and the final regression checks. No Razorpay checkout or notification dispatch ran during this device session.

| Check | Observed result |
| --- | --- |
| `adb get-state`, `adb install`, `adb install -r`, `adb shell am start -W -n com.aquaflow.store/.MainActivity` | Authorized Android 13 phone. First install rejected. Normal retry succeeded. Two subsequent updates retained data. Cold launches took 1,650 ms, 1,477 ms and 959 ms respectively. |
| App-specific ADB WebView connection and live Vercel admin | Registration, re-login, both price schedules, item count, product sheets, customer and bulk carts, map and typed address passed. One admin navigation timed out before a write. Retry passed. Service request and assignment matched in both listeners and Firestore. Dealer pending state restricted the store. Approval changed access without a refresh. |
| Temporary status records | Two clearly marked QA processing records, one per role. Each buyer saw only its own record. Admin changed each to shipped. Confirmed owner UI and database changes. Both records were removed with owner, marker and version guards. Neither is evidence of checkout or fulfillment. |
| `firebase emulators:exec --project demo-aquaflow --only auth,firestore "node tests/registration.mjs"` | Passed registration to sign-out form reset, repeat login, unsolicited token suppression, denied permission, explicit opt-in and cleanup. The live phone showed no binding before opt-in, then explicit permission, API 200 and the expected customer device record. No dealer binding. |
| `node tests/live-roles.mjs --approved-dealer`, `node tests/live-store.mjs --approved-dealer` | Post-approval live checks passed. Customer and dealer were denied admin access, the dealer read wholesale, and the hosted admin reached protected validation. The store showed the expected retail and bulk pricing. |
| `npm run android`, `node tests/build-security.mjs`, `node tests/production.mjs`, Gradle `:app:assembleDebug --offline` | TypeScript, both production builds, secret checks, focused browser tests and debug assembly passed. Prettier found wrapping differences in session.tsx. Reformatted and rechecked all seven changed client and test files successfully. Existing SDK XML and flatDir warnings are non-fatal. |
| `apksigner verify --verbose`, ZIP asset comparison and installed base APK hash | v1/v2 verified. 12/12 assets matched. Final debug APK 12,361,992 bytes, SHA-256 `695af01c78e39e39bcd0893cb1b30fc900d9a70b05f407ca72368148a6ba743c`. Installed digest matched. |
| Device UI and diagnostics | All 50 programmed detail and return paths passed with no horizontal overflow. Search singular label fixed. No crash, ANR or uncaught JavaScript markers in the app-only samples. Final gfxinfo reported 46/242 janky frames. No sustained performance or network-loss claim. Temporary ADB forwards were removed. |

### M26 · Recurring timer and provider readiness · 19 December 2026

| Check | Result |
| --- | --- |
| [Docker commands in the runbook](automation/RUNBOOK.md) | Manual CLI and isolated automatic timer checks passed. Anonymous POST returned 403. n8n 2.49.9 calculated 09:00 IST for three dates. Two automatic trigger rows succeeded roughly 20 seconds apart. [Execution evidence](evidence/n8n-timer.md) includes the simulated days and cleanup. |
| `node node_modules/vitest/vitest.mjs run tests/social.test.ts` | 20/20 passed. |
| `node --import tsx automation/run.ts` | Offline selection returned af-007, Trio Under-sink RO. |
| `tsc --noEmit` and Prettier on `tests/n8n.mjs`, `tests/n8n-timer.mjs` and `tests/daily-replay.mjs` | TypeScript passed. Default Prettier options flagged all three. Rechecking with the existing style flags `--single-quote --no-semi --print-width 100` passed. |
| Read-only provider checks | Workers AI model listing and Cloudinary usage returned 200. Meta v27.0 permissions, identity and quota returned HTTP 400, code 200, subcode 5258005. Current live readiness failed. No provider writes, model inference or public post in this verification. |

The accelerated timer uses provider fixtures. It does not add another live publication to T24. T25 remains partial for live operation.

### M27 · FCM delivery preflight · 19 December 2026

- `node node_modules/vitest/vitest.mjs run tests/api.test.ts -t alert` passed both simulated alert tests. Three unrelated cases were skipped.
- Live Firestore showed one dedicated customer binding and zero bindings for the three other demo identities checked. The last write matched the time of the [phone registration evidence](evidence/android/15-push-registration.png). Order alerts were disabled.
- FCM HTTP v1 returned 200 at 13:12:15 IST for the test payload with `validate_only=true`. [Firebase describes this flag](https://firebase.google.com/docs/reference/fcm/rest/v1/projects.messages/send) as a way to test without delivering a message.
- The phone dropped off USB before the notification could be observed. No delivery request or screenshot yet. An order-triggered message with a matching order ID remains a separate acceptance check.

### M28 · EmailJS and hosted environment · 19 December 2026

| Check | Result |
| --- | --- |
| Local configuration | Initially missing DEMO_EMAIL. After the owner configured it, the individual buyer and email checks in `node scripts/check-config.mjs` passed. The overall configuration remains incomplete. Delivery switch off. |
| `node node_modules/vitest/vitest.mjs run tests/api.test.ts -t alert` | Two passed, three unrelated tests skipped. The adapter's offline rehearsal also verified its exact two template parameters. |
| Live EmailJS | [One approved request](evidence/email-confirmation.md), HTTP 200 OK. The recipient confirmed the exact rendered message and no missing substitutions. Local server adapter, synthetic reference, zero orders or other sends. |
| Production settings | Vercel CLI 69.5.0 reported the intended Hobby team and all six settings as production-only secrets. The production alias resolved to the tested build created after the secret updates. Secret contents were not read back. |
| Release regression | Direct redeploy reported READY but API requests returned 500 with ERR_REQUIRE_ESM. Restored the previous working build. Public smoke and signed-in checks passed on the restored build. Reused the audited 26-file release with the explicit Node runtime flag, staged with `--skip-domain` and verified 405/401/204 before promotion. |
| `node tests/hosted.mjs https://aquaflow-c504d-admin.vercel.app` | Final login, headers and signed-out checks passed. GET 405, anonymous POST 401, OPTIONS 204. |
| `node tests/live-roles.mjs --approved-dealer` | First post-promotion run stopped at customer authorization. The cause was not established. A direct empty status request returned the expected 403. Full rerun passed all three sign-ins, Firestore checks, UI restrictions, sign-out and API 403/403/400. |
| Credential checks | `node scripts/check-build.mjs` passed for both clients. Release audit passed for 26 inputs. The hosted build log included successful Firebase Admin reads. A deployment-filtered runtime query initially returned no rows. Filtering recent production logs locally by the active deployment ID provided two status rows. Build and runtime scans passed. No matching email values in the public HTML or four linked assets. |

No payment was initiated. Live checkout, order-triggered dispatch from Vercel and separate SMS and push receipt checks remain open.

### M29 · TextBee delivery and Vercel production · 19 December 2026

| Check | Observed result |
| --- | --- |
| `node scripts/check-config.mjs` | SMS and buyer presence checks passed. A stricter format check detected the missing international prefix. After explicit confirmation, the +91 read-back passed. Order switch off. |
| Authenticated device and subscription GETs | HTTP 200. Correct enabled gateway, SMS permission granted. Both SIMs ready and in service. Free tier active without a payment hold. |
| `node node_modules/vitest/vitest.mjs run tests/api.test.ts -t alert` | Two alert cases passed. Three unrelated cases skipped. The isolated rehearsal produced zero outbound requests. |
| Single live SMS | HTTP 201 for one recipient. [Batch evidence](evidence/textbee-delivery.json) reports the requested and actual SIM 1, one attempt, delivered at 14:19:01 IST. Recipient confirmed receipt and exact text. No push, email, payment, Firestore order or second SMS. |
| `node scripts/check-build.mjs` and `python scripts/audit-release.py --stage <verified-stage>` | Mobile and admin secret checks passed. All 26 release inputs passed. |
| Staged API and public `node tests/hosted.mjs https://aquaflow-c504d-admin.vercel.app` | GET 405, anonymous POST 401 and OPTIONS 204 passed before and after promotion. Public headers and signed-out login passed. |
| `node tests/live-roles.mjs --approved-dealer` | Hosted role restrictions, sign-out and Firestore checks passed. Empty status requests returned 403 for customer and dealer, 400 for trusted admin. |
| Production configuration | Three production-only Secrets present. Alias matched the tested deployment. Hosted Admin reads passed. Build and runtime log scans passed. No matching email or SMS settings found in the live HTML or four directly linked assets. |

The standalone test used the local adapter with a one-time SIM override. Hosted order-linked SMS remains pending. No paid plan was activated.
