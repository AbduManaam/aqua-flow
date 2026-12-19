# Milestones and interview notes

## Current status · Local implementation

| Feature | Implemented source | Tested scope | Pending |
| --- | --- | --- | --- |
| F01 Identity | Email sign-in, profile, dealer applications and admin guard | Auth emulator, profile reload, customer denied admin UI/API, approval and rejection | Configured app and device |
| F02 Catalog | 50 local SKUs, five photo sheets, detail and search | 50 cards, photo decoding, one detail flow, source image review | Complete device visual pass |
| F03 Pricing | Separate wholesale docs, quantity and total checks | Unit cases and bulk browser cart | Configured Firestore seed and device |
| F04 Checkout | Map, native test checkout and API verification | Pin, pricing, signature, capture and fixture callback race | Native payment and cancellation on device |
| F05 Orders | Owner history and admin changes | Both histories and live emulator ID/status | Live three-view proof |
| F06 Service | Booking and desk | Browser assignment and rules | Device and hosted desk |
| F07 Notifications | Device registration and three gated channel adapters | Stubbed success, failure, duplicates and disabled dispatch | Real deliveries and recovery |
| F08 Automation | Inactive n8n import and local pipeline | Dry selection, simulated providers, duplicate recovery guard | Actual schedule, generated assets and approved post |
| F09 Handoff | Debug APK, Vercel configuration, recording plan | Build, signature and local clients | Installation, hosting, recording and submission |

## M0 · 18 December 2026 · Requirements and preflight

**Completed** · Reviewed all three assignment pages and the accompanying development brief. The workspace began empty. Initialized a local Git repository on main. Added [README.md](README.md), [SRS.md](SRS.md), [ARCHITECTURE.md](ARCHITECTURE.md), [TESTING.md](TESTING.md), [DEPLOYMENT.md](DEPLOYMENT.md), this log and [.gitignore](.gitignore). No application source, provider setup, commits to a remote, deployment or submission is claimed.

**Why this order** · A scheduled post must have happened before the demonstration. A successful web preview cannot prove an installable Android build, a native callback or FCM receipt. Check both dependencies early, then follow one real order through all three views before adding extras.

| Feature | Implementation | Verification | Pending milestone evidence |
| --- | --- | --- | --- |
| F01 Identity, profile and dealer decisions | Planned | Not tested | Sign-in paths, rule tests and denied reads |
| F02 Catalog and product detail | Planned | Not tested | Seed path, image origins, count and SKU-by-SKU review |
| F03 Dealer pricing and cart | Planned | Not tested | Shared calculation paths and price isolation tests |
| F04 Address and test checkout | Planned | Not tested | Map component, verification function and replay test |
| F05 Order history and live administration | Planned | Not tested | Listener paths, authorization and same-ID demonstration |
| F06 Service booking and desk | Planned | Not tested | Validation, state transitions and owner query |
| F07 Email, SMS and push | Planned | Not tested | Per-channel dispatch and observed receipt |
| F08 Instagram automation | Planned | Not tested | Sanitized workflow, trigger, timed run and corresponding post |
| F09 Build and handoff | Planned | Not tested | APK, hosted URL, recording and viewer checks |

### Findings and regression prevention

| Mistake or risk | Cause | Prevention | Verification |
| --- | --- | --- | --- |
| A project-prefixed Firebase key filename initially escaped the ignore rule. No real key was involved. | The pattern began with a fixed prefix. | Updated `.gitignore` for project prefixes and underscore variants. Keep keys outside the repository and review staged content. | A synthetic prefixed path initially had no match. After the fix, 14 excluded and five includable paths passed `git check-ignore --quiet`. |
| A web preview could hide an Android build failure. | Installed SDK platforms differ from the proposed wrapper target. | Resolve toolchain compatibility and build the smallest Android shell first. | Clean APK build, T26 and native checkout T11. Pending. |
| User could see wholesale data through a retail read. | Client-side hiding leaves fields in the returned document. | Isolate wholesale data, constrain reads and reprice on the server. | T02–T04, T07 and T09. Pending. |
| A retry could create a second order or social post. | Callbacks may repeat or a response may time out after success. | Use unique payment records, a persistent run date and reconciliation before retries. | T14 and T25. Pending. |
| The recording could lack actual delivery or timed execution. | A provider acknowledgment or manual run can look successful. | Capture a recipient-side result and a past scheduled execution. | T19–T24. Pending. |

**Remaining blockers** · No attached device was listed. Docker's Linux engine was unavailable. Provider access and permissions have not been demonstrated. See [preflight results](TESTING.md) and [configuration checklist](DEPLOYMENT.md). No product defects can be diagnosed before implementation.

## How to record each subsequent milestone

For every changed feature, add a dated record using the fields below. Keep previous failures and retests. Update the feature table, verification ledger and changed setup instructions together.

| Field | Evidence to capture |
| --- | --- |
| Feature and status | Requirement ID, user outcome, implemented scope, tested scope, pending work and planned extensions |
| Implementation | Actual repository-relative paths, relevant symbols, dependencies and the responsibility of each |
| Decision | Why the approach fits this constraint, alternative considered and trade-off |
| Data flow | User action → validation → API or SDK → persisted state → listener or response → visible outcome |
| Security and setup | Trust boundary, access checks, sensitive fields, configuration names and where they belong. Omit values. |
| Challenges and fixes | Observed symptom, reproduction, root cause, fix paths, prevention and regression case. Separate hypotheses from confirmed bugs. |
| Verification | IDs, exact commands or device steps, environment, expected and observed results, failures and retests |
| Interview defense | Explain one design choice, its limitation, what could fail and how to improve it if workload grows. |
| Next milestone | Outstanding risks, owner-dependent actions and priority within remaining time |

## M1 · Local foundation · 18 December

Local implementation approved, including test payments, private demo data and role checks. External sends, live publishing and deployment excluded. The owner reports that the Firebase web app, Auth and Firestore exist. No connection to that project has been verified.

- F09 · `capacitor.config.ts` and `android/app/build.gradle` use com.aquaflow.store. `vite.config.ts` produces separate mobile and admin builds from `index.html`. This keeps admin code out of the mobile entry point. The initial shell passed TypeScript and both Vite builds and Capacitor detected push and Razorpay. These results apply to the shell only. SDK 35 installed. The initial Gradle download timed out, so the wrapper now requests the official binary distribution with a longer timeout.
- F02 · `src/catalog.ts` defines 50 fictitious products, grouped into five categories. Public listings returned 403. Five original AI photo sheets in `public/photos/` avoid remote availability, third-party copying and repeated mobile downloads. Reviewed each generated sheet against the ten requested objects. Photos are assets for the catalog only. Daily AI generation is separate. `scripts/seed.ts` builds a create-only Firestore batch and requires the project ID twice to avoid accidental overwrite. Wholesale prices are seeded separately at 80% of retail. No remote seed was run.
- F03 · `src/store.ts` validates item IDs, deduplicates by rejection and checks bounded integer quantities, then calculates integer paise totals from a trusted price list. Using floats for rupees complicates exact provider comparison. Boundary tests pending.
- npm 10.9.3 crashed resolving Vitest peers. Retried using legacy peer resolution in `.npmrc`. Installation completed with transitive deprecation warnings. Verify installed versions, tests and audit before treating the lockfile as stable.

