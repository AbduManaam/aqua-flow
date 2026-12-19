# Aqua Flow requirements and delivery plan

**Baseline** · 18 December 2026. The assignment brief, pages 1–3, defines the evaluation. The start estimate of 39 h 20 min at about 06:48 IST implies a working cutoff around **19 December, 22:08 IST**. This is an estimate. The official rule is 72 hours from receipt. The receipt timestamp has not been verified.

## Acceptance criteria

This is the original acceptance baseline. See [current status](DEVELOPMENT_LOG.md) and [results](TESTING.md). Demo data is acceptable. Provider success must be genuine.

| ID | User outcome required for acceptance | Checks |
| --- | --- | --- |
| F01 | Customer signs in, updates a private profile and signs out. A separate dealer entry point respects pending, approved and rejected decisions. Admin access is restricted. | T01–T04 |
| F02 | Customer browses at least 50 distinct purifiers, dispensers, pumps, filters and spares. Each opens details with a realistic matching image and price. Navigation works on Android. | T05–T06 |
| F03 | The same products cost less for approved dealers. Bulk quantities, edits, removal and cart totals remain correct. | T07–T09 |
| F04 | Customer or dealer can pin a location on a map, enter the delivery address and pay through Razorpay test checkout. Only verified payment creates a paid order. | T10–T14 |
| F05 | Both buyer roles can inspect their own orders and status. The Vercel admin can manage both types. One ID appears on Android, in Firestore and in the live panel without refresh. | T15–T17 |
| F06 | Customer requests service. Admin can view and update the request. The booking stays associated with its owner. | T18 |
| F07 | An order generates observable push, email and SMS alerts. Record each channel separately. Delivery failure must preserve the paid order. | T19–T22 |
| F08 | Every day a scheduler selects one product, generates a relevant AI image and AI caption with hashtags, hosts the image and publishes on Instagram without manual intervention. Prove a real scheduled run. | T23–T25 |
| F09 | Deliver a usable Android APK, live Vercel admin, accessible project links and a live walkthrough within three minutes. | T26–T27 |

## Constraints and priorities

The mobile and admin portion is worth 75 points. Core flows carry 30, visual quality and product imagery 15, architecture 10, Firebase 8, test checkout 5, map/address 4 and email/SMS 3. Automation carries 25 points split across scheduling (10), image (8) and caption/hashtags (7). The recording explicitly shows all three alert channels, checkout, map and real-time sync. Treat those as required demonstration steps even when a vendor appears only as a suggested tool.

Use zero-cost services, synthetic contacts under the tester's control, test payments only, least privilege, validated inputs and clear loading, empty, error and retry states. Exclude real fulfillment, live charges, commercial deployment, iOS delivery and unrelated inventory or analytics. Defer WhatsApp Status (+10) and polish extras (+5) until mandatory checks pass. Zoom and dark mode appear as recording examples within the polish bonus.

## Proposed time budget

Time boxes are measured from the start estimate and include tests and log updates. Advance a blocked task's independent work immediately. Preserve the final recording window.

| Elapsed | Target exit condition |
| --- | --- |
| 0–2 h | Approve design, verify SDK and first APK, identify demo device, confirm account access and start Meta permission setup. |
| 2–7 h | Prove automated publishing early using one catalog item and an authorized test account. Enable a real daily schedule in time to collect evidence. Build the store shell during provider waits. |
| 7–15 h | Prove identity, rules, dealer decisions, catalog, cart and first admin listener. Review the full image set. |
| 15–24 h | Verify pinned address, test checkout, payment integrity, both order histories and live admin sync. Deploy authorized demo early enough for device checks. |
| 24–30 h | Finish service desk, profile, notifications and automation evidence. Resolve critical integration failures. |
| 30–35 h | Clean build, install, run security and device regressions, review live deployment and rehearse. |
| 35–39 h 20 min | Freeze scope, record and inspect the demonstration, verify viewer links and retain a submission buffer. |

## Decisions still pending

- Local design and sensitive implementation approved. Live deployment, outbound messaging and publication remain outside that approval. See [architecture](ARCHITECTURE.md) for the affected trust boundaries.
- Verify access to demo accounts, device, free provider quotas and delivery recipients. Never substitute a simulated success screen for missing evidence.
- If a suggested service cannot run at zero cost, document the specific limitation, replacement and proof that the same outcome works.
