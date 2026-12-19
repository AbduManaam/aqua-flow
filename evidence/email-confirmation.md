# EmailJS confirmation test · 19 December 2026

| Check | Result |
| --- | --- |
| Consent | The owner approved exactly one email to the address in `DEMO_EMAIL` and confirmed free quota, a single recipient, no CC/BCC and no auto-reply. |
| Order reference | `AF-DEMO-1912-E73` is a synthetic test reference. No checkout or order document was created. |
| Sender | The local Node process ran [the repository's server adapter](../server/alerts.ts) with the configured EmailJS Gmail service. Delivery records stayed in memory. |
| Template parameters | The outgoing request had exactly two entries. `to_email` matched the authorized recipient. `message` matched the sentence below. |
| Live result | One POST at 14:01:40 IST. EmailJS returned HTTP 200 and `OK` at 14:01:43 IST. No retry, push notification or SMS. |
| Inbox evidence | The authorized recipient confirmed receipt, an exact match to the sentence below and no unresolved placeholders. This evidence is recipient-reported. No mailbox screenshot is included. |
| Hosted settings | The six production-only Vercel secrets predate the verified release. Ongoing dispatch remains off. No email was sent from a hosted checkout. |

Confirmed message

> Aqua Flow • Test order AF-DEMO-1912-E73 confirmed.

The one-email approval is spent. Do not resend to gather evidence. Keep the recipient, sender login and API keys out of shared screenshots.

[Testing ledger](../TESTING.md) · [Deployment and recovery](../DEPLOYMENT.md) · [Implementation notes](../DEVELOPMENT_LOG.md)
