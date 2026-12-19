# Aqua Flow daily workflow

**Current state** · The repository schedule is inactive. The previous single Instagram authorization is spent. Do not republish that post. The live activation instructions below are for a separately approved recurring run.

## Safe verification

Start Docker Desktop and run this from the repository root.

```powershell
docker compose -f automation/compose.check.yaml run --rm --no-deps -T n8n-check
```

The container has no external network. Only the workflow, listener, daily worker, catalog, validation code, test files and reference JPEG are mounted read-only. No environment file or production credential is mounted. The harness imports a temporary copy, verifies one daily interval with hour 9, minute 0 and timezone Asia/Kolkata, and uses n8n's own conversion to check the cron minute. Seconds may vary by node key. 09:00 IST is 03:30 UTC.

The CLI uses a manual entry in the temporary copy. An anonymous request must get 403. One authorized POST reaches the real listener and calls `daily()` twice at the same fixed date in a temporary folder. [The replay](../tests/daily-replay.mjs) uses test-only values and intercepts every provider request, including the Meta permission and quota checks. It asserts the prompt inputs, image, caption, three hashtags, signed upload, JPEG retrieval, container, polling, simulated publication and permalink. The second call must return the previous record without generating or publishing again. The next India day must select another SKU. No model inference or external write takes place.

Expected output includes `"sku":"af-006"`, `"duplicateSuppressed":true` and one authenticated CLI call. The [single real scheduled execution](../evidence/instagram-submission.md) used approved assets prepared earlier. The dry run checks orchestration separately from provider availability.

### Repeat the automatic timer test

Run this in PowerShell from the repository root. The test requires Docker and refuses to start the timer when it finds an external network interface.

```powershell
docker compose -f automation/compose.check.yaml run --rm --no-deps -T n8n-check --experimental-strip-types /tmp/tests/n8n.mjs /usr/local/bin/n8n --timed
```

The test calculates three daily occurrences at 09:00 IST before replacing the interval on the temporary copy with 20 seconds. It starts n8n in a disposable profile and expects two successful executions in trigger mode, two different SKUs on simulated days, and suppression of both same-day duplicates. It then stops the process, unpublishes the copy and checks that it is inactive. The source workflow stays unchanged. See [execution times and provider checks](../evidence/n8n-timer.md).

**Live readiness is blocked.** On 19 December the Meta permission, account and quota requests all returned “API access blocked”. Review the Meta app dashboard and account status. Rerun `npm run check:instagram` after the restriction is resolved. Keep the workflow unpublished and the account gate unset. A successful dry run does not clear this restriction or authorize a post.

## Start the local instance without activating the daily job

Use two PowerShell terminals on the same Windows machine. The receiver only listens on 127.0.0.1:8788. The test container's localhost is separate from Windows. Use this dedicated Windows profile for the persistent setup. Do not reuse a disposable test profile. Node 24 is required for this project.

In terminal A, from the repository root, start the isolated local n8n CLI already installed on this machine. Keep the database and encryption key together and outside source control. If setting a custom encryption key, supply it securely before first startup and keep it stable. Do not print or commit it.

```powershell
$env:N8N_USER_FOLDER = Join-Path $HOME '.aquaflow-n8n'
$env:N8N_LISTEN_ADDRESS = '127.0.0.1'
$env:GENERIC_TIMEZONE = 'Asia/Kolkata'
$env:N8N_DIAGNOSTICS_ENABLED = 'false'
$node = '.\tmp\toolchain\node_modules\node\bin\node.exe'
$cli = '.\tmp\n8n-local\node_modules\n8n\bin\n8n'
& $node $cli --version
& $node $cli start
```

The local paths are ignored dependencies. On a fresh machine provide Node 24 and a compatible self-hosted n8n installation. The verified Docker test uses n8n 2.49.9. Only the local CLI version and SQLite binding have been checked on Windows. Review updates before operating a persistent instance.

Open the local editor at http://127.0.0.1:5678 and secure the owner login. Import [n8n.json](n8n.json) once, save it unpublished, and check for duplicate workflows. Retain successful and failed executions. The node named Generate and publish must use an HTTP Header Auth credential with name Authorization and value Bearer followed by a space and the same random secret used by the listener. Never put the literal credential into an exported workflow.

## Activate only after separate approval

1. Verify available free quota, account identity, the intended SKU and that today's ledger has no conflicting post. Use `npm run check:instagram` for live GET checks and `npm run social` for offline selection. Confirm the preview for other SKUs before relying on automated output.
2. In ignored `.env.local`, configure the five Cloudflare and Cloudinary settings, INSTAGRAM_ACCOUNT_ID, INSTAGRAM_ACCESS_TOKEN, INSTAGRAM_API_VERSION=v27.0 and SOCIAL_TRIGGER_SECRET using at least 32 random characters. Use a password manager for the matching header credential. Only after approval set SOCIAL_PUBLISH_ACCOUNT to the exact numeric target ID.
3. In terminal B, from the same repository root and using Node 24, run `npm run social -- --listen`. Keep only one listener and retain the same `.social-runs/` directory. Check the loopback endpoint without authorization. It must return 403. Do not issue an authenticated test POST to a live listener.
4. In terminal A's editor confirm 09:00 every day in Asia/Kolkata, no manual test node and retries off. Publish the workflow once. Leave both processes running, the computer awake and networking available. Inspect Executions after the next 09:00. Record the mode, time, SKU, media ID and permalink. Never click Execute on an armed workflow for rehearsal.

## Deactivate, restart and recover

- **Pause** by unpublishing the workflow first. Check for an in-flight execution. Once it finishes, stop the listener with Ctrl+C, clear SOCIAL_PUBLISH_ACCOUNT in the ignored file and leave the workflow unpublished. Editing the file alone does not change a running process. Stop n8n with Ctrl+C if desired.
- **Restart** with the same profile and encryption key. For a planned restart, unpublish before shutdown, start n8n with the terminal A block and verify the saved workflow and credentials. Only if authorization is still valid, restart terminal B, verify the gate and then republish. An unplanned restart can resume previously published triggers. Keep the receiver stopped until the account, date record and last execution have been reconciled.
- **Recover** by checking the local ledger and Meta media list first. A published record returns the previous result. Any unresolved record blocks another attempt. Do not delete it to force a retry. A missed run is not permission to make a second post. Keep one worker host because the local file lock cannot coordinate independent machines.
