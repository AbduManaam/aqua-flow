# Aqua Flow · Mandatory completion checklist

**19 December 2026 · Round 1** · [Detailed test ledger](TESTING.md) · [Deployment instructions](DEPLOYMENT.md) · [Technical interview log](DEVELOPMENT_LOG.md) · [Phone evidence](evidence/android/README.md)

The assignment allows 72 hours from receipt. The earlier working cutoff was 19 December around 22:08 IST. Confirm it against the actual invitation. No completion percentage or predicted score is assigned.

## Remaining work in dependency order

| Priority | Required outcome | Verified so far | Remaining acceptance check |
| --- | --- | --- | --- |
| 1 | Live Firebase identity and access | Auth project, Android and web registration match. Rules deployed, 50 products and 50 prices verified, anonymous read denied. | Three live sign-ins verified. Only the trusted demo admin can open the desk. The dealer applied on Android and was approved from Vercel. A new pending applicant will be needed for a fresh recording. |
| 2 | Live Vercel admin and protected API | [Vercel Hobby demo](https://aquaflow-c504d-admin.vercel.app) deployed. Hosted login, response headers and GET 405, POST 401 and OPTIONS 204 passed. All eight local rules tests passed. | Server credentials deployed and tested. Customer and applicant received 403. The admin assigned a real demo booking and updated both temporary QA orders. Record the native test order sequence separately. |
| 3 | Android customer, dealer and admin | [Device evidence](evidence/android/README.md) covers installation, login, all 50 details, pricing, both carts, pin and address, live service assignment, dealer approval, role isolation and QA status updates. | Profile frame pacing and recovery. Complete real test-mode checkout and paid order synchronization only after the hold is lifted. |
| 4 | Razorpay test payments (on hold) | Local tests cover test-key restriction, amount, order binding, signature, capture and duplicate callbacks. The checkout UI passed simulated cancellation, decline, capture retry and order sync. | After the hold is lifted, supply test keys, use native Android test checkout, verify capture and one order on all three surfaces. Exercise cancel, decline and retry. No real payment. |
| 5 | Push, email and SMS | [Android push received](evidence/android/17-fcm-test.png), [email received](evidence/email-confirmation.md) and [SMS received](evidence/sms-confirmation.md). All three standalone tests passed. | Verify all three against one matching checkout order after the payment hold is lifted. |
| 6 | Instagram daily automation | [Single approved scheduled post](evidence/instagram-submission.md). [Two automatic timer runs](evidence/n8n-timer.md) passed with simulated providers and dates, distinct products and duplicate prevention. Daily 09:00 IST verified. | Live Meta GETs returned “API access blocked”. Resolve the restriction, then recheck permissions, account and quota. Recurring publishing stays off. Any new post needs separate approval. |
| 7 | Live demonstration and submission | [Recording plan](DEPLOYMENT.md) and evidence files prepared. | Rehearse, record, verify link permissions while signed out, and submit through the invitation form. |

## Manual setup needed

Keep secrets out of chat, client code, screen recordings and Git. Use the ignored local file for local checks. A local value is not automatically configured on Vercel.

1. **Phone.** The installed APK displayed the approved push. Do not resend it. Signing out removes the buyer's device binding. After switching accounts, opt in again from Profile before testing order alerts.
2. **Demo accounts.** Three operator-provisioned identities and a synthetic signup customer exist. The dedicated dealer is approved. Keep the private operator file out of recordings and shared links. Required roles are customer, dealer applicant and administrator. The trusted administrator record is `access/{uid}` with `role` set to `admin`. A separate pending applicant is useful for rejection. Do not give admin access to a buyer.
3. **Firebase server.** Configured locally and on Vercel for aquaflow-c504d. Auth and Firestore passed. FCM validation and actual standalone Android receipt passed. For local checks set `GOOGLE_APPLICATION_CREDENTIALS` to the private JSON path outside the repo. For this hosted API use the matching JSON as a private `FIREBASE_ADMIN_JSON` environment variable. Do not upload a key file or use operator CLI tokens. The five existing `VITE_FIREBASE_*` settings are public app configuration and also belong in the hosted build.
4. **Razorpay on hold.** Only after resumption, put the matching test pair in `RAZORPAY_KEY_ID` starting with `rzp_test_` and `RAZORPAY_KEY_SECRET` in server settings. Verify test capture before recording. No live keys.
5. **Vercel.** The free demo is deployed with the five Firebase client fields and a production-only Admin Secret. Local `VITE_API_URL` now points to the verified alias. Use the [release procedure](DEPLOYMENT.md) for production-only server settings. Leave the hosted admin on its own origin. Do not add any social credentials.
6. **Alerts.** EmailJS, TextBee, the dedicated buyer and both destinations are configured locally and as production-only Vercel Secrets. The standalone email and SMS approvals are spent. Keep delivery off. Before a separately authorized order test after the hold, recheck the active sending SIM, carrier allowance, quotas, recipient consent and phone registration. Follow the [release safeguards](DEPLOYMENT.md). Disable and redeploy after the authorized order before another checkout.
7. **Meta.** Review app dashboard restrictions and account status. After any required action, run `npm run check:instagram` for read-only checks. Keep the [workflow](automation/RUNBOOK.md) unpublished and leave the publishing account gate empty.
8. **Submission.** Prepare the invitation form and a viewer-accessible project link. Share only reviewed files. Never share the whole working directory, local environment, CLI state or private evidence.

Run `npm run check:config` to check local settings without printing them. This does not verify remote credentials, deployment or delivery.

## Recording acceptance

Target 2:40 and stay under 3:00. Show phone, hosted admin and Firestore together. Demonstrate customer login, catalog and detail, cart, map pin, test payment, then an uninterrupted normal-speed sync segment. The matching order ID must appear without refreshing admin. Hold each view about five seconds. Show the three received alerts, dealer approval, dealer login, wholesale price, bulk order and history. Finish with the n8n Schedule Trigger, past scheduled execution evidence and Instagram permalink. The temporary M14 profile was removed. The retained execution row is documented, but a persistent editor history has not been demonstrated. Do not create another public post for the recording. Verify every submitted Drive link as “Anyone with the link can view”.

WhatsApp Status and UI bonuses are deferred while mandatory items remain.

## M30 · Android push received · 19 December 2026

The connected phone's signed-in customer matched the only configured demo registration. Android notification permission was granted for the installed profile. The simulated Home key was rejected, so the test opened the normal Home activity to background the app. A guarded, single-device FCM HTTP v1 request returned 200 at 14:30:18 IST. Android showed **Push notification test · AF-7319**. The matching notification alone was captured at 14:30:27 IST. No retries, payment, order or other messages. This supersedes the earlier USB blocker in T19. The order-triggered part of T19 is still open.

![Aqua Flow Android notification AF-7319](evidence/android/17-fcm-test.png)

## Remaining work · manual handoff

Run only the checks still needed. Start PowerShell in the Aqua Flow repository. The existing APK and admin deployment already work. Keep the current build if source and API origin are unchanged.

```powershell
$env:Path = "$PWD\tmp\toolchain\node_modules\node\bin;$PWD\tmp\toolchain\node_modules\.bin;$env:LOCALAPPDATA\Android\Sdk\platform-tools;$env:Path"
$env:AQUAFLOW_DEMO_FOLDER = Join-Path $env:LOCALAPPDATA 'AquaFlow-Demo'
$admin = 'https://aquaflow-c504d-admin.vercel.app'
$apk = 'android\app\build\outputs\apk\debug\app-debug.apk'
adb devices
adb shell am start -W -n com.aquaflow.store/.MainActivity
```

1. **Final phone walkthrough.** Sign in as the customer. Check a catalog detail, search, keyboard overlap, cart quantity and total. Move the map pin, confirm the typed address and check it survives navigation. Briefly disconnect and reconnect to check recovery. Keep the existing service assignment evidence. Prepare a fresh pending dealer through the normal application screen before recording. Do not change the existing approved dealer back to pending.
2. **Instagram.** Review any restriction in the Meta dashboard. After resolving it run `npm.cmd run check:instagram` for read-only checks. Keep the schedule unpublished. Show `automation/n8n.json` at 09:00 Asia/Kolkata, the [scheduled execution](evidence/instagram-execution.json) and [existing post](https://www.instagram.com/p/DhFsxmFoGf9/). The [two automatic dry runs](evidence/n8n-timer.md) used fixtures. No further public post is approved.
3. **Only after lifting the Razorpay hold.** In Vercel → aquaflow-c504d-admin → Settings → Environment Variables, store the matching test-only RAZORPAY_KEY_ID (rzp_test_) and RAZORPAY_KEY_SECRET as Production Secrets. Keep ENABLE_DEMO_ALERTS absent or false during rehearsal. Use the staged release commands below for each environment change. Never enter live payment details. Check cancel and decline create no confirmed order. Retry in test mode. Confirm capture in the Razorpay test dashboard, one order, correct total, buyer history and the same ID on admin and Firestore. Reconcile any uncertain result before retrying.
4. **Order alerts and dealer.** Before the single authorized customer order, recheck recipients, SIM preference, free allowance, quotas and Profile notification opt-in. Only then set ENABLE_DEMO_ALERTS=true in Production and release. Keep other checkouts paused. Show push, email and SMS with the same order ID. Check the corresponding deliveries records. If one is missing, inspect provider status before any further action. Restore false and release before the dealer checkout. Approve the pending dealer in the admin panel, sign in as that dealer, verify wholesale pricing, bulk checkout and history. Check isolation and admin status sync without refreshing.
5. **Recording.** Use the [timed plan](DEPLOYMENT.md). Arrange Android, hosted admin and Firebase Console → Firestore → orders together. Hide credentials, unrelated notifications and personal details. Use a desktop recorder such as OBS with a mirrored phone, or film the phone and monitor together. Start recording before customer sign-in. Keep payment through live sync continuous at normal speed. Hold the three matching IDs for about five seconds per view. Pause outside the sync segment while disabling alerts before the dealer order. Finish with the existing Instagram proof. Watch the exported MP4 and verify the 3-minute limit.
6. **Submission.** Check the original invitation for the deadline and exact required fields. Package the current source using the last block. Upload only the audited ZIP, existing APK, recording and any other required reviewed artifacts. Set submitted Drive files to Anyone with the link → Viewer. Open each in a signed-out window and verify downloads and video playback. Enter those links, the live admin URL and the existing Instagram permalink where requested in the invitation form. Submit once and save the confirmation. Never share the workspace, operator folder, .env.local or Firebase JSON.

### Release commands for later environment changes only

Use the already linked CLI on this PC. Confirm the project and Hobby team first. Use the same PowerShell session throughout. Keep secrets out of command arguments. Do not run this block during the hold.

```powershell
$vc = "$env:LOCALAPPDATA\npm-cache\_npx\6e7471fd771cfa6d\node_modules\vercel\dist\vc.js"
$linkDir = (Resolve-Path 'tmp\admin-release-nmyqFh').Path
$link = Get-Content "$linkDir\.vercel\project.json" -Raw | ConvertFrom-Json
if ($link.projectName -ne 'aquaflow-c504d-admin') { throw 'Wrong project' }
$env:VERCEL_ORG_ID = $link.orgId
$env:VERCEL_PROJECT_ID = $link.projectId
$teams = node $vc teams ls --json --cwd $linkDir | ConvertFrom-Json
$team = @($teams.teams) + @($teams) | Where-Object { $_.id -eq $link.orgId -and $_.plan -eq 'hobby' }
if (@($team).Count -ne 1) { throw 'Check linked Hobby team' }
$stage = node scripts/stage-admin.mjs --verify-admin
if ($LASTEXITCODE) { throw 'Stage failed' }
python scripts/audit-release.py --stage $stage
if ($LASTEXITCODE) { throw 'Audit failed' }
node $vc deploy --prod --skip-domain --force --yes --env NODE_OPTIONS=--experimental-require-module --cwd $stage --scope $team.slug
```

Copy the new candidate URL from the successful deployment output. Check the build log for successful Firebase Admin reads. Run the following in the same shell.

```powershell
$candidate = Read-Host 'New candidate HTTPS URL'
if ($candidate -notmatch '^https://aquaflow-c504d-admin-[a-z0-9-]+\.vercel\.app$') { throw 'Check candidate URL' }
Push-Location $linkDir
try {
  node $vc curl /api/status --deployment $candidate -- -i -X GET
  node $vc curl /api/status --deployment $candidate -- -i -X POST -H 'Content-Type: application/json' --data '{}'
  node $vc curl /api/status --deployment $candidate -- -i -X OPTIONS
} finally { Pop-Location }
```

Proceed only for HTTP 405, 401 and 204 respectively. Save the previous working deployment URL first. If post-promotion checks fail, restore it from Vercel Deployments and retest. A rollback can also restore an earlier alert setting.

```powershell
node $vc promote $candidate --scope $team.slug --cwd $linkDir --yes
if ($LASTEXITCODE) { throw 'Promotion failed' }
node tests/hosted.mjs $admin
if ($LASTEXITCODE) { throw 'Check public API before proceeding' }
node tests/live-roles.mjs --approved-dealer
```

### Final packaging

Run once after the last changes. The M29 archive predates this screenshot. The audit uses the private operator folder configured above and does not include it in the archive.

```powershell
$zip = 'AquaFlow-source-final-' + (Get-Date -Format yyyyMMdd-HHmmss) + '.zip'
python scripts/audit-release.py --package $zip
if ($LASTEXITCODE) { throw 'Do not submit until the audit passes' }
Get-FileHash -Algorithm SHA256 -LiteralPath $apk, "tmp\$zip"
```