## M2 · Identity, purchase and service workflows · 18 December

### F01 · Identity and dealer applications

`src/firebase.ts` creates a Firebase client only when configured. `src/session.tsx` handles email/password, portal choice, signed-out states and the access listener. `src/account.tsx` stores a name and demo phone under the signed-in UID. `server/handler.ts` verifies bearer tokens and checks admin access in the same transaction as a decision. `firestore.rules` prevents direct role writes. No access document means customer. Only a pending dealer may transition to approved or rejected. Separate portal buttons are navigation choices. Access documents, rules and server checks enforce actual permissions. This avoids waiting for custom claims to refresh after approval.

Six initial emulator rule tests in `tests/rules.test.ts` passed. Admin emulator initialization then failed because an explicit undefined credential violates the SDK contract. `server/db.ts` now omits that option entirely for emulation. The Firebase major upgrades followed 12 production dependency audit findings. Runtime audit repeated with zero findings. The new SDKs require Node 24.12 or higher, so local checks use an isolated Node 24.24.0. Project setup and actual configured sign-in still need verification.

### F02–F04 · Store and payment

`src/mobile.tsx` maps Firestore products to category sheets, search, product details, quantity controls, cart and receipt. `src/theme.css` controls layout and sprite positioning. An explicitly labeled catalog preview uses packaged fixtures and cannot place orders. Customer and dealer data are loaded through separate subscriptions. Dealer checkout requires a current approved decision and uses the wholesale records. The cart is in memory to avoid carrying it across accounts. Reopening the app loses the cart.

`src/checkout.tsx` combines a Leaflet pin and typed address without GPS permissions. It invokes the native Razorpay bridge, then passes payment evidence to the server. `server/payments.ts` reads protected prices, reserves an attempt, verifies the provider signature against the stored order ID, checks INR amount and capture, and uses a Firestore transaction for a single order and payment mapping. Using provider callback success alone would trust a client assertion. Provider calls are outside transactions so a Firestore transaction retry cannot repeat the external request. A stale creating attempt or lost native callback requires reconciliation. No background webhook or automatic refund is provided. Test mode only.

### F05–F06 · Live administration and service requests

`src/admin.tsx` switches between orders, dealer decisions and service. `src/records.tsx` shares live order and service lists with the mobile owner view. `src/session.tsx` applies an owner query for buyers and sorts by server timestamp in memory. This avoids custom indexes for the small demo. Large installations should paginate indexed queries. `src/account.tsx` creates open bookings, checks dates and uses server timestamps. Rules also require a future visit and an existing product. The admin API restricts workflow transitions through `src/store.ts`.

### F07 · Alerts

`src/account.tsx` requests native permission and registers a token through the API. `src/session.tsx` removes the registration on normal sign-out. `server/alerts.ts` dispatches after a newly verified order through FCM, EmailJS and TextBee. Demo recipients are server-configured for one allowed UID to avoid an arbitrary messaging endpoint. Each channel records disabled, failed or accepted separately. Provider acceptance cannot prove delivery. No external messages were sent. Single-device registration, no retry queue and no automatic token refresh are limitations.

## M3 · Integration harness and scheduled promotion · 18 December

### F08 · One product per Indian calendar day

`automation/n8n.json` is an inactive import with a 09:00 Asia/Kolkata trigger. It posts to the loopback listener in `automation/run.ts` with a separate HTTP Header Auth credential. A local listener keeps Meta, Cloudinary and AI secrets out of the workflow export and avoids allowing arbitrary shell execution in n8n. The alternative was a direct multi-node provider workflow. The listener lets the same orchestration run under automated tests.

`automation/pipeline.ts` selects a SKU from `src/catalog.ts` by day, reserves a local run file exclusively, generates a caption and image using Workers AI, signs a Cloudinary upload, checks the public JPEG, waits for the Instagram container and records the post permalink. This uses one AI provider for both media and text, subject to model availability and quota. Run files under ignored `.social-runs/` guard against duplicate calls from one host. Publication requires a second explicit matching account setting. A partial run pauses for manual reconciliation. A multi-host deployment would need a shared lock and a recovery process.

The dry run selected af-006 on 18 December. `tests/social.test.ts` substitutes all network calls and covers the India date boundary, disabled publication, repeat triggers and an ambiguous timeout. Actual image quality, account permissions, scheduled execution, permitted quota and posting are pending.

### F09 · Cross-client verification

`tests/browser.ts` creates temporary Auth and Firestore users, two Vite servers and one local API. Headless Chrome drives separate customer, dealer, applicant and admin contexts. Checkout and verification functions use mocked Razorpay HTTP responses and real emulator transactions. The browser does not invoke the native checkout bridge. Both histories and the admin listener received their own expected data without a manual refresh.

A test originally waited for idle networking. Persistent Firestore connections kept it open after the catalog was visible. Replaced that wait with explicit photo decoding and DOM assertions. The first bundle check used a heading from shared login code and incorrectly flagged the mobile output. Confirmed the heading in both files, then switched to separate admin and mobile feature strings. `scripts/check-build.mjs` now also checks for private environment names and configured secret values in client JS. This is a targeted check, not a guarantee against every leak.

Gradle downloads redirected to an unreachable host. The alternate binary was checked against Gradle's official SHA-256 before execution. `android/gradle/wrapper/gradle-wrapper.properties` now pins that checksum. The downloaded Android registration matched the application and was copied into the ignored Android folder. Google Services generated native resources successfully. Vite still requires the Firebase web configuration separately. The generated Android instrumentation test asserted a template package name, fixed in `android/app/src/androidTest/java/com/aquaflow/store/PackageTest.java`. No device test was run.

## M4 · Firebase client integration · 18 December

**Implemented** · The registered Android client matches `com.aquaflow.store`. Its ignored `android/app/google-services.json` is byte-identical to the provided download. The Android Gradle plugin reads it for native Firebase resources, including FCM. The embedded React application and the Vercel client use the separately registered web app through `src/firebase.ts`. The five VITE_FIREBASE values in ignored `.env.local` are public client configuration. Server credentials stay outside the browser and APK. The alternative of using the Android identifier as the web app ID would mix two registrations.

