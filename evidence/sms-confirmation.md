# TextBee SMS delivery · 19 December 2026

**Gateway result — delivered.** The single-batch lookup matched the authorized recipient, device, message and SIM. [Redacted provider receipt](textbee-delivery.json) records UTC timestamps and comparison results.

> Aqua Flow • Test order AF-SMS-1912-T7 confirmed.

| Event | Observed result |
| --- | --- |
| Permission | The owner confirmed the Indian recipient, SIM 1, included carrier allowance and one test SMS. |
| Gateway | Enabled, SMS permission granted, both SIMs ready and in service, roaming off. |
| Submission | 14:18:58 IST. HTTP 201, one recipient and no provider warning. |
| Transmission | 14:19:00 IST. One attempt. Requested slot 0 and actual slot 0 both mean SIM 1. |
| Delivery | 14:19:01 IST. TextBee reported one delivered and zero failed. |
| Handset receipt | The recipient confirmed that the SMS arrived and the text matched the sentence above exactly. |
| Free quota | Daily remaining 50 → 49. Monthly remaining 300 → 299. No paid plan enabled. |

The provider's `pushReceivedAt` is the gateway phone receiving the send instruction. It is unrelated to Aqua Flow's Firebase push receipt test. The delivery result comes from the SMS status and `deliveredAt`. No recipient screenshot or carrier invoice is included.

The [server adapter](../server/alerts.ts) ran locally with temporary in-memory records, an explicit SIM 1 override for this one request, no email address and no push token. The synthetic reference was never a paid order. The hosted adapter uses the gateway or device SIM preference. Production alerts remain disabled. No further test send is authorized by this receipt.

[Testing ledger](../TESTING.md) · [Release instructions](../DEPLOYMENT.md) · [Development log](../DEVELOPMENT_LOG.md)
