# Recurring n8n test · 19 December 2026

**Passed in isolation.** Two automatic Schedule Trigger executions reached the real Aqua Flow listener and daily worker. The external services were simulated. The test used Docker with no external network, n8n 2.49.9, an empty temporary database and a disposable header credential.

## Daily configuration

[The exported workflow](../automation/n8n.json) was inactive. It has one daily interval, hour 9, minute 0, timezone Asia/Kolkata. n8n's schedule conversion and cron library calculated these occurrences before the test changed its in-memory copy. The seconds offset depends on the workflow and node IDs.

| Date | Asia/Kolkata | UTC |
| --- | --- | --- |
| 19 Dec 2026 | 09:00:06 | 03:30:06 |
| 20 Dec 2026 | 09:00:06 | 03:30:06 |
| 21 Dec 2026 | 09:00:06 | 03:30:06 |

## Observed executions

The temporary copy ran every 20 seconds. These are the timestamps from its SQLite execution table. The worker used a different fixed India date on each call to test product rotation without waiting overnight.

| Execution | Mode | Status | Started UTC on 19 Dec | Stopped UTC | Simulated day | SKU | Same-day replay |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | trigger | success | 07:35:06.717 | 07:35:06.880 | 19 Dec | af-007 | Suppressed |
| 2 | trigger | success | 07:35:26.693 | 07:35:26.760 | 20 Dec | af-008 | Suppressed |

The anonymous POST returned 403. Both authorized calls selected a product, checked Meta permissions, identity and quota with fixtures, requested caption and hashtags and an image, signed the upload, fetched the public JPEG, created and polled a media container, simulated publishing and retrieved a permalink. Each replay returned the saved result without repeating those stages. n8n shut down, the copy was unpublished and the test checked its inactive state. The container was disposable.

The test reused a JPEG and synthetic text. It cannot verify visual fidelity for those two SKUs, provider uptime, unattended 24-hour operation or new live publication. The [previous public test](instagram-submission.md) used separately approved assets. No new content was published.

## Separate read-only provider checks

Workers AI model listing returned HTTP 200. Cloudinary usage returned HTTP 200 and reported 0.18 of 25 credits on Free. These checks did not generate or upload assets. Graph API v27.0 returned HTTP 400, code 200, subcode 5258005, “API access blocked” for permissions, account identity and publishing quota. The response did not establish token expiry or the underlying reason. Live readiness remains blocked. Review the Meta app dashboard and account status, then rerun the read-only check before considering separate publishing approval.

[Reproduction and operating instructions](../automation/RUNBOOK.md) · [Timer assertions](../tests/n8n-timer.mjs) · [Provider fixtures](../tests/daily-replay.mjs)