**Verified** · `scripts/check-config.mjs` checks project consistency and reports missing provider settings. `scripts/check-firebase.mjs` verifies matching Auth metadata and anonymous Firestore denial without logging raw keys. Firebase Auth returns the numeric project number in the projectId field for this request. Comparing it to the textual project slug initially reported a false mismatch. Corrected the check against the Android project number and compared the textual project ID separately. `tests/production.mjs` checks the configured production sign-in screens without sending any authentication requests. The APK was rebuilt after configuration. See [test evidence](TESTING.md).

**Pending at preflight** · A signed-in Firebase CLI or privileged operator is needed to inspect and deploy rules. The client configuration provides no admin authority. The planned seed creates 50 product documents and 50 protected price documents. Check the active ruleset and existing collections before deployment. Preserve the prior rules for rollback, avoid writing to occupied product IDs, and verify protected reads after release. Never weaken rules to get around a missing server credential. A reachable API, authorized live-user tests and device verification are separate gates.

## M5 · Firestore release preparation · 18 December

The user approved deploying the tested rules and adding the AquaFlow catalog. Two CLI authorizations completed. Both accounts returned empty Firebase project lists, and individual rules and database metadata requests returned HTTP 403. A public client configuration that matches Firebase Auth does not grant project management access. No rule replacement, cloud catalog write or live order was performed at this checkpoint.

**Implementation** · `scripts/seed-catalog.ts` supplies the same 100 records to the Admin SDK seed and the CLI helper. `scripts/firebase-catalog.mjs` supports inspect, seed and verify via `npm run catalog:cli`. Inspect snapshots prior rules under ignored tmp when a release is available. Seed checks that the active rules match the local file and neither target collection exists. It uses one atomic commit with an existence precondition on every document. Verify compares all fields by document path. A failed verification requires inspection before a retry.

**Decision** · The CLI path uses the signed-in operator's granted permissions for the approved one-time release. This avoids requiring a persistent service account key for initial data. Its CLI imports are version-specific, so test the adapter again after upgrading firebase-tools. Server-side payment, notification and administrative operations still require trusted runtime credentials independent of CLI sign-in.

**Gotcha** · An account can sign in successfully while having no access to the target. Verify the project ID and read the active rules before replacing anything. Keep an earlier rules snapshot for recovery, and stop if there are unrelated records or access requirements. Never enable open client writes to work around missing permissions.

## M6 · Instagram compatibility check · 18 December 2026, 12:48 IST

**Verified by live GET requests.** Read the account ID and bearer token from ignored `.env.local`. Requests to `graph.facebook.com` specifying v24.0 returned a v27.0 response header. Repeated the checks explicitly on v27.0. All three below returned HTTP 200.

| Request relative to /v27.0 | Observation |
| --- | --- |
| GET /me/permissions | Granted instagram_basic and instagram_content_publish. Additional grants were ads_management, ads_read, instagram_manage_comments, instagram_manage_messages and public_profile. Review excess access before routine use. |
| GET /{account}?fields=id,media_count | Exact configured ID match. A separate request including account_type failed with code 100, so the Business subtype remains user-reported. |
| GET /{account}/content_publishing_limit?fields=quota_usage,config | Usage 0 of 100 at check time. This tests access to quota information only. |

