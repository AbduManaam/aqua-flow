# Aqua Flow architecture

**Status** · Implemented in local source. Emulator coverage and unverified provider behavior are distinguished in [the development log](DEVELOPMENT_LOG.md). No production services are assumed.

## Decisions and alternatives

| Area | Choice and reason | Alternative and trade-off |
| --- | --- | --- |
| Android | React, TypeScript, Vite and Capacitor. Reuse web tooling and validation, with native bridges for checkout and push. Start by checking Capacitor 7 against the published Razorpay wrapper and SDK 35. | React Native has a native component model and a Razorpay SDK. Switch early if the wrapper cannot build or return payment callbacks. Avoid maintaining two Android implementations. |
| Admin | Separate React build on Vercel with Firebase authentication and Firestore snapshot listeners. | Polling is simpler to prototype but adds reads and delays the required live update. |
| Backend | Small Node functions deployed with admin for privileged operations. Firebase Auth and Firestore on Spark, FCM on Android. | Client-only writes cannot safely check a payment secret. A separate always-on API increases deployment work. |
| Catalog and map | Package optimized, reviewed product photos with the APK where practical. Store SKU metadata in Firestore. Use Leaflet, a policy-compliant tile source, visible attribution and an address field alongside the pin. | A CDN reduces APK size but adds a network dependency. Reverse geocoding adds quota and privacy concerns and is unnecessary for typed address confirmation. |
| Promotion | Local n8n schedule, one AI provider for both generation tasks where possible, Cloudinary for a public image and Meta for publication. | A code scheduler is a fallback if n8n is unavailable. It must still provide a visible schedule and execution history. Document any substitution. |

## Data flow and authorization

1. The Android and web clients sign in with Firebase email/password. A dealer application starts pending. Admin identity is provisioned out of band. A login tab never grants a role.
2. Firestore rules limit each read and permitted edit. The API verifies the Firebase ID token, loads the current role and validates the operation independently. [Firebase server libraries bypass Firestore rules](https://firebase.google.com/docs/firestore/security/insecure-rules). An admin screen guard cannot protect an API.
3. The storefront loads retail data and requests wholesale records only for approved dealers. Clear cart, subscriptions, cached role data and push registration on account change. Recheck approval when quoting. Preserve the accepted price for a legitimate in-flight payment.
4. A user submits SKUs, quantities, address and pin. The server computes integer paise totals and saves a checkout attempt bound to the UID. Native Razorpay runs only with test keys. Verify callbacks against the stored provider order ID and confirm provider amount, currency and capture on the server.
5. Atomically finalize once per attempt and provider payment. The resulting Firestore order ID drives the receipt, owner history and admin listener. A repeated verification returns the same ID. A payment awaiting confirmation stays pending. Reconcile ambiguous results before allowing another payment.
6. After commit, dispatch alerts independently to approved demo recipients. Record per-channel outcomes. Failed alerts do not roll back orders. Provider acceptance and observed delivery are separate checks.
7. Admin manages status changes and dealer decisions. Owner-filtered listeners show updates. Unsubscribe on exit and surface permission or connection errors. Booking writes are independent of payment.

## Firestore documents

| Path | Essential fields | Access intent |
| --- | --- | --- |
| `profiles/{uid}` | name, phone | Owner reads and edits only allowed fields. Delivery details are attached to attempts and orders. |
| `access/{uid}` | role, dealer decision, decision time | Owner reads own state. Admin reviews applications. Trusted writes only. |
| `products/{sku}` | name, category, image reference, description, retailPaise, active | Catalog reads, trusted seed writes. Public marketing data contains no customer data. |
| `wholesale/{sku}` | wholesalePaise | Approved dealer or admin reads. Separate documents prevent disclosure through retail reads. |
| `attempts/{id}` | UID, request key, line snapshots, address, pin, amount, currency, provider order ID, state | Server only. Bind the request key to owner and payload. Expire stale attempts safely. |
| `orders/{id}` | buyer UID, buyer type at sale, lines and prices at sale, amount, delivery data, status, timestamps | Owner or admin reads. Trusted writes only. Never rebuild history from current prices. |
| `payments/{providerPaymentId}` | attempt ID, order ID | Server-only uniqueness record created in the order transaction. |
| `serviceRequests/{id}` | owner UID, product, issue, requested date, status | Owner creates valid open requests and reads own records. Admin manages status. |
| `devices/{uid}` | FCM token | API writes one token per user. Explicit logout deletes it. No client reads. |
| `deliveries/{id}` | order ID, channel, state | Server only. Derive the ID from order and channel. No automatic retries yet. |

Owner-filtered queries sort on the client by server creation time. There are no custom indexes. Unspecified paths are denied. The app never asks for raw card details. Use synthetic data and remove stale demo records after evaluation. Expiration, reconciliation jobs and pagination remain planned.

## API contract

The Vercel entry `api/[action].ts` and loopback adapter `server/local.ts` use `server/handler.ts`. Send JSON with Firebase bearer tokens. All prices come from server records. Validation errors return 400, missing identity 401, denied access 403, state conflicts 409 and provider failure 503. A safe error message is returned. Correlation IDs are future work.

| Operation | Request → result | Gate |
| --- | --- | --- |
| POST `/api/apply` | empty object → ok | Signed-in applicant. Identity and email from token. |
| POST `/api/decide` | id, decision (approved or rejected) → ok | Admin, pending application only |
| POST `/api/checkout` | requestKey, lines containing sku and quantity, expectedAmount, address containing text, lat and lng → attemptId, order_id, currency, amount, key | Eligible buyer, active items, bounded positive integers and validated location |
| POST `/api/verify` | attemptId, razorpay_payment_id and razorpay_signature → orderId or conflict | Attempt owner, [server-side verification](https://razorpay.com/docs/payments/payment-gateway/android-integration/standard/integration-steps/) |
| POST `/api/status` | type, id, status → ok | Admin, allowlisted transitions only |
| POST `/api/device` | token or null → ok | Signed-in owner, replace or delete registration |

Order flow is paid → processing → shipped → delivered. Service flows from open → assigned → resolved. A cancelled checkout is distinct from cancelling a paid order. Refunds and real fulfillment are outside this demo.

## Daily automation

Run on an explicit Asia/Kolkata schedule with an awake host. Select a product from an approved public list using the local calendar day. Reserve the date in persistent workflow state. Generate a relevant image and a factual caption with hashtags from that same SKU. Validate output, upload a public JPEG, verify anonymous retrieval, then create and publish the media container through Meta. Store the date, SKU, execution ID, container ID, media ID and permalink. Never include tokens in the export or run evidence.

Skip completed dates. If publication times out, reconcile the container before retrying. Do not create a second post on an ambiguous response. Fail visibly on quota exhaustion, expired permissions, inaccessible media or missing hashtags. A manual execution proves only the individual steps. See [deployment prerequisites](DEPLOYMENT.md) and [acceptance tests](TESTING.md).
