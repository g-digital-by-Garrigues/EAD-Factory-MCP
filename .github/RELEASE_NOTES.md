# EAD Factory MCP v1.6.0

The n8n connector can now send a certified notice as a step of its own. **For the MCP
server there is nothing to do**: the same 65 tools, the same variables, the same Docker
image and commands.

## Changed in the MCP server

**The upload instructions say what the platform requires.** Seven tools return a
presigned URL that you upload a file to yourself: `evidence_group_evidence_register`,
`evidence_group_evidence_upload_url_create`, `generate_evidence`,
`evidence_upload_url_create`, `add_document_to_signature_request`,
`notification_document_add` and `notification_document_upload_url_create`. Their
descriptions used to say that only the server's composite tools send a checksum header.
They now say that the PUT must carry `x-amz-checksum-sha256`, set to the base64 of the
file's raw SHA-256 digest, or the upload answers 403 `SignatureDoesNotMatch`. The URL from
`evidence_temp_file_upload_url_create` needs no checksum header, and its description now
says so. The platform has always worked this way; only the texts change.

**`notification_request_create` says that `language` and `data` are required.** Without
`data` the platform answers 500 with no detail. `data.provider` names the channel (SMTP,
NOTICEMAN, SMS, WFB, RCS) and `data` carries that channel's block: for SMTP, `data.smtp`
with a `subject` and at least one `receiver`.

**A stdio server no longer stays running after its client has gone.** Once it had run a
task (`notification_request_send` or `evidence_create_sealed` as an MCP Task), a server
started over stdio could stay alive for up to a day after its client closed the
connection.

## Changed in the n8n connector

**New operation: Notice Manager → NM Send Request.** It activates a notification request,
and delivery starts to every recipient added to it. Until now a notice could only be sent
when it was created, with `autosend: true`. Now you can create the request, add its
documents and recipients over several steps, and then send it. The operation returns as
soon as the platform accepts the request and does not wait for delivery: read the state
of each notification with **NM Request Status**. Both node versions have it, so a node
already in one of your workflows can use it too.

**The upload descriptions say what to send.** The same correction as on the server: the
PUT to the URL that an upload operation returns must carry `x-amz-checksum-sha256`, or it
answers 403.

**NM Create Request** says that `language` and `data` are required.

**The actions list reads better.** When you add a node, the actions no longer start with
"Em", "Sm" or "Nm": "Activate signature request" instead of "Sm activate signature
request". The operations keep their names on the node (EM, SM, NM), and saved workflows
are not affected.

**No description sends you to something the connector does not have.** Several texts
recommended a tool of the MCP server that is not an operation of the node; they now say
what to do in n8n.

**The icon follows n8n's light and dark themes.**

## Upgrading the n8n connector

<!-- N8N_UPGRADE -->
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