**Blocked in the current implementation.** The same account lookup with fields=id on `graph.instagram.com` returned HTTP 401, OAuth code 190 at both versions. The token works on the Facebook Graph host. Changing the version alone cannot fix this. The API version setting is also empty. See [Meta's Instagram API collection](https://www.postman.com/meta/instagram/collection/6yqw8pt/instagram-api).

**Planned correction.** Use the verified Facebook Graph host and v27.0 for this credential in `automation/pipeline.ts`. Alternatively obtain an Instagram Login token compatible with the existing host and repeat the checks. Prefer one fixed host per login method to avoid sending credentials to arbitrary destinations. Validate configuration and permissions before creating a daily record, generating images or uploading them. Currently a late Meta failure can leave the day blocked by an unresolved record. Inspect it before retrying.

**Safety and tests.** Used bearer headers and suppressed identifiers and raw provider responses. No changes to credentials, runtime code or scheduler. The workflow export in `automation/n8n.json` is inactive and both SOCIAL_TRIGGER_SECRET and SOCIAL_PUBLISH_ACCOUNT are empty. All four tests in `tests/social.test.ts` passed with `node node_modules/vitest/vitest.mjs run tests/social.test.ts`. Mocked requests cannot catch a provider host mismatch. Add host assertions during the correction. Token expiry, app-level restrictions, media creation, status polling, publication and permalink retrieval remain unverified live. Obtain explicit publishing approval before a real run.

## M7 · Facebook Graph correction · 18 December 2026

**Implemented.** The prior OAuth 190 was host-specific. In `automation/pipeline.ts`, all four media operations and the three read checks now share a fixed Facebook Graph host and require v27.0. The version is set in `.env.example` and ignored `.env.local`. Redirects are rejected. An arbitrary base URL would risk exposing the bearer token. Pinning requires a deliberate update and regression test at the next API upgrade.

**Data flow.** `npm run check:instagram` in `package.json` starts `automation/check-instagram.ts` and performs only the three GETs described in M6. The daily worker first checks the separate account approval setting, then checks grants, account and quota before reserving a day or spending AI quota. This adds three reads per invocation, including retries, but a rejected preflight no longer leaves an unresolved run file.

**Verified.** The new command passed against Meta with both grants, an exact account match and 0 of 100 used. TypeScript and all nine social tests passed at this milestone. `tests/social.test.ts` checks the exact host and routes with mock responses, plus missing grant, account mismatch, exhausted quota, stale version and disabled publishing. No live container or post was created. Keep the n8n export inactive and the publish setting empty pending approval.

## M8 · Image preview and anonymous delivery · 18 December 2026

**Implemented.** `automation/preview.ts` uses the same selection, FLUX generator and signed Cloudinary upload as `automation/pipeline.ts`. `npm run social:preview` is a separate entry point with no Instagram operations. Running the daily worker for this check could accidentally consume the daily slot or post. The preview saves the original before uploading, then writes the delivered image and URL under ignored `evidence/private/`. The hosted asset is public even though the local folder is ignored. See [setup and side effects](DEPLOYMENT.md).

**Data flow and failure handling.** Use the India date to choose a catalog SKU, send the product name and category to Workers AI, decode the base64 JPEG, sign the timestamp with SHA-256 and send the file to Cloudinary. Require the expected cloud name and image path. The previous HEAD check could accept an incorrect body with a JPEG header. GET now checks the MIME type and JPEG start/end markers anonymously, rejecting redirects. This costs a download per run. Marker checks cannot establish dimensions or visual quality, so decode and inspect the delivered image independently.

**Tested.** `npm test` passed 28 tests including 11 social cases. Synthetic bytes exercise the signature, anonymous request, transformed URL and malformed body rejection in `tests/social.test.ts`. `npm run build` passed TypeScript, mobile and admin builds and bundle checks. Prettier passed on the changed TypeScript files. An unauthenticated request to [Cloudinary's demo image](https://res.cloudinary.com/demo/image/upload/c_pad,w_1080,h_1080,b_white,f_jpg/sample.jpg) decoded as a 1080 × 1080 JPEG with System.Drawing.

**Separate concept.** The selected SKU was af-006, Midnight RO. [The 1254 × 1254 concept PNG](evidence/midnight-ro-concept.png) was generated using the built-in image tool with the bottom-left item from `public/photos/purifiers.png` as reference. Visual review confirmed the navy body, silver trim, tap and vertical cyan light. The automated model uses a text prompt and may differ. This concept is separate from the Workers AI preview.

**Pending at this checkpoint.** Cloudflare and Cloudinary fields were blank. Neither an authenticated model call nor a project upload was verified. The Cloudinary demo checks only the public transformation. No live caption, Instagram write or schedule activation.

## M9 · Firebase management 403 resolved · 18 December 2026

**Cause and fix.** The CLI default was a different Google account. Neither cached account was the project owner. The web and Android registrations both targeted `aquaflow-c504d`. Added the owner via `firebase login:add <owner-email> --interactive` after the first attempt stopped in non-interactive mode. Used `firebase login:use <owner-email>` inside this Firebase project. The choice is local to this directory. Other logins remain available. There is no active project alias, so pass the project ID explicitly.

**Evidence.** Repeated the same rules release list and default database metadata reads with the former account and owner. Both failed with 403 for the former and succeeded for the owner. The project appeared as ACTIVE. A read-only IAM check confirmed a direct Owner binding and all nine tested permissions. See [test record](TESTING.md). No IAM changes, new service key or relaxation of client rules was necessary.

**Separate client issue.** The deployed rules deny every client read and write. Even a signed-in app user will be denied until a suitable rules release. CLI access does not supply credentials to the backend. `scripts/firebase-catalog.mjs` inspected the target and saved the prior rules under ignored `tmp/`. No top-level collections were returned. No rules, indexes or documents changed. Before release, repeat inspection, retain the snapshot for rollback and verify both catalog collections remain absent. Stop if the baseline has changed.

## M10 · Live Workers AI preview · 18 December 2026

**Live generation.** The preview selected af-006 Midnight RO. Workers AI FLUX returned three JPEGs including the unintended retry described below. The original name and category prompt produced a cylindrical filter, so `automation/pipeline.ts` now includes a specific physical description for this SKU. The second 265,489-byte image decoded at 1024 × 1024 and showed a wall-mounted navy purifier, cyan indicator and a chrome tap. It was replaced locally during the retry. A reference-conditioned image generator could improve fidelity, but would require a different model integration. Review additional SKUs separately.

**Upload diagnosis.** Signed Cloudinary submissions returned HTTP 403 with the create action missing. The same rejection occurred with binary multipart data in place of the base64 data URI. This ruled out switching encoding as a fix. The worker reports a fixed diagnostic for this error and avoids logging provider identifiers. No unsigned fallback was used.

**Recovery.** `automation/preview.ts` accepts `--reuse` to retry the saved same-day image after a definite rejection. This preserves the reviewed artwork and avoids further model quota. The input must pass JPEG marker checks. A saved delivery URL blocks this retry. Check remote state before retrying an ambiguous failure. The worker never calls the Instagram API in preview mode.

**Regression tests.** `npm test` passed 30 tests, including the revised prompt, invalid cached file rejection and a sanitized missing-create error in `tests/social.test.ts`. These tests simulate the provider responses. Live delivery is tracked separately in T23.

## M11 · Signed upload and anonymous delivery verified · 18 December 2026

**Retry correction.** In PowerShell, npm consumed the manually forwarded --reuse flag. This caused an extra FLUX request and replaced the second preview. `package.json` now passes the flag directly via `npm run social:retry`. `automation/preview.ts` checks for an existing original before requesting generation and uses exclusive creation to protect it against concurrent overwrites. The saved URL stops a repeat after delivery. This protects the local preview on one machine. It does not guarantee remote deduplication after an interrupted upload.

**Live verification.** After the owner updated Cloudinary permissions, the existing credentials accepted a signed upload of the third JPEG with no further generation. The original and resized image each returned HTTP 200 and image/jpeg on separate anonymous GETs. Both matched the corresponding files byte for byte. System.Drawing decoded 1024 × 1024 and 1080 × 1080 respectively. See T23 for the sizes. The original, transformed JPEG and URL use the ignored prefix `evidence/private/2026-12-18-af-006-`. The hosted media is publicly retrievable.

**Review.** The final concept has a navy wall cabinet and blue indicator, with an extra outlet compared to the catalog. Review this difference before selecting artwork for a post. No live caption, media container, Instagram publication or scheduled execution was attempted. The preview does not feed its saved image to the daily worker.

## M12 · Midnight RO approval draft · 18 December 2026

**Corrected artwork.** The raw FLUX output invented an outlet. Repeated text prompts cannot reliably preserve product geometry. The built-in image editor used the M11 source and the bottom-left purifier in `public/photos/purifiers.png` to remove the pipe and restore the centered tap, wave trim, navy cabinet and cyan light. This was a separate reference-guided edit. The FLUX prompt in `automation/pipeline.ts` now specifies one front tap and a sealed bottom, but future generations still need visual QA. The revised prompt has only been checked in tests. The old hosted asset was left alone.

**Delivery.** A signed multipart PNG upload to the same Cloudinary account returned 200. The square JPEG transformation returned 200 without authorization. The [approval record](evidence/midnight-ro-review.md) pins the exact JPEG by SHA-256. A second anonymous GET matched the 71,799-byte local file. System.Drawing decoded it at 1080 × 1080. The public URL stays under ignored `evidence/private/midnight-ro-corrected-url.txt`.

**Caption.** `generateCaption` in `automation/pipeline.ts` is shared by the worker and the live check. The first two plain prompts returned explanatory material beyond the hashtags. Switched to chat messages, low temperature and 120 output tokens. The accepted Llama 3.1 8B response included the product name, concept label and three distinct hashtags. The validator removes trailing notes, normalizes the hashtag break, rejects missing or duplicate tags, and checks for selected URL and price patterns. It cannot guarantee factual accuracy. The review copy omits the model's generic second sentence. Its wording and tags are frozen in the approval record. Do not regenerate them for a one-time test.

**Cost controls.** The live calls reported 4.67425, 4.66189 and 2.40016 Neurons, totaling about 11.74. No additional FLUX request was used for the correction. The three earlier 1024 × 1024 FLUX images at the [default four steps](https://developers.cloudflare.com/workers-ai/models/flux-1-schnell/) would use an estimated 172.8 Neurons at four tiles × 4.8 plus four steps × 9.6 per image. This gives about 184.54 project Neurons against the [10,000 daily allowance](https://developers.cloudflare.com/workers-ai/platform/pricing/). Other workloads and account-wide billing were not verified. The worker now explicitly caps image generation at four steps. The [Cloudinary usage API](https://cloudinary.com/documentation/admin_api#usage) reported Free, 0.18 of 25 credits before and after, at the precision shown. Do not interpret rounding as zero resource use. No paid plan, subscription or recurring execution was enabled. Recheck account-wide usage before any activation.

## M13 · Inactive n8n workflow rehearsal · 18 December 2026

**Implementation.** `automation/n8n.json` specifies one daily trigger at 09:00 Asia/Kolkata, execution history for failures and successes, and no HTTP retries. An uncertain publish response requires reconciliation before another attempt. `automation/run.ts` now uses the shared `automation/listener.ts` so tests exercise the real request path, method, bearer validation and error handling with a substitute callback. A private header credential belongs in n8n, outside the exported workflow.

**Environment.** Docker was initially unavailable. The fallback Windows npm installation failed downloading SQLite from GitHub. The official SQLite 5.1.7 binding was retrieved separately and loaded against the isolated install under ignored `tmp/n8n-local/`. The dependency tree remains local and is separate from the application. Docker subsequently became available. The successful end-to-end rehearsal used the official n8n 2.49.9 container, without network access, exposed ports or provider secrets. No hosted n8n subscription was needed.

**Test design.** `automation/compose.check.yaml` mounts only the listener, workflow export and `tests/n8n.mjs`. The harness verifies the node connection, uses n8n's schedule conversion, and adds a manual start only to the temporary test copy because CLI execution needs a supported start node. It generates a temporary header credential and imports both credential and workflow. The HTTP node then calls the in-container receiver once. Only the callback is substituted. The real daily function, live provider writes and automatic scheduling are excluded. This provides evidence of a manual integration test. A genuine timed execution, permalink, persistent live credentials and host availability remain pending.

## M14 · Single approved Instagram publication · 18 December 2026

**Outcome.** [One public post](https://www.instagram.com/p/DhFsxmFoGf9/) on @aquaflow58, SKU af-006, media ID `18157223473549355`. See [the submission record](evidence/instagram-submission.md) for the signed-out screenshot and measured times. The one-time authorization was consumed. The 09:00 recurring workflow remains off.

**Decision.** Calling `daily()` would generate a different image and caption. Instead, a disposable copy of `automation/n8n.json` used a date-specific Schedule Trigger, the same loopback HTTP node and `automation/listener.ts`. A host-side one-shot script used `checkInstagram()` from `automation/pipeline.ts`, the approved text and the exact reviewed JPEG. The one-shot script ran in memory and is not a reusable publishing entry point. The local temporary orchestrator was `tmp/ig-once-006/schedule.mjs`. The regular workflow file was never activated.

**Execution path.** The scheduled n8n HTTP request carried an ephemeral header. A network-isolated receiver checked the active SQLite execution mode, time window and call count before creating a local request file. Only the host had Meta credentials. The host checked account username and ID, recent media, permissions, quota, caption and image bytes, then exclusively created `.social-runs/approved-midnight-ro-006.jsonl`. It created one Graph v27.0 media container, waited for FINISHED, recorded publish intent and sent one media_publish request. After reading back the caption, owner, ID, type and permalink, the host returned a sanitized receipt through a file rename. The receiver completed the HTTP request, and n8n recorded success. The SQLite row was copied before the disposable profile was removed.

**Failure handling.** The first host script invocation had a missing line separator and failed at parse time before making requests. It was corrected before the trigger. The n8n container could not fetch optional external service metadata with networking disabled. Its local scheduler and HTTP node completed successfully. The trigger expression has no year field, so a date-specific expression alone would repeat annually. The receiver also enforced a short time window and the workflow was unpublished immediately after the run. On an uncertain Meta response, read existing media and preserve the local ledger. Never infer failure from a timeout or replay a consumed authorization.

**Security and limits.** The host used bearer headers, an ephemeral local exchange and an exclusive ledger outside version control. The [saved proof](evidence/instagram-execution.json) excludes tokens, account credentials and request headers. This used existing hosted artwork and approved text without further AI generation, paid activation or a recurring schedule. This is evidence of scheduled publication of reviewed content. Daily generation and publishing together remain untested.

## M15 · Full daily replay · 18 December 2026

**Implementation.** The initial isolated n8n test ended at a stub receiver. `tests/n8n.mjs` now calls `tests/daily-replay.mjs` through `automation/listener.ts`. The replay feeds the real `daily()` in `automation/pipeline.ts` a fixed 09:00 IST clock, temporary ledger, fake environment and strict fetch replacement. It asserts real selection, model inputs, hashtag formatting, signature, JPEG transformation, media container, poll, publish and permalink requests. The actual image and caption responses are fixtures. An unknown request fails immediately. Repeating the day must not repeat the upload or publish. Advancing one day changes af-006 to af-007.

**Reason and safety.** A live replay could publish a duplicate. `automation/compose.check.yaml` mounts a small read-only file set, omits credentials and denies external networking. The installed n8n Node engine refused --experimental-transform-types. In `src/store.ts` the Problem constructor now assigns the same status explicitly, so the supported strip-types option works without a build step. This change preserves default 400 and custom status values. All 37 app tests and the network-isolated workflow passed. See [operating instructions](automation/RUNBOOK.md). The genuine timer evidence remains the separate M14 event.

## M16 · Firestore release and verification · 18 December 2026

**Live release.** Confirmed owner access, original deny-all rules and zero collections. The previous rules were saved to ignored `tmp/firestore-before-1797595859907.json`. Six isolated rules tests passed. Firebase deployed only `firestore.rules` to aquaflow-c504d. The operator then ran `scripts/firebase-catalog.mjs` with seed and verify. One atomic create-only commit added 50 products and 50 protected wholesale records. Two exact comparisons returned 100/100. The independent verify found two top-level collections and matching rules. Auth configuration returned 200 and anonymous product access remained denied with 403.

**Trade-offs.** The owner CLI ran this one-time operation without distributing server keys. User-role checks on live authenticated sessions and ongoing server credentials are separate concerns. Never repeat the seed to repair data. Re-run verify and investigate differences. For rules rollback, compare the prior release with the saved snapshot and restore that version in the Firebase console. That would block client reads and writes again. No automatic document deletion is part of rollback.

## M17 · Android candidate and deployment checks · 18 December 2026

**Build.** `npm run android` passed TypeScript, mobile and admin Vite builds, private-value exclusions and Capacitor sync. Gradle assembled a debug candidate offline with JDK 23. Non-fatal warnings included flatDir repositories and an SDK XML version mismatch. Both native plugins were found. All 12 mobile files matched the APK and apksigner verified v1/v2. The API 33 phone was authorized for ADB but rejected installation with INSTALL_FAILED_USER_RESTRICTED. USB debugging and installation permission are separate controls. Do not bypass device restrictions.

**Configuration.** `scripts/check-config.mjs` checks the service-account project and expected fields without printing key material, then checks the demo recipient and alert settings. It does not authenticate to providers. `.vercelignore` excludes credentials, local data, test artifacts, Android and automation files from CLI upload. The real API still needs trusted runtime configuration. See [checklist](CHECKLIST.md).

## M18 · Security checks before Vercel · 18 December 2026

**Boundaries.** The admin form in `src/session.tsx` accepts sign-in only. Firebase Auth supplies an ID token to `src/firebase.ts`. The handler in `server/handler.ts` checks the token with revocation checking, then reads the caller's access document inside the same transaction as a decision or status change. Role hints in a request have no authority. This server check matters because the Admin SDK uses privileged credentials. Client reads and writes have separate controls in `firestore.rules`. A browser-only check would leave API calls unprotected.

**Tests.** Expanded `tests/browser.ts` and `tests/rules.test.ts` using throwaway emulator users. Customer role spoofing, stale admin access and disabled identities were denied. The role removal and account disable operations targeted only the emulator. The live release was compared read-only to the tested rules. A second live check matched 100 catalog records, Auth metadata and anonymous denial. Live admin and customer sessions still need dedicated test users.

**Release inputs.** `scripts/check-build.mjs` now scans both output trees, including HTML, CSS and binary assets, for private fields and configured values. It also checks service account key material, links and unexpected file types. `tests/build-security.mjs` injects inert markers into a temporary copy to prove failures are redacted. This check cannot prove an arbitrary transformed secret is absent. `scripts/stage-admin.mjs` copies 25 explicit source inputs into an ignored, unique directory. A broad credential pattern initially matched the scanner itself. Narrowing it to real PEM headers fixed that false positive. The CLI link step can write local credentials, so keep CLI state outside the upload folder. This avoids relying solely on ignore patterns. Recreate the stage after editing source.

## M19 · Vercel and expanded end-to-end checks · 18 December 2026

**Deployment.** [Operations desk](https://aquaflow-c504d-admin.vercel.app) is live on the verified personal Hobby project. Only five public Firebase registration fields were configured through the CLI. No private JSON, payment keys, automation credentials or alert settings were sent. The login loads on HTTPS. The protected function rejects unauthenticated requests. Firebase Admin's credential-dependent operations and hosted access for each role still need verification.

**Two cold-start failures.** Vercel's first build succeeded but GET /api/status returned 500 before the method check. Logs showed the emitted `api/[action].js` still imported `server/handler.ts`. Enabled rewriteRelativeImportExtensions in `tsconfig.json` to retain the existing development imports and resolve emitted JavaScript. The locally compiled entry then returned 405/401/204. The next hosted build exposed ERR_REQUIRE_ESM when jwks-rsa loaded jose. Running Node with --no-experimental-require-module reproduced it. The positive flag loaded Firebase Auth, Firestore and Messaging, so `vercel.json` sets NODE_OPTIONS only at runtime. This kept the locked dependencies and existing token checks. Recheck this setting after Node or SDK upgrades. The third deployment passed `tests/hosted.mjs` on the public alias. Do not roll back to the two broken builds.

**Browser regression coverage.** `tests/browser.ts` now follows a service visit to resolution, changes a wholesale price in the emulator and confirms that the old order total remains ₹95,920. It signs the dealer out and enters the retail store on the same browser profile. An initial staging operation triggered a Vite reload during a test. The isolated test servers now disable file watching. A second failure came from selecting the customer tab before navigating to the login page again. The helper now chooses the portal after navigation, as a user would. Both changes affect the harness only. All scenarios passed on rerun. `tests/rules.test.ts` also rejects an empty issue.

## M20 · Android build and checkout recovery · 18 December 2026

**Build.** Set local VITE_API_URL to the verified HTTPS alias and rebuilt with Capacitor and Gradle. The native WebView reads the bundled client from its local origin. `src/firebase.ts` now has the remote API base in the APK. A desktop preview using a relative API path would miss this dependency. Checked the packaged bytes against all 12 mobile output files, including the origin string. The hosted build continues using same-origin requests. The debug artifact is for the demo. It has no production signing key.

**Recovery test.** The previous payment fixture called the server functions directly. `tests/browser.ts` now adds a separate browser context and a test implementation of the Capacitor Checkout promise bridge. This runs `src/checkout.tsx`, the local HTTP handler, `server/payments.ts`, `server/alerts.ts`, emulator storage, receipt and admin listener together. Browser HTTPS is blocked for this scenario and the test process intercepts only expected provider calls. The fixture key and random signature secret have no provider authority. The emulator guard, disabled alerts and cleanup keep this isolated. No application or payment implementation changed.

**Why the extra test matters.** A declined payment may restart checkout. An authorized payment awaiting capture should retry verification with the same proof. Cancellation and decline left the order count at two prior fixture records. The subsequent pending capture also left it at two. The verification retry produced the third order, with the same ID on receipt and desk, the test address, numeric coordinates and three disabled alerts. Three checkout opens and two capture queries confirm no fourth checkout. A browser fixture cannot exercise Android activity transitions, Razorpay's native response format or delivery to real devices.

## M21 · Firebase Admin connectivity and credential handling · 19 December 2026

**Configuration.** The downloaded service account is outside the workspace. Only its absolute path is in ignored local settings under GOOGLE_APPLICATION_CREDENTIALS. The local server in `server/local.ts` loads that setting and `server/db.ts` uses applicationDefault(). Vercel cannot use a Windows path. The validated JSON was sent over standard input to the CLI as a production-only Secret named FIREBASE_ADMIN_JSON. The same SDK initialization uses cert() on that host. No application code or Firestore policy changed. Avoid command-line values, verbose CLI traces and VITE prefixes for credentials. A long-lived private key requires rotation if disclosed. A keyless workload identity could remove that key management burden in a future deployment.

**Verification.** `scripts/check-admin.mjs` refuses emulator settings and other project IDs. It tests Auth with a random nonexistent UID, accepting only the specific user-not-found response, then reads an active retail document and its matching wholesale price. This avoids listing users, writing data or exposing a health endpoint. The release command `node scripts/stage-admin.mjs --verify-admin` adds the check to a clean stage and runs it after the build. The live production build succeeded. A failed connectivity check stops future releases using this option. This check depends on the seeded af-001 record and the current 80% price convention.

**Exclusions.** The existing Git and Vercel ignores match the downloaded filename. Both now also exclude the private demo login filename. The 26-file deployment allowlist omits keys and local settings. `scripts/audit-release.py` inspects nonignored and indexed files, public outputs, root logs, optional stage, APK entries and previous source archives. It can check deployment output in memory and produce a new source archive. It checks literal and selected encoded credential markers. It does not cover unrelated operating system logs, third-party retention or every possible transformation. A missing file or failed review blocks release.

## M22 · Live demo identities and role verification · 19 December 2026

**Provisioning.** A one-time operator action generated random IDs, synthetic addresses and distinct passwords for a customer, dealer applicant and admin. The login file is stored outside Git in a directory restricted to the current Windows user. No password is in these instructions. Only one new `access/{uid}` record was created, using create-only semantics after Auth registration. Its role is admin. The dealer identity remains unapproved and has not applied yet. This preserves the application's approval sequence for the recording. Do not rerun provisioning. To retire the demo, remove that admin grant, disable the dedicated identities and revoke their sessions under separate authorization.

**Live checks.** `tests/live-roles.mjs` uses in-memory Firebase sessions, fresh Chrome contexts and the deployed HTTPS admin. All three accounts signed in and out. The buyer and dealer applicant were denied admin access and wholesale reads. The admin opened Orders and read both catalog tiers. The protected status action has an authorization check before record validation in `server/handler.ts`. Sending an empty object produced 403 for both ordinary users and the expected 400 invalid-record response for the administrator. This proves the server read the live role without changing an order. A successful order mutation remains a separate acceptance step.

## M23 · Storefront and notification isolation · 19 December 2026

**Storefront.** `tests/live-store.mjs` serves the built mobile assets on loopback with live Firebase reads. It checks all retail cards against `src/catalog.ts`, compares the displayed amounts and image sheet positions, decodes the five image files and tests a detail and cart flow. It blocks the hosted mutation API and stops before the dealer application. This covers web rendering and cloud connectivity while the USB device is unavailable. Real Android rendering and native bridges are unverified.

**Alerts.** The dedicated customer UID is configured locally with delivery off. `tests/api.test.ts` replaces Messaging and fetch with in-memory fixtures and calls `server/alerts.ts` twice concurrently. The document creation guard reserves each channel once per order. Only the allowed buyer received simulated dispatches, with the same order reference and expected destination on each channel. An independent case covers disabled and failed channels. No actual FCM, EmailJS or TextBee dispatch occurred. The guard does not limit separate orders. Keep live delivery disabled except for the approved single order once no-cost delivery and destinations are verified.

## M24 · Physical device and live operations · 19 December 2026

**Device path.** The first USB install was rejected. After the owner confirmed readiness, the same signed APK installed normally and launched in 1,650 ms. A temporary ADB port forwarded only the app's debug WebView. The test used its rendered controls and a separate Chrome session on Vercel. Service requests went through the mobile Firestore client and rules. Dealer applications and status changes went through the deployed API. Observations and annotated scope are in [Android evidence](evidence/android/README.md). One hosted page load timed out before submission. Retrying the page after checking the application state worked. Neither approval nor booking was repeated.

**Order scope.** Razorpay was on hold. Neither buyer had an order. Instead of weakening `server/payments.ts`, changing Firestore rules or fabricating a captured payment, the operator used two explicitly approved temporary processing records. Both owner queries and the desk in `src/records.tsx` received the expected updates. Cleanup checked unique markers and owners before deleting the same two records. Native creation of a paid order is unverified.

**Registration regression.** The Android registration succeeded, but after sign-out the form stayed in registration mode because the gate retained its state. `src/session.tsx` resets that flag when the auth observer receives a user. `tests/registration.mjs` exercises creation, logout, sign-in and logout again without refreshing in the isolated emulators. It blocks external browser traffic. The first update preserved the customer session, launched in 1,477 ms and passed sign-out and sign-in on the device. `tests/live-roles.mjs` and `tests/live-store.mjs` gained an explicit --approved-dealer option. It preserves pre-approval assertions and separately checks the approved dealer's continued exclusion from admin.

## M25 · Notification consent and final APK · 19 December 2026

**Bug and cause.** On the intermediate APK, Android reported notification permission off while the customer had a device document. The native plugin can retain a registration callback before the Profile screen attaches. The listener had treated every callback as permission to save the token. Ordinary sign-out removed the demo customer's binding and a direct Firestore read confirmed removal.

**Fix and trade-off.** `src/account.tsx` now requires an explicit request and granted permission in the current Profile session. The listener checks the active Firebase identity and permission again before invoking `api('device')`. It clears local opt-in on unmount or registration error. Storing a persistent flag alone would risk reusing a prior buyer's consent. This design also ignores unsolicited token refresh events outside an opted-in Profile session. Re-enable if registration becomes stale. The protected server endpoint and delivery policy were unchanged.

**Regression.** `tests/registration.mjs` supplies a fake Capacitor bridge and intercepts the device endpoint in emulator-only Chrome. It tests unsolicited delivery both before and after a permission change, denial, explicit authorization and logout cleanup. The final physical build showed no binding before opt-in. After the phone owner allowed notifications, API registration and the protected customer device record were verified. No token text or login details are included in evidence. No messages were sent.

**UI.** A single search result displayed “1 items”. `src/mobile.tsx` now selects the singular label and `tests/production.mjs` checks it. The final phone build passed the same search. Seven changed client and test files passed formatting after correcting earlier wrapping in `src/session.tsx`. See [screenshots and timings](evidence/android/README.md). The hosted administrator did not require redeployment for these mobile fixes.

## M26 · Recurring n8n verification · 19 December 2026

**Decision.** A manual CLI success proves that the nodes execute but cannot establish that the scheduler wakes up. Waiting two real mornings would miss the working deadline. The test therefore checks calendar logic separately from timer execution. No change was made to the deployed API, production workflow export or social worker.

**Implementation.** `automation/compose.check.yaml` mounts `tests/n8n-timer.mjs` read-only. `tests/n8n.mjs` validates the inactive export, schedule, timezone, loopback URL, header authentication configuration and disabled retries. With `--timed` it checks the absence of an external interface, evaluates three dates through n8n's cron dependency, then accelerates the temporary copy. The timer harness starts n8n, queries its temporary SQLite execution records read-only and requires two successful trigger rows. Cleanup stops n8n and confirms the copy is unpublished. A random header and encryption key exist only for this profile. No live secrets are mounted.

**Flow and risk.** The Schedule Trigger calls the HTTP node, which posts to `automation/listener.ts`. Its test callback in `tests/daily-replay.mjs` controls the India date and intercepts provider requests from `automation/pipeline.ts`. The real worker selects a SKU, validates readiness, prepares copy and an image, checks upload delivery, simulates publishing and saves the result. A second call on the same date must reuse that record. Different test dates prevent a false pass where both timer events only return the same SKU. Static mock text and a reused JPEG cannot establish product accuracy. Keep one worker and its ledger across restarts.

**Outcome.** [Two timer executions and three calculated dates](evidence/n8n-timer.md) passed. Both repeated attempts were suppressed. The [runbook](automation/RUNBOOK.md) covers verification, startup, activation, pause and recovery. Separate live Meta GETs failed with code 200 and subcode 5258005. Check the account and app status before repeating GETs. The failure does not justify rotating secrets blindly or sending a test post. The previous single-post approval was consumed. Recurring publishing stays disabled.

## M27 · Single-device notification check · 19 December 2026

**Purpose and flow.** Isolate Android delivery while Razorpay is on hold. The existing consent flow in `src/account.tsx` registers a buyer device via the authenticated API. A local operator check used the existing `server/db.ts` Firebase Admin configuration, verified the dedicated buyer against the private demo account and read only the intended device token for message validation. Other demo accounts had no bindings. The send target is one device. No topic or order is involved. Enabling `server/alerts.ts` for an order could also trigger email and SMS, so the order gate stayed false.

**Configuration and safety.** Keep `GOOGLE_APPLICATION_CREDENTIALS` outside the repository, use the demo project and match `DEMO_BUYER_UID`. Never log the token, credentials, login data or unrelated notifications. The device must have been opted in by the customer. Signing out removes the binding. After a user change, verify consent again. Do not repeat an accepted or uncertain submission to obtain a better screenshot.

**Result.** The Android permission check passed before USB disconnected. The Firestore version matched the original registration time. [Validation-only preflight](TESTING.md) succeeded with HTTP 200. No delivery request was made during preflight. USB observation is pending. Preserve separate evidence for request acceptance, Android receipt and order-linked delivery.

## M28 · EmailJS confirmation and production settings · 19 December 2026

**Contract and design.** In normal operation `server/handler.ts` calls `alerts()` only for a newly created verified order. `server/alerts.ts` reserves one delivery record per order and channel. It compares the verified buyer with the configured UID before passing the server-selected address and confirmation text to EmailJS. The [EmailJS REST request](https://www.emailjs.com/docs/rest-api/send/) uses the public key as `user_id` and private key as `accessToken`. Template parameters are `to_email` and `message`. Using the server recipient avoids accepting arbitrary destinations from the browser. The server records acceptance separately from inbox receipt.

**Test choice.** With checkout on hold, a temporary local Node process imported the real adapter. A memory-only database supplied no push token. SMS configuration was absent from that process. Only that process enabled dispatch. An outbound guard allowed one matching EmailJS request and rejected other destinations or mismatched fields. A create-exclusive local receipt in ignored `tmp/` reserved the reference before network I/O. This protected against resubmission if the provider response was lost. The test avoided both a public test endpoint and a manufactured paid order. [The recipient confirmed the exact text](evidence/email-confirmation.md). This does not prove hosted checkout dispatch, a Firestore delivery write or an automated failure retry.

**Configuration.** All four EmailJS fields existed initially. The operator provided the missing `DEMO_EMAIL` and confirmed the two template variables and free allowance. The dedicated buyer UID matched the private account record. The CLI default team was not confirmed, so the first check stopped before writing. The linked Hobby team was selected explicitly. Six values passed through stdin as production-only Secrets. No client setting, payment setting, service account, production source code or Firestore rule changed. The project-wide alert switch stayed off.

**Release failure and recovery.** A direct redeploy of the existing build produced a functioning login page but the API crashed while loading jose through jwks-rsa. A READY status does not run the protected handler. The previous deployment was restored and retested. A fresh build from the earlier verified source stage used the existing `vercel.json` Node option explicitly at deployment. The staged CLI probe initially forwarded --cwd to curl, so the check ran from the linked directory instead. After the candidate passed all three method checks, the operator promoted it and verified the public alias. No evidence establishes why the direct redeploy differed. For future releases, check the staged API and repeat the role probes after promotion. [Commands and limitations](TESTING.md) cover the initial failed role probe and successful rerun.

## M29 · TextBee gateway and SMS receipt · 19 December 2026

**Configuration and consent.** The local presence check passed even though `DEMO_SMS` contained a domestic number. The operator confirmed the Indian destination and authorized the +91 prefix, SIM 1 and one included SMS. Only the prefix changed in the ignored file. A read-back verified the exact change. The configured device matched the authenticated TextBee lookup. It was enabled, had permission to send and reported two Indian SIMs in service with roaming off. The latest heartbeat before submission was 745 seconds old against a 30-minute interval. The actual send and receipt established connectivity more strongly than the heartbeat alone.

**Decision and data flow.** With checkout on hold, the local operator test invoked `server/alerts.ts` using the dedicated buyer and in-memory delivery records. It supplied no push token or email destination. Only this one process enabled dispatch. The SMS adapter built its regular single-recipient request. A temporary outbound guard checked the endpoint, key, recipient and exact body and added `simSlotIndex: 0` to this test request. The [TextBee API schema](https://api.textbee.dev/) numbers slots from zero. Pinning the slot avoids choosing the wrong SIM on a dual-SIM phone. The production adapter still relies on the TextBee preference or Android default. Recheck after a SIM swap. No permanent sending endpoint or order was added.

**Failure prevention.** Before the POST, the operator reserved the synthetic reference using exclusive file creation in ignored `tmp/`. The send was performed once, with redirects disabled. Later checks read only its batch. A lost HTTP response could still mean the gateway received the request. Inspect the gateway before considering any separately authorized retry. The 48-character text included a bullet. Reassess the number of SMS parts for longer text and confirm the carrier allowance separately from the free gateway quota.

**Outcome.** TextBee returned HTTP 201 for one recipient. The batch lookup matched the device, recipient, test reference, exact message and actual SIM slot. It reported one attempt, one delivery and no failures. Free counters fell from 50 to 49 daily and 300 to 299 monthly. The carrier allowance was operator-confirmed. No carrier billing record was accessed. See [redacted evidence](evidence/sms-confirmation.md). The recipient independently confirmed that the phone displayed the exact text. Payment, production order creation and hosted dispatch remain untested in this milestone.

**Release.** The three production-only Vercel secrets were passed by stdin on the verified Hobby project. The same audited 26-file source stage used for M28 was rebuilt with the explicit Node runtime flag and `--skip-domain`. The staged API passed before promotion. The public alias, all three roles and credential scans passed afterward. The persistent delivery gate remains off. No application source, Firebase rules, account permissions or payment settings changed.

## M31 · Admin favicon release · 19 December 2026

The previous production HTML lacked an icon link and the SVG returned 404. The latest local release already had the fix. `index.html` links to `/favicon.svg`. The admin build disables wholesale public-directory copying, so `vite.config.ts` copies just `public/favicon.svg`. The verified stage in `scripts/stage-admin.mjs` now has 27 files. Deploying a fresh stage keeps the older source snapshot from dropping the icon again.

Staged and promoted on the existing Vercel Hobby project. Both staged and public HTML linked the matching SVG. The public file returned HTTP 200 with image/svg+xml. Build security, release audit, sampled build and runtime logs, four linked assets, hosted login and all three role checks passed. Public API responses were 405, 401 and 204 for GET, unsigned POST and OPTIONS respectively. No production settings changed.
