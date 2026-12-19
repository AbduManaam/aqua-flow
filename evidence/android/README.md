# Physical Android test evidence · 19 December 2026

**Scope.** M2104K10I, Android 13 (API 33), 1080 × 2400 display. The installed Capacitor debug app used a 392 × 842 CSS pixel viewport with the keyboard hidden. The desktop browser used the [live operations desk](https://aquaflow-c504d-admin.vercel.app). Screens show the app WebView or the hosted desk. Selected fields are hidden for privacy. All account, address and service data were synthetic.

## What ran on the phone

| Scenario | Evidence | Result |
| --- | --- | --- |
| Registration and login | [Registration](01-login.png) · [Catalog](02-catalog.png) | Created a new customer via Android. Firebase Auth lookup succeeded. No privileged role record was created. Signed out and signed back in. |
| Customer | [Detail](03-detail.png) · [Cart](04-customer-cart.png) · [Map](05-map.png) | 50 retail prices and image positions matched. Five sheets decoded. Two Pearl Wall RO units totaled ₹23,980. Address retained after moving the pin. Six map tiles loaded. No payment. |
| Service | [Open](06-service-open.png) · [Assigned](07-service-assigned.png) · [Admin](08-admin-assigned.png) | One request matched on the phone, Firestore and hosted desk. Submit to desk took 1,027 ms. Admin assignment to phone took 6,823 ms. No refresh. The test request remains assigned. |
| Dealer | [Pending](09-dealer-pending.png) · [Desk](10-admin-dealer.png) · [Approved store](11-wholesale.png) | Pending account had no storefront. Verified the exact applicant in Firestore and approved from the hosted desk. Wholesale access arrived on the phone and survived re-login. |
| Wholesale | [Bulk cart](12-bulk-cart.png) · [Map](13-wholesale-map.png) | 50 wholesale amounts matched the protected price schedule. Ten units at ₹9,592 totaled ₹95,920. Changed the pin, retained the address and cleared the cart before payment. |

## Temporary records for history and status testing

**These screenshots demonstrate status synchronization only.** Neither account had an order. With permission, a create-only batch inserted exactly two temporary processing records. Their labels explicitly identify them as QA fixtures. There was no payment, checkout receipt, physical shipment or notification. They cannot demonstrate the assignment's payment-to-order sequence.

| Role | Processing | Shipped status on Android | Observed click-to-update time |
| --- | --- | --- | --- |
| Customer | [Before](qa-customer-before.png) | [After](qa-customer-after.png) | 1,459 ms |
| Dealer | [Before](qa-dealer-before.png) | [After](qa-dealer-after.png) | 1,941 ms |

[Both on the hosted desk](qa-admin-both.png). Each buyer saw only the corresponding record. The admin changed both statuses. A direct Firestore read confirmed each change. Cleanup matched the unique run marker and buyer, checked the document version and deleted only those two records. Both reads then returned absent. The desk removed both entries and Android returned to an empty order history. These are single observations including browser automation and network delay.

See [test ledger](../../TESTING.md) for build-specific results, known limitations and the remaining recording requirements.

## Final APK verification

[Persisted assignment](14-final-assignment.png) · [FCM registration](15-push-registration.png) · [Final Android catalog](16-final-catalog.png)

The final APK launched in 959 ms. The installed package hash matched the local build. We signed in as the approved dealer, signed out, then signed in as the customer. No customer device record existed before opt-in. After explicit permission, the application received a token and the server returned 200 for registration. Firestore contained a valid-length token for the customer and no dealer binding. No push notification was sent. Signing out removes the binding. Register again before the authorized notification test if switching users.

Opening all 50 detail screens and returning to the grid through programmed WebView clicks showed matching names and image positions with no horizontal overflow. The median delay from click to the second animation frame was 34 ms and the maximum was 38 ms. This measures a scripted render loop, not physical touch latency. Android gfxinfo reported 46 janky frames out of 242 (19.01%) over the wider run and a 53 ms 95th percentile. The app remained responsive, but frame pacing needs more profiling. The sampled final process logs contained no crash, ANR or uncaught JavaScript error markers.

Earlier screens and the live status tests came from the initial candidate. The final APK received the targeted regression checks above. The two temporary orders were not recreated for a second pass.

## FCM validation · 19 December 2026

The registration screenshot shows the customer's opt-in stage. The [test ledger](../../TESTING.md) records a successful validation-only request at 13:12 IST. The phone disconnected from ADB before delivery. Receipt and a screenshot of the notification remain pending.
