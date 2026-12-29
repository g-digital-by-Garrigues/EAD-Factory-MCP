# EAD Factory MCP v1.7.1

A maintenance release: the same 65 tools and the same variables. Nothing to change.

## Changed in the MCP server

**A repeated call no longer hides a change.** The server answers an identical call within 60
seconds with the saved result. Setting a value to A, to B and back to A left it in B and
answered OK. Now the third call runs. An immediate retry still does not run twice, and a
saved result says that it is one.

**Only network failures are called "transient".** Other errors no longer invite the agent to
retry the same call.

**The server states its real version** when a client connects. It said `1.0.0`.

**Over HTTP** (`MCP_TRANSPORT=http`, the mode the Docker image starts in), requests from the web
origins of the main AI platforms, automation tools and MCP directories are accepted without
configuration. Any other origin is still refused unless you list it in
`MCP_ALLOWED_ORIGINS`.

## Changed in the n8n connector

Nothing: the same operations, fields and credential. Its version follows the server's.

## Upgrading the n8n connector

<!-- N8N_UPGRADE -->
### From 1.7.0

**Nothing to do.** The connector does not change.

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
