# Configuration, release and demonstration

**Release baseline** · Firestore rules are deployed and 100 catalog records verified. Do not seed again. See the [mandatory checklist](CHECKLIST.md) for current blockers and [n8n runbook](automation/RUNBOOK.md) for activation, deactivation and restart. Keep credentials outside Git and chat.

## Configuration by responsibility

**Firebase CLI preflight.** From the repository root, run `npx firebase login:list` and `npx firebase projects:list`. If the intended identity is missing, use `npx firebase login:add <email> --interactive`, then select it locally with `npx firebase login:use <email>`. Check for a stale FIREBASE_CLI_ACCOUNT override. Use `npm run catalog:cli -- inspect aquaflow-c504d` to confirm the release and collection baseline before any write. Preserve the local rules snapshot. A management 403 calls for checking the CLI identity and IAM permissions before changing any client rules.

1. Put the Android Firebase registration for `com.aquaflow.store` at `android/app/google-services.json`. This file is ignored. In `.env.local`, copy the five VITE_FIREBASE names from `.env.example` and fill them from the registered **web** app (apiKey, authDomain, projectId, appId and messagingSenderId). Never use the Android app ID as the web app ID. Run `npm run check:config`. It reports presence and cross-project consistency without contacting Firebase. Missing server and payment settings produce a nonzero exit even if Firebase client fields pass.
2. Give only the API and seed process server credentials. Use GOOGLE_APPLICATION_CREDENTIALS with a local path outside the repository or FIREBASE_ADMIN_JSON as a server secret. Never prefix privileged settings with VITE_. Keep the web and Android clients and server on the same project. Use a separate demo project without real users.
3. After authorization, review and deploy `firestore.rules` and verify them against the target. Ensure the intended Firebase Auth admin account has a trusted `access/{uid}` document with role set to admin. Do not expose admin creation to clients. Run `npm run seed -- <project-id>` only after checking the configured demo project. This creates 100 documents in one create-only batch. An existing SKU aborts the batch. Never delete an existing catalog to force the seed.
4. Use the isolated Vercel release procedure below. `api/[action].ts` handles protected operations. Set VITE_API_URL to the final HTTPS origin without an /api suffix before the Android build. The hosted admin uses its own origin. Rebuild after changing any client configuration. Checkout requires RAZORPAY_KEY_ID beginning with rzp_test_ and RAZORPAY_KEY_SECRET on the server.
5. Alerts default off. Confirm a consenting DEMO_BUYER_UID and set the demo email and SMS destination, EmailJS service, template (to_email and message), public and private keys and TextBee device ID and API key. Enable only after approval. The buyer must register notifications from Profile. An accepted dispatch requires separate receipt evidence.
6. For n8n on the same host, import `automation/n8n.json` inactive. Configure the HTTP Header Auth credential with the Authorization header and a Bearer token matching SOCIAL_TRIGGER_SECRET (32 or more random characters). Start `npm run social -- --listen` on the same host only after scheduling approval. Loopback refers to the container itself if n8n is in Docker. Use host-local n8n for this configuration. Leave SOCIAL_PUBLISH_ACCOUNT empty until explicit publishing authorization, then match the confirmed Instagram account ID. Verify the next scheduled run, keep the host awake and retain sanitized evidence. Never erase an uncertain run record before checking Meta for an existing post.

### Vercel release procedure

