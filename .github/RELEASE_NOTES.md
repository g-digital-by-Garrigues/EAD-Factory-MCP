# EAD Factory MCP v1.5.1

A release for the n8n connector. **The MCP server is unchanged from 1.5.0**: nothing to do
for a server deployment — Docker image, npx or any MCP client.

## Changed in the n8n connector

**The connector has its own repository:**
[g-digital-by-Garrigues/n8n-nodes-ead-factory](https://github.com/g-digital-by-Garrigues/n8n-nodes-ead-factory).
The npm package is published from there from this version on. It keeps its name,
`@g-digital/n8n-nodes-ead-factory`, so an installed node updates as usual.

**The node has two versions.** A node already in a workflow stays on version 1 and keeps
the operation that 1.5.0 had removed, **Notice Manager → NM Create Document Download
Url**; a node added from now on is version 2 and does not offer it. A workflow that 1.5.0
showed as invalid because of that operation is valid again.

**The documentation links open the connector's own README**, on the node and on the
credential. The credential's link used to open a contact form.

Some texts read better in n8n: the description of four operations.

## Upgrading the n8n connector

<!-- N8N_UPGRADE -->
### From 1.5.0

**Nothing to do. The credential does not change.**

**The node has two versions and n8n chooses between them for you**: a node already in
one of your workflows stays on version 1, and a node you add from now on is version 2.
The difference is one operation that version 1 has and version 2 does not offer:
**Notice Manager → NM Create Document Download Url**.

If one of your workflows had it, 1.5.0 showed the node as invalid. From 1.5.1 it is valid
again, and the operation behaves as it did in 1.4.0.

A few descriptions were reworded, and the documentation links on the node and on the
credential now open this README.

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
