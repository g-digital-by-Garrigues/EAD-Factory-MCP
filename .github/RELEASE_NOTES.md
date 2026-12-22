# EAD Factory MCP v1.7.0

Sealing evidence is more reliable, and the search tools accept lists. The same 65 tools and
the same variables.

## Changed in the MCP server

**`evidence_create_sealed`:**

- With an `evidenceGroupId` that already holds evidence, it now seals the group **with
  everything in it**. Before, the platform refused and the group stayed open.
- A file whose proof failed is no longer listed as sealed: it comes in `failedEvidences`, with
  a `warning`. If you read `sealedEvidences`, check `failedEvidences` too.
- `custodyType: "EXTERNAL"` works. It always failed.
- If the answer to the closing call is lost, the tool reads the group and goes on, instead of
  reporting a failure for files that may be sealed.

**The same call does not run twice.** When `evidence_create_sealed` or
`notification_request_send` has been accepted, repeating the identical call within 24 hours
returns the result or says what to read. It does not seal or send again. The exception is a
seal in which every file failed.

**The search tools accept a list in a filter**, for example several ids or statuses:
`evidence_search`, `evidence_group_search` and `evidence_case_file_search`. They always failed
with one.

**Creating a notification without `autosend` may send it.** The guides said that leaving it
out gave a draft, but your account's default applies. Send `autosend: false` to get a draft.
The `/create-notification-request` command now does it, and works as written.

**More tools say that they reach somebody outside your account.** `openWorldHint` is now
`true` in 8 tools, so your client may ask you to confirm where it did not before.

**One call can carry at most 50,000 elements.** Split larger ones.

**Updated dependencies:** `@modelcontextprotocol/sdk` 1.32 and `zod` 4.6, which fix high
severity advisories. Validation errors are worded differently.

**Over HTTP**, a long-running task is visible only to the caller that started it, a batch of
more than 100 messages gets `400`, and only one copy of the server should run, because those
tasks live in its memory.

## Changed in the n8n connector

Only descriptions: the same operations, fields and credential.

## Upgrading the n8n connector

<!-- N8N_UPGRADE -->
### From 1.6.1

**Nothing to change in your credential or in your workflows.** One thing to check:

**NM Create Request may send the notification at once.** If `autosend` is not sent, your
account's default applies, and it may be to send. To keep a draft, set `autosend` to false in
the node. The field now says so.

### From 1.6.0

The same as from 1.6.1: nothing else changed in the connector.

### From 1.5.1

**Nothing to do. The credential does not change**, and your workflows keep working as
they are.

**You can send a notice as a step of its own: Notice Manager → NM Send Request.** Create
the request with **NM Create Request** (`autosend` left false), add documents and
recipients, then send it. The operation returns as soon as the platform accepts the
request; it does not wait for delivery. Read the state of each notification with
**NM Request Status**. Both node versions have the operation.

**If you upload files with an HTTP Request node** to the URL that an upload operation
returns, send the header `x-amz-checksum-sha256` with the base64 of the file's raw
SHA-256 digest, or the upload answers 403 `SignatureDoesNotMatch`. The URL from
**EM Create Temp File Upload Url** needs no checksum header. The platform has always
required it; the operation descriptions now say so.

**NM Create Request** needs `language` and `data`: without `data` the platform answers
500 with no detail.

The actions list no longer prefixes actions with "Em", "Sm" or "Nm", some descriptions
were reworded, and the icon follows the light and dark themes.

### From 1.5.0

Everything above, and what 1.5.1 brought:

**The node has two versions and n8n chooses between them for you**: a node already in
one of your workflows stays on version 1, and a node you add from now on is version 2.
The difference is one operation that version 1 has and version 2 does not offer:
**Notice Manager → NM Create Document Download Url**.

If one of your workflows had it, 1.5.0 showed the node as invalid. From 1.5.1 it is valid
again, and the operation behaves as it did in 1.4.0.

The documentation links on the node and on the credential open this README.

### From 1.4.x

**The credential does not change.** A credential you create from now on has its API Base
URL pre-filled with the production gateway (`https://api.gcloudfactory.com`); change it
to reach another environment. Credentials you already have keep the URL you stored.

**One operation is no longer offered on new nodes: Notice Manager → NM Create Document
Download Url.** A node you already saved with it keeps the operation, and it behaves as
it did in 1.4.0.

**JSON fields you type into the node now reach the API as JSON** — the filter, order and
page of list operations and the other JSON fields. In 1.4.0 a typed value was sent as
plain text and refused; values written as expressions were not affected.

**Search filters now apply.** A list that used to come back unfiltered now respects its
filter, so a workflow may see fewer items than before.

**Evidence operations no longer fail after a call that worked**, and a few gained
optional fields: `provider` on the signatory / validator / observer operations,
`notificationProvider` on Create Signature Request, and `ignoreNotCompletedEvidences` on
the case-file report operations.

### From 1.3.x

**The credential does not change. Update the node and carry on.** Nothing to
re-create, nothing to re-select on your nodes.

**One thing is worth checking.** Two bulk Evidence operations described their
**Request ID** field incorrectly. If you built a workflow around what it said, that
workflow is wrong.

| Operation | The field used to say | What it actually is |
|---|---|---|
| **Evidence Case File Delete Bulk** | "UUID of the notification request. Obtain from `notification_request_create`." | A UUID **you** generate to identify this bulk request. It does not come from any other operation, and it is not a notification request id. Send a fresh one per batch. |
| **Evidence Group Delete Bulk** | the same | the same |

If either step is being fed an id produced by a Notification operation, replace it
with one you generate yourself.

**Notification Request Create said the same sentence about its own Request ID**, which
pointed the caller back at the very operation the field belongs to. That field is
optional: supply a UUID only if you want to choose the new request's id yourself, omit
it and the API assigns one, and either way the call returns the id that the other
Notification operations need.

Six other fields carry that same sentence and are correct: they really do take an id
that `notification_request_create` returns.
<!-- /N8N_UPGRADE -->
