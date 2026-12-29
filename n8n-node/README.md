# EAD Factory — n8n connector

**Digital Trust services for your n8n workflows and AI agents.** EAD Factory brings the qualified eIDAS trust services into your own legal and business processes: certified evidence, e-signature and certified notices. Every step is a native n8n operation.

## What you can automate

- **Evidence Manager.** Put a qualified timestamp on any kind of evidence — transactions, legal documents, multimedia, IoT data — keep it in custody with legal value, and generate its evidence certificate whenever you need to prove it to a third party.
- **Signature Manager.** Add simple or advanced e-signature to any digital process: prepare the request with its documents, signatories, validators and observers, start it, and collect the signed documents with their certificate.
- **Notice Manager.** Bring EADTrust's certified electronic delivery into your communications: prepare a notice with its documents and recipients, send it, follow its status and obtain its certificate.

Use the operations one by one in your own workflows, or hand the connector to an n8n AI Agent and let it run the whole process.

## Why EAD Factory

- **A regulated platform under your processes.** EAD Factory is an eIDAS-regulated platform as a service: it acts as a qualified trust service provider that you integrate into your organisation, so you can prove compliance and stand behind a signature, a notice or a file.
- **A qualified provider behind it.** EAD Factory is a product of [EADTrust](https://www.eadtrust.eu), a qualified trust service provider under eIDAS, designed by g-digital, the digital business of Garrigues.
- **Real European sovereignty.** A sovereign cloud that is 100% European: your data stays in the European Union, protected by an exclusively European regulatory and compliance framework.

[Discover EAD Factory](https://www.eadtrust.eu/integracion-ead-factory/) and bring legal certainty into your automations.

## Install (self-hosted n8n)

```bash
npm install @g-digital/n8n-nodes-ead-factory
```

Then restart n8n. The node will appear in the Nodes panel under "EAD Factory".

## Using with n8n AI Agent

For AI-driven automation, configure an **n8n AI Agent node** with the following system prompt. It covers all lifecycle workflows: evidence creation, certified notifications, signature processes.

### Quick system prompt snippet

Paste this into your AI Agent node's **System Message**:

```
You are a Digital Trust assistant using the EAD Factory n8n connector.
UUID generation: generate UUID v4 for all `id` fields you must supply.
IDs from responses: never invent path parameters — always use values returned by previous tool calls.
Async operations: after evidence_group_close, signature activation — poll the corresponding list/status tool until the terminal state is reached before proceeding.
File uploads: when a tool returns uploadFileUrl or url, PUT the file bytes there with a separate HTTP Request node before calling the next step.
```

## Operations

| Operation | Description |
|---|---|
| `evidence_case_file_delete_bulk` | Permanently deletes SEVERAL case files in one call. Destructive and not reversible — confirm the caseFileIds first (evidence_case_file_search) and prefer closing a case file via evidence_case_file_status_update when you only need to end work on it. |
| `evidence_case_file_search` | Searches case files with optional filters (name, status, dates, pagination). Use to find a caseFileId when you don't have it, or to list what exists before creating a new case file with evidence_case_file_create. |
| `evidence_case_file_create` | Creates a new case file — the top-level container for evidence groups, evidence, and reports. Use this first, before any other Evidence-manager tool. No prerequisites. Unlike most create tools, `ID` is CALLER-SUPPLIED (generate a fresh UUID v4 yourself, this API does not assign one) — there is no `name` field, use `title` instead. The platform also REQUIRES `category` and a `code` unique in the tenant (≤ 50 characters; the ID itself works), although the contract marks them optional: without them it answers 500. Returns no body — the ID you sent is the caseFileId. Example: evidence_case_file_create({ ID: '<generate a UUID v4>', title: 'Q1 2026 audit', category: 'AUDIT', code: '<the same UUID>' }) — use that ID as caseFileId in evidence_group_create. |
| `evidence_case_file_update_bulk` | Updates the editable metadata of SEVERAL case files in one call (each entry carries its own caseFileId and changes). Prefer evidence_case_file_update for a single case file. Requires: the caseFileIds of every case file to update (evidence_case_file_search to find them). |
| `evidence_case_file_get` | Retrieves a case file's details by ID. Use to confirm a case file exists, or to check its status before creating evidence groups or reports under it. Requires: evidence_case_file_create → caseFileId. |
| `evidence_case_file_update` | Updates a single case file's editable metadata (e.g. name, description). Requires: evidence_case_file_create or evidence_case_file_search → caseFileId. To change its OPEN/CLOSE lifecycle state use evidence_case_file_status_update instead. |
| `evidence_case_file_relationship_assign` | Assigns a relationship on a case file, linking it to an external/related entity reference for traceability. Use after creating the case file when your workflow tracks which matter, client, or system record it belongs to. Requires: evidence_case_file_create → caseFileId. |
| `evidence_case_file_report_preview` | Generates an UNSIGNED preview of a case file's evidentiary report so you can check its content before producing the signed version with evidence_case_file_report_generate. Requires: evidence_case_file_create → caseFileId, with sealed evidence groups inside. |
| `evidence_case_file_report_generate` | Generates the SIGNED evidentiary report of a case file (the certified document covering its sealed evidence). Returns a reportId — then call evidence_case_file_report_pdf_url_get (PDF) or evidence_case_file_report_zip_url_get (full package) to download. Requires: evidence_case_file_create → caseFileId; preview first with evidence_case_file_report_preview. |
| `evidence_case_file_report_update` | Updates a previously generated case-file report's metadata. Requires: evidence_case_file_report_generate → reportId (and the caseFileId it belongs to). Does not re-generate the report content — generate a new report for updated evidence. |
| `evidence_case_file_report_pdf_url_get` | Retrieves a download URL for the signed PDF document of a case-file report. Requires: evidence_case_file_report_generate → reportId (plus caseFileId). For the full evidence package (PDF + files + verification data) use evidence_case_file_report_zip_url_get. |
| `evidence_case_file_report_zip_url_get` | Retrieves a download URL for the complete ZIP package of a case-file report (signed PDF plus evidence files and verification material). Requires: evidence_case_file_report_generate → reportId (plus caseFileId). |
| `evidence_case_file_status_update` | Changes a case file's lifecycle status (OPEN or CLOSE). Use CLOSE when work on the case file is finished and it should no longer accept new evidence groups; reopen with OPEN. Requires: evidence_case_file_create or evidence_case_file_search → caseFileId. |
| `evidence_report_delete` | Permanently deletes a generated report by its reportId. Destructive — the signed document and its package stop being downloadable. Requires: evidence_case_file_report_generate → reportId. The underlying case file and its evidence are NOT touched. |
| `evidence_group_evidence_register` | Register a new evidence in a group — the first step of a 2-step upload (register, then PUT the file bytes to the returned upload URL). Use for each file you want to add to an OPEN evidence group. Requires: evidence_group_create → evidenceGroupId, evidence_case_file_create → caseFileId, and the file's SHA-256 hash (compute it before calling). Do not call evidence_group_close until every registered evidence's bytes have been uploaded. Custody type: INTERNAL = EAD Factory stores and custodies the file itself. EXTERNAL = The file lives outside EAD Factory — you attest to its hash only, EAD Factory never stores the bytes. Testimony (qualified proof) provider family: TSP = Trusted Service Provider — eIDAS-qualified electronic timestamp; the legally strongest proof tier. DLT = Distributed Ledger Technology — blockchain-anchored proof; immutable and independently verifiable. requiredTestimonyProviders takes provider NAMES (e.g. EADTrust — not 'TSP'), and every one must also appear in testimony's providers; an empty testimony is refused. Typical: testimony { TSP: { required: true, providers: ['EADTrust'] } } with requiredTestimonyProviders ['EADTrust']; DLT (ledger proof, provider Hedera) is coming soon: until the platform enables it, a DLT provider is refused (400 PROVIDER_NOT_CONFIGURED). INTERNAL custody needs fileName. Who uploads: this tool registers the evidence and returns a presigned URL — you must PUT the raw file bytes to it yourself (no Authorization header; send x-amz-checksum-sha256 set to the base64 of the file's raw SHA-256 digest, or the upload answers 403 SignatureDoesNotMatch). |
| `evidence_group_evidence_get` | Gets one evidence's details (metadata, hash, custody, upload state) inside a specific evidence group. Requires: evidence_case_file_create → caseFileId, evidence_group_create → evidenceGroupId, evidence_group_evidence_register → evidenceId. |
| `evidence_group_evidence_delete` | Permanently deletes one evidence from an evidence group. Only makes sense while the group is still OPEN (sealed groups are immutable). Requires: caseFileId + evidenceGroupId + evidence_group_evidence_register → evidenceId. |
| `evidence_group_evidence_download_url_create` | Creates a temporary download URL for an evidence file stored in a group (INTERNAL custody). Use to retrieve the original bytes after upload. Requires: caseFileId + evidenceGroupId + evidence_group_evidence_register → evidenceId. |
| `evidence_group_evidence_upload_url_create` | Creates a fresh presigned upload URL for an ALREADY-REGISTERED evidence in a group — step 2 of the register-then-upload flow (PUT the file bytes to the returned URL). Use when the URL from evidence_group_evidence_register expired or was lost. Requires: caseFileId + evidenceGroupId + evidenceId. Who uploads: this tool only returns the presigned URL — you must PUT the raw file bytes to it yourself (no Authorization header; send x-amz-checksum-sha256 set to the base64 of the file's raw SHA-256 digest, or the upload answers 403 SignatureDoesNotMatch). |
| `evidence_thumbnail_url_get` | Retrieves a temporary URL for an image evidence's thumbnail at the requested size — use for quick visual verification without downloading the original file. Requires: caseFileId + evidenceGroupId + evidenceId (image-type evidence only) and a thumbnailSize path value. |
| `evidence_search` | Searches evidences across the tenant with optional filters (state, dates, pagination) — not scoped to one group. Use to find an evidenceId or audit what exists; for one group's content use evidence_group_get instead. |
| `generate_evidence` | Register a new evidence (legacy top-level name; not scoped to a specific evidence group at creation time, unlike evidence_group_evidence_register). Use for standalone evidence outside the group-based flow, or to keep an existing workflow as it is. Requires the file's SHA-256 hash. Custody type: INTERNAL = EAD Factory stores and custodies the file itself. EXTERNAL = The file lives outside EAD Factory — you attest to its hash only, EAD Factory never stores the bytes. Testimony (qualified proof) provider family: TSP = Trusted Service Provider — eIDAS-qualified electronic timestamp; the legally strongest proof tier. DLT = Distributed Ledger Technology — blockchain-anchored proof; immutable and independently verifiable. requiredTestimonyProviders takes provider NAMES (e.g. EADTrust — not 'TSP'), and every one must also appear in testimony's providers; an empty testimony is refused. Typical: testimony { TSP: { required: true, providers: ['EADTrust'] } } with requiredTestimonyProviders ['EADTrust']; DLT (ledger proof, provider Hedera) is coming soon: until the platform enables it, a DLT provider is refused (400 PROVIDER_NOT_CONFIGURED). INTERNAL custody needs fileName. Who uploads: this tool registers the evidence and returns a presigned URL — you must PUT the raw file bytes to it yourself (no Authorization header; send x-amz-checksum-sha256 set to the base64 of the file's raw SHA-256 digest, or the upload answers 403 SignatureDoesNotMatch). |
| `evidence_update_bulk` | Updates the editable metadata of SEVERAL evidences in one call (each entry carries its own evidenceId and changes). Prefer evidence_update for a single evidence. Requires: the evidenceIds to update (evidence_search to find them). |
| `get_evidence` | Retrieves an evidence record's details and status by ID (legacy top-level name). Use to check an evidence's timestamping status (IN_PROCESS / COMPLETED / ERROR) after registration. Requires: generate_evidence or evidence_group_evidence_register → evidenceId. |
| `evidence_delete` | Permanently deletes one evidence by evidenceId (no group path needed). Destructive; sealed content should not be deleted — use only for drafts or mis-registered evidence. Answers 409 while the evidence is still being timestamped (status IN_PROCESS, e.g. tspTimestamp STARTED): wait for get_evidence to show it finished, then delete (seen live on INT). Requires: evidence_group_evidence_register or generate_evidence → evidenceId. |
| `evidence_update` | Updates a single evidence's editable metadata (e.g. name, description) by evidenceId. The file content and hash are immutable — re-register a new evidence for changed files. Requires: evidence_group_evidence_register or generate_evidence → evidenceId. |
| `evidence_download_url_create` | Creates a temporary download URL for an evidence's stored file when you only hold the evidenceId (no group path needed — same bytes as evidence_group_evidence_download_url_create). Requires: generate_evidence or evidence_group_evidence_register → evidenceId. |
| `evidence_upload_url_create` | Creates a fresh presigned upload URL for an already-registered evidence by evidenceId — step 2 of the register-then-upload flow (PUT the file bytes to the returned URL). Pairs with generate_evidence the way evidence_group_evidence_upload_url_create pairs with evidence_group_evidence_register. Requires: generate_evidence → evidenceId. Who uploads: this tool only returns the presigned URL — you must PUT the raw file bytes to it yourself (no Authorization header; send x-amz-checksum-sha256 set to the base64 of the file's raw SHA-256 digest, or the upload answers 403 SignatureDoesNotMatch). |
| `evidence_temp_file_upload_url_create` | Creates a presigned upload URL for a TEMPORARY file not yet registered as evidence. Use for staging content that another operation will reference; for real evidence prefer the register-then-upload flow (evidence_group_evidence_register). Who uploads: this tool only returns the presigned URL — you must PUT the raw file bytes to it yourself (no Authorization header; no checksum header is needed: a temporary file is declared without a hash, so its URL is not signed with one). |
| `evidence_multipart_upload_start` | Starts a MULTIPART upload session for a large evidence file and REGISTERS the evidence itself (returns the upload ID). Use when a single presigned PUT is not enough for the file size. Mint a NEW evidenceId: do not register it first — an ID that already exists answers 409 evidence_already_exist (seen live on INT, 2026-11-28). Send testimony and requiredTestimonyProviders by provider name, as in evidence_group_evidence_register. Who uploads: this connector offers neither the per-part upload links nor the step that completes a multipart upload, so a multipart upload cannot be finished from n8n. For a file that fits in a single upload, register it with evidence_group_evidence_register and PUT the file to the upload URL it returns. |
| `evidence_group_delete_bulk` | Permanently deletes SEVERAL evidence groups of one case file in one call. Destructive — prefer evidence_group_discard for a single group, and never delete sealed groups that back issued reports. Requires: caseFileId + the evidenceGroupIds to delete (evidence_group_search to find them). |
| `evidence_group_create` | Creates an evidence group inside a case file — evidence records are always registered inside a group, never standalone (except via the legacy generate_evidence tool). Use when starting a new batch of related evidence (e.g. all files for one incident). Like evidence_case_file_create, `ID` is CALLER-SUPPLIED (generate a fresh UUID v4 yourself). Requires: evidence_case_file_create → caseFileId. The platform REQUIRES a `code` unique across every group of the tenant (≤ 50 characters; the ID itself works), although the contract marks it optional: without it it answers 500. Returns no body — the ID you sent is the evidenceGroupId. Example: evidence_group_create({ ID: '<generate a UUID v4>', code: '<the same UUID>', caseFileId, type: 'FILE' }) — then evidence_group_evidence_register into it, and evidence_group_close once every evidence in the group has been uploaded. |
| `evidence_group_get` | Gets one evidence group's details — status (OPEN/CLOSED), seal information, and its evidences with their upload states. Use to verify every file was uploaded before evidence_group_close, or to check the seal after closing. Requires: caseFileId + evidence_group_create → evidenceGroupId. |
| `evidence_group_discard` | Discards (deletes) an OPEN evidence group and its registered evidences — use to abandon a group you no longer intend to seal. Destructive; sealed (CLOSED) groups are immutable evidence and should not be discarded. Requires: caseFileId + evidence_group_create → evidenceGroupId. |
| `evidence_group_update` | Updates an evidence group's editable metadata (e.g. name, description). Only meaningful while the group is OPEN — sealed groups are immutable. Requires: caseFileId + evidence_group_create → evidenceGroupId. |
| `evidence_group_close` | Seals (closes) an evidence group, triggering qualified timestamping — after this, no more evidence can be added. Use only after every evidence registered in the group has had its file bytes uploaded to the presigned URL from evidence_group_evidence_register. Requires: evidence_group_create → evidenceGroupId, evidence_case_file_create → caseFileId, and the current evidencesCount. ASYNC: the group transitions OPEN → CLOSING → CLOSED; poll evidence_group_get until status is CLOSED before generating a report. |
| `evidence_group_search` | Searches evidence groups across case files with optional filters (status, dates, pagination). Use to find an evidenceGroupId or list groups pending sealing; for one group's full detail use evidence_group_get. |
| `evidence_group_update_bulk` | Updates the editable metadata of SEVERAL evidence groups in one call (each entry carries its own evidenceGroupId and changes). Prefer evidence_group_update for a single group. Requires: the evidenceGroupIds to update (evidence_group_search to find them). |
| `evidence_report_pdf_url_get` | Retrieves a download URL for a report's signed PDF when you only hold the reportId (no caseFileId path needed — same document evidence_case_file_report_pdf_url_get returns). Requires: evidence_case_file_report_generate → reportId. |
| `evidence_report_zip_url_get` | Retrieves a download URL for a report's complete ZIP package when you only hold the reportId (same package evidence_case_file_report_zip_url_get returns). Requires: evidence_case_file_report_generate → reportId. |
| `create_signature_request` | Creates a new signature request — the top-level container for documents and signatories in a signing flow. Use this first, before add_document_to_signature_request. No prerequisites. The platform posts the request's status changes to every address in `webhookUris`. Example: create_signature_request({ name: 'NDA — Acme Corp', createdBy: 'jane@company.com' }) returns { ID, ... } — use the returned ID as signatureRequestId in subsequent calls. |
| `add_document_to_signature_request` | Adds a document to a signature request — the first step of a 2-step upload (add, then PUT the file bytes to the returned upload URL). Use once per document that needs signing. Requires: create_signature_request → signatureRequestId, and the document's SHA-256 hash (compute it before calling). Add signatories with add_signatory_to_document before activating. Signature type: INTERPOSITION = EAD Factory mediates the signing act on the signatory's behalf (e.g. an OTP sent via WhatsApp/SMS) — the signatory needs no software or certificate. ADVANCED = Advanced electronic signature — the signatory signs directly (signing pad or certificate); a stronger legal tier than INTERPOSITION. OTHER = A signature type not covered by INTERPOSITION or ADVANCED. Who uploads: this tool registers the document and returns a presigned URL — you must PUT the raw file bytes to it yourself (no Authorization header; send x-amz-checksum-sha256 set to the base64 of the file's raw SHA-256 digest, or the upload answers 403 SignatureDoesNotMatch). |
| `add_signatory_to_document` | Adds a signatory (by name + email) to a document within a signature request. Use once per person who needs to sign that specific document. Requires: create_signature_request → signatureRequestId, add_document_to_signature_request → documentId. Add all signatories before calling activate_signature_request — signatories cannot be added after activation. |
| `add_validator_to_signatory` | Adds a validator to a document's signatory: a person who must approve (validate) that signatory's identity or the document before the signature can proceed. Add validators BEFORE activate_signature_request. Requires: add_document_to_signature_request → documentId, add_signatory_to_document → signatoryId. |
| `add_observer_to_document` | Adds an observer to a signature request's document: a person who receives read-only visibility of the process and the signed result without signing. Add observers BEFORE activate_signature_request. Requires: create_signature_request → signatureRequestId, add_document_to_signature_request → documentId. |
| `activate_signature_request` | Activates a signature request, sending signing notifications to every added signatory — after this, no more documents or signatories can be added (use add_validator_to_signatory / add_observer_to_document before activating if you need those roles). Requires: create_signature_request → signatureRequestId, at least one document (add_document_to_signature_request) with its bytes uploaded, and at least one signatory per document (add_signatory_to_document). |
| `get_signature_request` | Retrieves a signature request's details and status by ID (legacy top-level name). Use to check signing progress after activation. Requires: create_signature_request → signatureRequestId. |
| `signature_request_list` | List signature requests, optionally filtered by close condition among other criteria. Use to find a request when you don't have its ID (e.g. by name or status). Signature-request close condition: ALL_REQUIRED = The request only closes once EVERY signatory has signed. PARTIAL_ALLOWED = The request can close once the minimum required signatories have signed, even if others haven't yet. |
| `signature_request_cancel` | Cancels a signature request — no further signing can occur. Use when a request was activated in error or is no longer needed. Its signatories are messaged that it was cancelled (its validators and observers too, when the request has `notifications` on), also when it is a draft and they had never been invited. Requires: create_signature_request → signatureRequestId. Cannot be undone. |
| `signature_certificate_generate` | Generates the well-signed appearance certificate document for a signature request. Use once every signatory has signed (check with get_signature_request). Requires: create_signature_request → signatureRequestId. Unlike EAD Enterprise's equivalent tool (a GET that polls an already-generated URL), this triggers generation and returns the result in the same call. |
| `signature_coordinate_set` | Sets the on-page (x, y, page) coordinates where a signatory's signature appears on a document. Use after add_signatory_to_document if the signature placement needs to be explicit rather than auto-positioned. Requires: create_signature_request → signatureRequestId, add_document_to_signature_request → documentId, add_signatory_to_document → signatoryId. |
| `signature_document_download_url_get` | Retrieves the download link for the FINAL, well-signed version of a document — the actual signed file, once every signatory has signed. Requires: create_signature_request → signatureRequestId, add_document_to_signature_request → documentId. Use get_signature_request first to confirm signing is complete before calling this. Not to be confused with signature_certificate_generate, which produces a separate appearance certificate document, not the signed document itself. |
| `notification_request_create` | Creates a new notification request (draft) — the top-level container for receivers and attachments in a certified-notification flow. Use this first, before any other Notification-manager tool. No prerequisites. With `autosend: true` it is sent as soon as it is created (or once its attachments are uploaded). To add receivers and documents over several calls and send with notification_request_send, set `autosend: false`: omitted, your account's default applies, and it may be to send. `language` and `data` are both required: `data.provider` names the channel (SMTP, NOTICEMAN, SMS, WFB, RCS) and `data` carries that channel's block — for SMTP, `data.smtp` with a `subject` and at least one `receiver`; for NOTICEMAN, `data.noticeman` with those plus `sender.address` and `notificationType`. Without `data` the platform answers 500 with no detail. Returns requestId and one notificationId per receiver given here. |
| `notification_request_send` | Activates a notification request, triggering delivery to every added receiver across their configured channels (email/SMS/Noticeman/WhatsApp/RCS). It returns as soon as the platform accepts the request and does not wait for delivery: read the state of each notification with notification_request_status. Requires: notification_request_create → requestId, at least one receiver added via notification_receiver_add. |
| `notification_request_status` | Searches notifications, optionally filtered by requestId and/or delivery state — the closest equivalent to "checking a request's status": a request fans out into one notification per receiver, each with its own state history, so this returns every notification matching the filter with its current state. Omit requestId to search across every request. Requires: notification_request_create → requestId (if filtering to one request). |
| `notification_receiver_add` | Adds one or more receivers to a draft notification request — each receiver becomes its own per-channel notification under the shared requestId (there is no separate receiverId; track receivers by the notificationIds this call returns). Use once per batch of receivers before calling notification_request_send; if the request was created with `autosend: true`, they are messaged without that call. Requires: notification_request_create → requestId. Each receiver's shape depends on its `provider` (SMTP/SMS/NOTICEMAN/WFB) — see the schema for the fields each variant needs. Notification delivery provider: SMTP = Email delivery. SMS = SMS text message delivery. NOTICEMAN = EAD Factory's own certified notification channel (qualified electronic delivery). NOTICEMAN_AND_WHATSAPP = Certified channel plus a WhatsApp copy. NOTICEMAN_AND_WHATSAPP_AND_RCS = Certified channel plus WhatsApp and RCS copies. NOTICEMAN_AND_RCS = Certified channel plus an RCS (Rich Communication Services) copy. WFB = WhatsApp Business messaging, uncertified (no Noticeman qualified channel). RCS = RCS (Rich Communication Services) messaging only, uncertified. |
| `notification_document_add` | Registers one or more document attachments (metadata only — fileName + SHA-256 hash) on a draft notification request. Use once per batch of documents before activating. Requires: notification_request_create → requestId. This only registers metadata: the result's uploadLinks carry one presigned URL per attachment (url, expiration, fileId) — call notification_document_upload_url_create only when a link has expired, passing its fileId as attachmentId. Who uploads: you must PUT each file's raw bytes to its uploadLinks url yourself (no Authorization header; send x-amz-checksum-sha256 set to the base64 of the file's raw SHA-256 digest, or the upload answers 403 SignatureDoesNotMatch). No operation of this connector uploads notification attachments, so this PUT is always yours. |
| `notification_document_upload_url_create` | Creates a fresh presigned upload URL for a document attachment already registered via notification_document_add — needed only when the uploadLinks url that call returned has expired. Requires: notification_request_create → requestId, and the attachment's ID as attachmentId (the fileId in notification_document_add's uploadLinks). Who uploads: this tool only returns the presigned URL — you must PUT the raw file bytes to it yourself (no Authorization header; send x-amz-checksum-sha256 set to the base64 of the file's raw SHA-256 digest, or the upload answers 403 SignatureDoesNotMatch). No operation of this connector uploads notification attachments, so this PUT is always yours. |
| `notification_certificate_generate` | Generates a delivery-certificate report for one or more notifications on a request. Use once notification_request_status shows the relevant notifications have left their in-flight state. Requires: notification_request_create → requestId, notification_request_status → notificationIds. Returns a reportId — call notification_certificate_pdf_url_get with it to get the actual download URL (2-step, same shape as Evidence's report tools). |
| `notification_certificate_pdf_url_get` | Retrieves the download URL for a previously generated notification delivery certificate. Requires: notification_certificate_generate → reportId. |

### Retired operations

These are no longer offered when you add the node to a workflow. A node you saved while they existed keeps them: n8n runs every node on the node version it was built with.

| Operation | Kept up to node version | Description |
|---|---|---|
| `notification_document_download_url_create` | 1 | Creates a presigned download URL for a document attachment on a notification request. Requires: notification_request_create → requestId, notification_document_add → attachmentId. |

## Credentials

This node requires a "EAD Factory OAuth2 API" credential with the following fields:

| Field | Description | Required? | Secret? |
|---|---|---|---|
| `API Base URL` | Gateway ROOT URL (e.g. https://api.int.gcloudfactory.com) — each manager's path prefix is appended automatically; do NOT include a manager path here | no | no |
| `Access Token URL` | Token endpoint URL for the OAuth2 client_credentials flow. | yes | no |
| `Client ID` | OAuth2 client_credentials client ID. | yes | no |
| `Client Secret` | OAuth2 client_credentials client secret. (See https://webforms.pipedrive.com/f/bYUKJVgt3TZ0QiINtf0mimlgL3BJw79kQaN3i7nXnqoPYabRqYPI5KX9ohhp7T5TTt for credential acquisition.) | yes | yes |
| `Scope` | Optional OAuth2 scope for the service-account token request. | no | no |
> **Need credentials?** Sign up or log in at [https://webforms.pipedrive.com/f/bYUKJVgt3TZ0QiINtf0mimlgL3BJw79kQaN3i7nXnqoPYabRqYPI5KX9ohhp7T5TTt](https://webforms.pipedrive.com/f/bYUKJVgt3TZ0QiINtf0mimlgL3BJw79kQaN3i7nXnqoPYabRqYPI5KX9ohhp7T5TTt).

## Upgrading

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

## Use as an AI Agent tool

This node is flagged `usableAsTool: true`, so any n8n AI Agent (n8n ≥ 1.79.0) can consume it dynamically: drag it into the workflow and wire its main output to an AI Agent's "Tool" input.

For best results pair with an AI Agent node running **V2** — V3 has a known empty-tool-response bug in some recent n8n versions (see [n8n issue #26202](https://github.com/n8n-io/n8n/issues/26202)).

## License

MIT. See [LICENSE](./LICENSE).