The personal Hobby project is `aquaflow-c504d-admin`. Confirm the account and free plan before each release. Build with Node 24. The five public Firebase client settings identify the registered web app. Review their API restrictions using [Firebase's web key guidance](https://firebase.google.com/docs/projects/api-keys). Do not use a server or other provider key in a VITE variable.

1. Run `npm run build`, `node tests/build-security.mjs`, `npm test`, `npm run test:rules`, `npm run test:browser`, `node tests/production.mjs` and the live read-only Firebase checks. Resolve any failures before deploying. Check both project registrations, anonymous denial, the active rules and the 100 catalog documents.
2. Keep the linked Vercel CLI directory separate from upload inputs. The CLI can add a local OIDC token file when linking. Use a clean stage from `node scripts/stage-admin.mjs --verify-admin`, check for exactly 27 regular files including `public/favicon.svg` and no environment files. Only use a stage returned by a successful run. Set VERCEL_ORG_ID and VERCEL_PROJECT_ID for this shell from the verified project's local link metadata. Do not copy local environment files. Use `vercel deploy --prod --skip-domain --env NODE_OPTIONS=--experimental-require-module --cwd <clean-stage> --scope <verified-Hobby-scope>` and check the target before confirming.
3. Only the public Firebase settings are required to display the login. For privileged functions supply production-only private server settings through the project's protected environment settings. A Windows file path cannot be used by Vercel. Configure FIREBASE_ADMIN_JSON from the matching dedicated service account. Keep operator credentials, social accounts and local demo passwords out. Avoid shell arguments that include secrets. Leave alerts off. Redeploy after configuration changes.
4. Run `node tests/hosted.mjs https://aquaflow-c504d-admin.vercel.app`. Verify real buyer denial and trusted admin access separately with dedicated accounts. Do not treat a READY build as a functioning API. If the deployment regresses, restore a previously verified deployment through the project dashboard. If there is no known good deployment, restrict access while fixing the release. Rollback cannot reverse a database write or recall a notification.

### EmailJS configuration and release checks

The approved demo uses server-side EmailJS access. Configure the template's sole To field as `{{to_email}}` and include `{{message}}` in the body. Keep CC, BCC and auto-reply empty. The approved standalone test has already been delivered. Do not repeat it.

On the linked Hobby project the six Production Secrets are `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`, `EMAILJS_PUBLIC_KEY`, `EMAILJS_PRIVATE_KEY`, `DEMO_EMAIL` and `DEMO_BUYER_UID`. Keep these outside the frontend and source tree. For a new environment, pass each value on stdin to `vercel env add <name> --environment production --type secret --yes` with the verified scope and project. Check names, types and targets only. No `ENABLE_DEMO_ALERTS` setting is needed while dispatch is off. Enabling it affects all configured channels for the designated buyer, including push and SMS.

For this project use a fresh audited source deployment with `--prod --skip-domain --env NODE_OPTIONS=--experimental-require-module` before switching the public alias. The Node option mirrors `vercel.json`. Recheck compatibility when upgrading Node. A direct redeploy produced HTTP 500 during M28. Verify hosted Admin reads in the build log and use `vercel curl /api/status --deployment <candidate-id> -- --request GET` from the linked directory. Expect 405. Also verify anonymous POST 401 and OPTIONS 204. Promote the tested candidate only after these pass. Repeat the public smoke and role checks. On failure promote the last verified production ID and retest. A rollback restores the earlier deployment's environment snapshot and cannot recall a delivered email.

### TextBee SMS configuration

`TEXTBEE_DEVICE_ID`, `TEXTBEE_API_KEY` and `DEMO_SMS` are additional Production Secrets. Set them privately using the same stdin method as EmailJS. Use the approved international-format recipient and a server-only key. Never put these values in a client build, a URL shared in evidence or a screenshot.

Before any separately authorized order test, check gateway connectivity, SMS permission, SIM preference in TextBee and Android, roaming, free daily and monthly quota and the selected carrier's SMS allowance. The production adapter uses the gateway's SIM preference or the phone default. M29 pinned SIM 1 only for its isolated test. Keep automatic alerts off. The [one-time test](evidence/sms-confirmation.md) has been delivered. Do not replay it.

### Firebase verification and private operator files

For local development follow the [Firebase Admin setup](https://firebase.google.com/docs/admin/setup/). Keep the JSON outside the checkout. Configure only its path via GOOGLE_APPLICATION_CREDENTIALS in the ignored local file and leave FIREBASE_ADMIN_JSON empty. On Vercel use [Secret storage](https://vercel.com/docs/environment-variables/sensitive-environment-variables) in Production only. Use the CLI's stdin mode for FIREBASE_ADMIN_JSON with `--type secret --environment production`. Do not paste a value into command history, add it to the build inputs or run CLI debug logging. Check metadata without revealing values. Redeploy after a change.

The following PowerShell commands use Node 24 and Python 3. The dedicated account file is outside the checkout, under a user-only Windows directory. Set AQUAFLOW_DEMO_FOLDER for this terminal only. Never sync that folder or display login details during recording.

```powershell
$env:AQUAFLOW_DEMO_FOLDER = Join-Path $env:LOCALAPPDATA 'AquaFlow-Demo'
node scripts/check-admin.mjs
node tests/live-roles.mjs --approved-dealer
node tests/live-store.mjs --approved-dealer
python scripts/audit-release.py --stage <clean-stage>
```

Run the live browser checks only on the intended demo, with the built store, Chrome and port 4191 available. The dedicated dealer is now approved. Both commands expect wholesale access while still denying administrative access. Omit --approved-dealer only for an identity that has not yet applied. No orders or applications are created by these scripts.

Run `python scripts/audit-release.py --package AquaFlow-source-NEW.zip` with a new filename to generate a checked archive in tmp. The script requires local credential configuration, built clients and the debug APK. It checks the available build artifacts and reopens source archives. Pass Vercel inspect output to the script's --build-log mode through a pipe, without printing it. Use --runtime-log for recent function logs containing the status route. These checks look for known markers and cannot certify all provider retention. Review any failed scan privately before sharing.

If credentials are exposed, replace the affected key, update the local path and hosted Secret, redeploy and verify the new key, then revoke the old one in the project. If a demo password leaks, disable the account and revoke its sessions. Do not restore a compromised key during rollback.

### Checks with Instagram publishing disabled

Run `docker compose -f automation/compose.check.yaml run --rm --no-deps -T n8n-check` from the repository root with Docker Desktop running. This one-off container uses an isolated profile, loopback only and synthetic credentials. It tests the real daily worker with a provider replay and leaves the source schedule inactive. The optional `npm run test:n8n` harness expects the isolated local installation in `tmp/n8n-local` and a free port 8788. The tested path was Docker Compose.

The [one-time Midnight RO test](evidence/instagram-submission.md) has already published. Do not repeat it. The recurring workflow is inactive pending separate authorization. For a future live Docker setup, the container's loopback cannot reach a Windows-hosted worker. Use the same host network namespace for the worker and n8n or configure a private authenticated connection before activation. The disposable M14 instance used a one-time file exchange and has been removed.

- Keep server credentials in ignored `.env.local`, without a VITE_ prefix. Set INSTAGRAM_ACCOUNT_ID, INSTAGRAM_ACCESS_TOKEN and INSTAGRAM_API_VERSION=v27.0. Run `npm run check:instagram` to verify both grants, identity and remaining quota using GET requests to graph.facebook.com. No media is created.
- Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_AI_TOKEN for Workers AI, plus CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET for the signed upload. Run `npm run social:preview` only when ready to consume image generation quota and create a publicly accessible Cloudinary asset. Inspect the original, transformed JPEG and URL under ignored `evidence/private/`. The command refuses to replace a saved original and never starts the listener, reserves the daily slot or calls Meta.
- If Cloudinary explicitly rejects creation with 403, check the API key's asset create permission in the correct product environment. See [Cloudinary's role and permission scopes](https://cloudinary.com/documentation/permissions_overview). Once corrected, `npm run social:retry` retries the current India date and SKU from the saved Workers AI JPEG without another generation call. The retry refuses a previously saved delivery URL. If the upload timed out or only the download failed, check Cloudinary for an existing asset before retrying. An absent local URL alone does not establish that the upload failed.
- Check that the decoded image is 1080 × 1080 and represents the selected product. A preview is separate from the scheduled run, which generates its own image and caption.

Provider integration references include [Workers AI text](https://developers.cloudflare.com/workers-ai/get-started/rest-api/), [FLUX image generation](https://developers.cloudflare.com/workers-ai/models/flux-1-schnell/), [Cloudinary request signing](https://cloudinary.com/documentation/authentication_signatures) and [Razorpay verification](https://razorpay.com/docs/payments/payment-gateway/android-integration/standard/integration-steps/).

## Firebase operator checks

Use the intended Google account for the specific demo project. The CLI for this workspace is installed under `node_modules/.bin`. A successful browser authorization only confirms the Google login. Verify project membership and permissions independently. The web app key cannot authorize operator actions.

The CLI path uses the Firebase Tools version in the lockfile. The optional FIREBASE_CLI_ACCOUNT environment variable selects a signed-in account for the catalog helper only. Use the same account with the Firebase CLI's --account flag if necessary. Never put that operator account or its credentials into a client bundle.

1. Run `npm run catalog:cli -- inspect <project-id>`. It cross-checks both client registrations, reads the active default Firestore rules and lists top-level collection IDs. An existing release is saved with its source under ignored `tmp/firestore-before-*.json`. Review it for unrelated access requirements. If the read fails, resolve access before writing.
2. For an authorized release, run `npx firebase deploy --only firestore:rules --project <project-id>` with the intended account. This replaces the default database's client access policy. Reinspect and compare with `firestore.rules`. If a rollback is needed, restore the previous release from the Firebase console's rules history after checking its source against the snapshot. Never replace a restrictive policy with temporary public access.
3. Run `npm run catalog:cli -- seed <project-id>` once, or use the Admin SDK seed from the configuration checklist. Both derive the same documents from `scripts/seed-catalog.ts`. The CLI adapter requires a matching ruleset and no existing products or wholesale collection. It uses an atomic create-only commit. Run `npm run catalog:cli -- verify <project-id>` after any uncertain result. The read-back must match all 100 records. No automatic deletes, overwrites or partial repairs are performed.
4. Keep operational sign-in separate from the server runtime. The deployed HTTPS API uses its own production-only server credential. Do not copy Firebase CLI credentials to Vercel.

## Provider references and prerequisites

1. **Instagram and Meta.** The December 18 token passed read checks on graph.facebook.com v27.0 after the [M7 correction](DEVELOPMENT_LOG.md). Confirm the login method and permissions against [Meta's collection](https://www.postman.com/meta/instagram/collection/6yqw8pt/instagram-api). Recheck the account ID and quota before any approved public post.
2. **Android.** Check [Razorpay's supported wrapper](https://github.com/razorpay/razorpay-capacitor), [Capacitor's SDK matrix](https://capacitorjs.com/docs/v8/android/setting-target-sdk) and [Java requirements](https://capacitorjs.com/docs/updating/7-0). The v7 build targets API 35 and was built locally with JDK 23. Native checkout still needs a phone. Connect a developer-authorized Android device. A browser build cannot verify native payments or push.
3. **Firebase.** Prepare a dedicated Spark demo project. Enable email/password, Firestore and FCM. Register the Android package and web app. Match package name to Android configuration. Keep Admin credentials server-only. Validate owner and role rules in emulators before deploying them. The catalog is already seeded. Dedicated admin, customer and dealer identities are already provisioned. Review [Firebase pricing](https://firebase.google.com/pricing) and [Firestore quotas](https://firebase.google.com/docs/firestore/pricing).
4. **Razorpay and Vercel.** Verify access to test keys only and reject live mode. Store the verification secret and Firebase server credentials in server environment settings. The APK needs an HTTPS API base URL and public client configuration. Confirm [Vercel Hobby eligibility](https://vercel.com/docs/plans/hobby) and quota for this personal demo. Deploy admin and functions only to the approved demo target. Confirm unauthenticated requests cannot read private data. Configure the finalized URL before the candidate APK build.
5. **Daily post.** The [n8n runbook](automation/RUNBOOK.md) covers the verified Docker dry run and separate persistent setup. Before any separately approved activation, recheck [Workers AI quotas](https://developers.cloudflare.com/workers-ai/platform/pricing/) and [Cloudinary usage](https://cloudinary.com/pricing). Retain the [scheduled test evidence](evidence/instagram-submission.md) and leave the daily job inactive.
6. **Map and alerts.** Confirm [tile policy](https://operations.osmfoundation.org/policies/tiles/), attribution, cache behavior and app identification before using OSM standard tiles. Verify Android permission and FCM registration, an authorized email sender/template and a consenting SMS destination. [TextBee's gateway](https://textbee.dev/free-sms-api) uses an Android device and SIM. Confirm included carrier SMS before sending. A free API alone cannot guarantee free texts. Restrict demo sends to approved recipients. Do not log tokens, full addresses or phone numbers.

Refer to [the test ledger](TESTING.md) for the verified scope. Check remaining quotas and actual deliverability separately. If any provider fails, capture the failure and alternative in [the log](DEVELOPMENT_LOG.md). Keep independent work moving. Do not switch on billing.

## Release gates

- [ ] Record clean setup, lockfile, build and test commands, APK path, version, checksum and device result.
- [ ] Verify the live admin login and API against the same Firebase demo project as the APK. Confirm the catalog, test checkout, service desk and role restrictions.
- [ ] Resolve critical failures in [T01–T26](TESTING.md). Preserve redacted evidence. Use a synthetic address, demo identities and a clean recording desktop.
- [ ] Rehearse on the recording device. Pre-open phone mirror, admin, Firestore, notifications, workflow history and Instagram. Keep inbox previews and secrets out of frame.

## Recording rehearsal · 2 min 40 s target

| Time | What the evaluator should see |
| --- | --- |
| 0:00–0:08 | Phone, admin and Firestore side by side. |
| 0:08–0:28 | Customer sign-in, scroll the catalog, open a matching product photo and details. Show zoom or dark mode only if available. |
| 0:28–0:45 | Add an item, pick the delivery pin and confirm the address. |
| 0:45–1:10 | Complete Razorpay with a test card and show the receipt. |
| 1:10–1:30 | Keep the sequence continuous from payment. Hold the receipt, automatically updated admin list and Firestore record for about five seconds each. Point out the same order ID. No refresh, edits, cuts or speed changes. |
| 1:30–1:45 | Show the matching email, SMS and push just received. |
| 1:45–2:20 | Approve a pending dealer, sign in, show the lower price, place a bulk order and open history. |
| 2:20–2:40 | Show the daily trigger, a past scheduled execution and the corresponding Instagram image, caption and hashtags. |

Allow up to 20 seconds of overrun. The full recording must stay at or under 3 minutes. Screenshots alone do not meet the requirement.

## Submission checklist

- [ ] Prepare the project links, installable APK, live admin URL and viewable recording. Use the official invitation form to check any additional fields.
- [ ] Check viewer access in a signed-out browser. Use “Anyone with the link can view” for submitted Drive artifacts. Keep administrator credentials, data, secrets and signing keys private.
- [ ] Record T27, the final link checks and the actual submission status. No further Instagram publication is approved. One demo order may alert authorized recipients only after confirming no cost. Changing sharing permissions and submitting the form still require authorization.
