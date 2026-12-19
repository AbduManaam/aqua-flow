# Aqua Flow · Instagram publication evidence

[View the public Instagram post](https://www.instagram.com/p/DhFsxmFoGf9/) · [Execution record](instagram-execution.json) · [Approved image and copy](midnight-ro-review.md)

On 18 December 2026, an n8n Schedule Trigger initiated the publication of one approved Midnight RO image on **@aquaflow58**. The source was the reviewed 1080 × 1080 JPEG for SKU `af-006`. A separate signed-out Chrome session displayed the image, account, caption and all three hashtags.

![Signed-out Instagram page showing the published Midnight RO post](instagram-public.png)

| Evidence | Recorded value |
| --- | --- |
| Instagram media ID | `18157223473549355` |
| Workflow | `AquaOnceMidRO006` on self-hosted n8n 2.49.9 |
| Execution | ID 1 in the isolated instance, mode `trigger`, status `success` |
| Schedule | 18 December, 17:28 Asia/Kolkata. Date-specific cron `0 28 17 18 12 *` |
| Start and finish | 17:28:00.067 to 17:28:22.279 IST, elapsed 22.212 seconds |
| Instagram publication time | 17:28:15 IST, according to Meta |
| Post count | Zero before the trigger. One after publication and one matching caption on the final account read at 17:29:27 IST |
| Independent public check | HTTP 200 at the permalink without credentials or a login redirect. Screenshot above from a fresh browser session |
| Shutdown | Temporary workflow deactivated at 17:28:33 IST. The recurring 09:00 workflow remained inactive |

The [JSON record](instagram-execution.json) contains the n8n SQLite execution row, host-side stages, Meta receipt, public page checks and shutdown result. Timestamps in that file are UTC. The execution number is local to the disposable instance. The screenshot shows Instagram, not an n8n dashboard.

**Scope.** The image and caption were generated and reviewed before the run. The timer initiated the real publication and verification. The recurring workflow did not generate new content or run on a second day. No paid service was activated.
