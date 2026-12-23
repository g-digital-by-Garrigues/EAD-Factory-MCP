// EAD Factory node for n8n — @g-digital/n8n-nodes-ead-factory 1.7.0. Generated file: do not edit by hand.
// The node calls the EAD Factory REST API directly — via fetch() for session/token
// auth, and via n8n's httpRequestWithAuthentication for the OAuth2 service-account style.
// Operations: evidence_case_file_delete_bulk, evidence_case_file_search, evidence_case_file_create, evidence_case_file_update_bulk, evidence_case_file_get, evidence_case_file_update, evidence_case_file_relationship_assign, evidence_case_file_report_preview, evidence_case_file_report_generate, evidence_case_file_report_update, evidence_case_file_report_pdf_url_get, evidence_case_file_report_zip_url_get, evidence_case_file_status_update, evidence_report_delete, evidence_group_evidence_register, evidence_group_evidence_get, evidence_group_evidence_delete, evidence_group_evidence_download_url_create, evidence_group_evidence_upload_url_create, evidence_thumbnail_url_get, evidence_search, generate_evidence, evidence_update_bulk, get_evidence, evidence_delete, evidence_update, evidence_download_url_create, evidence_upload_url_create, evidence_temp_file_upload_url_create, evidence_multipart_upload_start, evidence_group_delete_bulk, evidence_group_create, evidence_group_get, evidence_group_discard, evidence_group_update, evidence_group_close, evidence_group_search, evidence_group_update_bulk, evidence_report_pdf_url_get, evidence_report_zip_url_get, create_signature_request, add_document_to_signature_request, add_signatory_to_document, add_validator_to_signatory, add_observer_to_document, activate_signature_request, get_signature_request, signature_request_list, signature_request_cancel, signature_certificate_generate, signature_coordinate_set, signature_document_download_url_get, notification_request_create, notification_request_send, notification_request_status, notification_receiver_add, notification_document_add, notification_document_upload_url_create, notification_certificate_generate, notification_certificate_pdf_url_get
// Retired operations, kept on the node versions that had them: notification_document_download_url_create (up to v1)

import { randomUUID } from 'node:crypto';
import {
  IDataObject,
  IExecuteFunctions,
  IHttpRequestMethods,
  INodeExecutionData,
  INodeType,
  INodeTypeDescription,
  JsonObject,
  NodeApiError,
  NodeConnectionTypes,
  NodeOperationError,
} from 'n8n-workflow';

export class EadFactory implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'EAD Factory',
    name: 'eadFactory',
    group: ['transform'],
    version: [1, 2],
    defaultVersion: 2,
    icon: { light: 'file:icon.svg', dark: 'file:icon.dark.svg' },
    usableAsTool: true,
    description: "EAD Factory connector for n8n — Digital Trust services from EAD Trust for your n8n automations. Generate certified evidence (SHA-256 hashing, S3 upload, qualified TSP/DLT timestamping), run full signature-request workflows, and send certified notifications. Maintained by g-digital by Garrigues — an eIDAS-qualified trust services provider.",
    subtitle: '={{$parameter["operation"]}}',
    defaults: { name: 'EAD Factory' },
    inputs: [NodeConnectionTypes.Main],
    outputs: [NodeConnectionTypes.Main],
    credentials: [{ name: 'eadFactoryOAuth2Api', required: true }],
    properties: [
      {
        displayName: 'Resource',
        name: 'resource',
        type: 'options',
        noDataExpression: true,
        options: [
          { name: "Evidence Manager", value: 'evidence' },
          { name: "Notice Manager", value: 'notification' },
          { name: "Signature Manager", value: 'signature' },
        ],
        default: 'evidence',
      },
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['evidence'] } },
        options: [
          {
            name: "EM Assign Case File Relationship",
            value: 'evidence_case_file_relationship_assign',
            description: "Assigns a relationship on a case file, linking it to an external/related entity reference for traceability. Use after creating the case file when your workflow tracks which matter, client, or system record it belongs to. Requires: evidence_case_file_create → caseFileId.",
            action: 'Assign case file relationship',
          },
          {
            name: "EM Case File Delete Bulk",
            value: 'evidence_case_file_delete_bulk',
            description: "Permanently deletes SEVERAL case files in one call. Destructive and not reversible — confirm the caseFileIds first (evidence_case_file_search) and prefer closing a case file via evidence_case_file_status_update when you only need to end work on it.",
            action: 'Case file delete bulk',
          },
          {
            name: "EM Case File Report Generate",
            value: 'evidence_case_file_report_generate',
            description: "Generates the SIGNED evidentiary report of a case file (the certified document covering its sealed evidence). Returns a reportId — then call evidence_case_file_report_pdf_url_get (PDF) or evidence_case_file_report_zip_url_get (full package) to download. Requires: evidence_case_file_create → caseFileId; preview first with evidence_case_file_report_preview.",
            action: 'Case file report generate',
          },
          {
            name: "EM Case File Update Bulk",
            value: 'evidence_case_file_update_bulk',
            description: "Updates the editable metadata of SEVERAL case files in one call (each entry carries its own caseFileId and changes). Prefer evidence_case_file_update for a single case file. Requires: the caseFileIds of every case file to update (evidence_case_file_search to find them).",
            action: 'Case file update bulk',
          },
          {
            name: "EM Create Case File",
            value: 'evidence_case_file_create',
            description: 'Creates a new case file — the top-level container for evidence groups, evidence, and reports. Use this first, before any other Evidence-manager tool. No prerequisites. Unlike most create tools, `ID` is CALLER-SUPPLIED (generate a fresh UUID v4 yourself, this API does not assign one) — there is no `name` field, use `title` instead. The platform also REQUIRES `category` and a `code` unique in the tenant (≤ 50 characters; the ID itself works), although the contract marks them optional: without them it answers 500. Returns no body — the ID you sent is the caseFileId. Example: evidence_case_file_create({ ID: \'&lt;generate a UUID v4&gt;\', title: \'Q1 2026 audit\', category: \'AUDIT\', code: \'&lt;the same UUID&gt;\' }) — use that ID as caseFileId in evidence_group_create.',
            action: 'Create case file',
          },
          {
            name: "EM Create Download Url",
            value: 'evidence_download_url_create',
            description: "Creates a temporary download URL for an evidence's stored file when you only hold the evidenceId (no group path needed — same bytes as evidence_group_evidence_download_url_create). Requires: generate_evidence or evidence_group_evidence_register → evidenceId.",
            action: 'Create download url',
          },
          {
            name: "EM Create Group",
            value: 'evidence_group_create',
            description: 'Creates an evidence group inside a case file — evidence records are always registered inside a group, never standalone (except via the legacy generate_evidence tool). Use when starting a new batch of related evidence (e.g. all files for one incident). Like evidence_case_file_create, `ID` is CALLER-SUPPLIED (generate a fresh UUID v4 yourself). Requires: evidence_case_file_create → caseFileId. The platform REQUIRES a `code` unique across every group of the tenant (≤ 50 characters; the ID itself works), although the contract marks it optional: without it it answers 500. Returns no body — the ID you sent is the evidenceGroupId. Example: evidence_group_create({ ID: \'&lt;generate a UUID v4&gt;\', code: \'&lt;the same UUID&gt;\', caseFileId, type: \'FILE\' }) — then evidence_group_evidence_register into it, and evidence_group_close once every evidence in the group has been uploaded.',
            action: 'Create group',
          },
          {
            name: "EM Create Group Evidence Download Url",
            value: 'evidence_group_evidence_download_url_create',
            description: "Creates a temporary download URL for an evidence file stored in a group (INTERNAL custody). Use to retrieve the original bytes after upload. Requires: caseFileId + evidenceGroupId + evidence_group_evidence_register → evidenceId.",
            action: 'Create group evidence download url',
          },
          {
            name: "EM Create Group Evidence Upload Url",
            value: 'evidence_group_evidence_upload_url_create',
            description: "Creates a fresh presigned upload URL for an ALREADY-REGISTERED evidence in a group — step 2 of the register-then-upload flow (PUT the file bytes to the returned URL). Use when the URL from evidence_group_evidence_register expired or was lost. Requires: caseFileId + evidenceGroupId + evidenceId. Who uploads: this tool only returns the presigned URL — you must PUT the raw file bytes to it yourself (no Authorization header; send x-amz-checksum-sha256 set to the base64 of the file's raw SHA-256 digest, or the upload answers 403 SignatureDoesNotMatch).",
            action: 'Create group evidence upload url',
          },
          {
            name: "EM Create Temp File Upload Url",
            value: 'evidence_temp_file_upload_url_create',
            description: "Creates a presigned upload URL for a TEMPORARY file not yet registered as evidence. Use for staging content that another operation will reference; for real evidence prefer the register-then-upload flow (evidence_group_evidence_register). Who uploads: this tool only returns the presigned URL — you must PUT the raw file bytes to it yourself (no Authorization header; no checksum header is needed: a temporary file is declared without a hash, so its URL is not signed with one).",
            action: 'Create temp file upload url',
          },
          {
            name: "EM Delete Evidence",
            value: 'evidence_delete',
            description: "Permanently deletes one evidence by evidenceId (no group path needed). Destructive; sealed content should not be deleted — use only for drafts or mis-registered evidence. Answers 409 while the evidence is still being timestamped (status IN_PROCESS, e.g. tspTimestamp STARTED): wait for get_evidence to show it finished, then delete (seen live on INT). Requires: evidence_group_evidence_register or generate_evidence → evidenceId.",
            action: 'Delete evidence',
          },
          {
            name: "EM Delete Group Evidence",
            value: 'evidence_group_evidence_delete',
            description: "Permanently deletes one evidence from an evidence group. Only makes sense while the group is still OPEN (sealed groups are immutable). Requires: caseFileId + evidenceGroupId + evidence_group_evidence_register → evidenceId.",
            action: 'Delete group evidence',
          },
          {
            name: "EM Delete Report",
            value: 'evidence_report_delete',
            description: "Permanently deletes a generated report by its reportId. Destructive — the signed document and its package stop being downloadable. Requires: evidence_case_file_report_generate → reportId. The underlying case file and its evidence are NOT touched.",
            action: 'Delete report',
          },
          {
            name: "EM Generate Evidence",
            value: 'generate_evidence',
            description: "Register a new evidence (legacy top-level name; not scoped to a specific evidence group at creation time, unlike evidence_group_evidence_register). Use for standalone evidence outside the group-based flow, or to keep an existing workflow as it is. Requires the file's SHA-256 hash. Custody type: INTERNAL = EAD Factory stores and custodies the file itself. EXTERNAL = The file lives outside EAD Factory — you attest to its hash only, EAD Factory never stores the bytes. Testimony (qualified proof) provider family: TSP = Trusted Service Provider — eIDAS-qualified electronic timestamp; the legally strongest proof tier. DLT = Distributed Ledger Technology — blockchain-anchored proof; immutable and independently verifiable. requiredTestimonyProviders takes provider NAMES (e.g. EADTrust — not 'TSP'), and every one must also appear in testimony's providers; an empty testimony is refused. Typical: testimony { TSP: { required: true, providers: ['EADTrust'] } } with requiredTestimonyProviders ['EADTrust']; DLT (ledger proof, provider Hedera) is coming soon: until the platform enables it, a DLT provider is refused (400 PROVIDER_NOT_CONFIGURED). INTERNAL custody needs fileName. Who uploads: this tool registers the evidence and returns a presigned URL — you must PUT the raw file bytes to it yourself (no Authorization header; send x-amz-checksum-sha256 set to the base64 of the file's raw SHA-256 digest, or the upload answers 403 SignatureDoesNotMatch).",
            action: 'Generate evidence',
          },
          {
            name: "EM Get Case File",
            value: 'evidence_case_file_get',
            description: "Retrieves a case file's details by ID. Use to confirm a case file exists, or to check its status before creating evidence groups or reports under it. Requires: evidence_case_file_create → caseFileId.",
            action: 'Get case file',
          },
          {
            name: "EM Get Case File Report Pdf Url",
            value: 'evidence_case_file_report_pdf_url_get',
            description: "Retrieves a download URL for the signed PDF document of a case-file report. Requires: evidence_case_file_report_generate → reportId (plus caseFileId). For the full evidence package (PDF + files + verification data) use evidence_case_file_report_zip_url_get.",
            action: 'Get case file report pdf url',
          },
          {
            name: "EM Get Case File Report Zip Url",
            value: 'evidence_case_file_report_zip_url_get',
            description: "Retrieves a download URL for the complete ZIP package of a case-file report (signed PDF plus evidence files and verification material). Requires: evidence_case_file_report_generate → reportId (plus caseFileId).",
            action: 'Get case file report zip url',
          },
          {
            name: "EM Get Evidence",
            value: 'get_evidence',
            description: "Retrieves an evidence record's details and status by ID (legacy top-level name). Use to check an evidence's timestamping status (IN_PROCESS / COMPLETED / ERROR) after registration. Requires: generate_evidence or evidence_group_evidence_register → evidenceId.",
            action: 'Get evidence',
          },
          {
            name: "EM Get Group",
            value: 'evidence_group_get',
            description: "Gets one evidence group's details — status (OPEN/CLOSED), seal information, and its evidences with their upload states. Use to verify every file was uploaded before evidence_group_close, or to check the seal after closing. Requires: caseFileId + evidence_group_create → evidenceGroupId.",
            action: 'Get group',
          },
          {
            name: "EM Get Group Evidence",
            value: 'evidence_group_evidence_get',
            description: "Gets one evidence's details (metadata, hash, custody, upload state) inside a specific evidence group. Requires: evidence_case_file_create → caseFileId, evidence_group_create → evidenceGroupId, evidence_group_evidence_register → evidenceId.",
            action: 'Get group evidence',
          },
          {
            name: "EM Get Report Pdf Url",
            value: 'evidence_report_pdf_url_get',
            description: "Retrieves a download URL for a report's signed PDF when you only hold the reportId (no caseFileId path needed — same document evidence_case_file_report_pdf_url_get returns). Requires: evidence_case_file_report_generate → reportId.",
            action: 'Get report pdf url',
          },
          {
            name: "EM Get Report Zip Url",
            value: 'evidence_report_zip_url_get',
            description: "Retrieves a download URL for a report's complete ZIP package when you only hold the reportId (same package evidence_case_file_report_zip_url_get returns). Requires: evidence_case_file_report_generate → reportId.",
            action: 'Get report zip url',
          },
          {
            name: "EM Get Thumbnail Url",
            value: 'evidence_thumbnail_url_get',
            description: "Retrieves a temporary URL for an image evidence's thumbnail at the requested size — use for quick visual verification without downloading the original file. Requires: caseFileId + evidenceGroupId + evidenceId (image-type evidence only) and a thumbnailSize path value.",
            action: 'Get thumbnail url',
          },
          {
            name: "EM Group Close",
            value: 'evidence_group_close',
            description: "Seals (closes) an evidence group, triggering qualified timestamping — after this, no more evidence can be added. Use only after every evidence registered in the group has had its file bytes uploaded to the presigned URL from evidence_group_evidence_register. Requires: evidence_group_create → evidenceGroupId, evidence_case_file_create → caseFileId, and the current evidencesCount. ASYNC: the group transitions OPEN → CLOSING → CLOSED; poll evidence_group_get until status is CLOSED before generating a report.",
            action: 'Group close',
          },
          {
            name: "EM Group Delete Bulk",
            value: 'evidence_group_delete_bulk',
            description: "Permanently deletes SEVERAL evidence groups of one case file in one call. Destructive — prefer evidence_group_discard for a single group, and never delete sealed groups that back issued reports. Requires: caseFileId + the evidenceGroupIds to delete (evidence_group_search to find them).",
            action: 'Group delete bulk',
          },
          {
            name: "EM Group Discard",
            value: 'evidence_group_discard',
            description: "Discards (deletes) an OPEN evidence group and its registered evidences — use to abandon a group you no longer intend to seal. Destructive; sealed (CLOSED) groups are immutable evidence and should not be discarded. Requires: caseFileId + evidence_group_create → evidenceGroupId.",
            action: 'Group discard',
          },
          {
            name: "EM Group Evidence Register",
            value: 'evidence_group_evidence_register',
            description: "Register a new evidence in a group — the first step of a 2-step upload (register, then PUT the file bytes to the returned upload URL). Use for each file you want to add to an OPEN evidence group. Requires: evidence_group_create → evidenceGroupId, evidence_case_file_create → caseFileId, and the file's SHA-256 hash (compute it before calling). Do not call evidence_group_close until every registered evidence's bytes have been uploaded. Custody type: INTERNAL = EAD Factory stores and custodies the file itself. EXTERNAL = The file lives outside EAD Factory — you attest to its hash only, EAD Factory never stores the bytes. Testimony (qualified proof) provider family: TSP = Trusted Service Provider — eIDAS-qualified electronic timestamp; the legally strongest proof tier. DLT = Distributed Ledger Technology — blockchain-anchored proof; immutable and independently verifiable. requiredTestimonyProviders takes provider NAMES (e.g. EADTrust — not 'TSP'), and every one must also appear in testimony's providers; an empty testimony is refused. Typical: testimony { TSP: { required: true, providers: ['EADTrust'] } } with requiredTestimonyProviders ['EADTrust']; DLT (ledger proof, provider Hedera) is coming soon: until the platform enables it, a DLT provider is refused (400 PROVIDER_NOT_CONFIGURED). INTERNAL custody needs fileName. Who uploads: this tool registers the evidence and returns a presigned URL — you must PUT the raw file bytes to it yourself (no Authorization header; send x-amz-checksum-sha256 set to the base64 of the file's raw SHA-256 digest, or the upload answers 403 SignatureDoesNotMatch).",
            action: 'Group evidence register',
          },
          {
            name: "EM Group Update Bulk",
            value: 'evidence_group_update_bulk',
            description: "Updates the editable metadata of SEVERAL evidence groups in one call (each entry carries its own evidenceGroupId and changes). Prefer evidence_group_update for a single group. Requires: the evidenceGroupIds to update (evidence_group_search to find them).",
            action: 'Group update bulk',
          },
          {
            name: "EM Multipart Upload Start",
            value: 'evidence_multipart_upload_start',
            description: "Starts a MULTIPART upload session for a large evidence file and REGISTERS the evidence itself (returns the upload ID). Use when a single presigned PUT is not enough for the file size. Mint a NEW evidenceId: do not register it first — an ID that already exists answers 409 evidence_already_exist (seen live on INT, 2026-11-28). Send testimony and requiredTestimonyProviders by provider name, as in evidence_group_evidence_register. Who uploads: this connector offers neither the per-part upload links nor the step that completes a multipart upload, so a multipart upload cannot be finished from n8n. For a file that fits in a single upload, register it with evidence_group_evidence_register and PUT the file to the upload URL it returns.",
            action: 'Multipart upload start',
          },
          {
            name: "EM Preview Case File Report",
            value: 'evidence_case_file_report_preview',
            description: "Generates an UNSIGNED preview of a case file's evidentiary report so you can check its content before producing the signed version with evidence_case_file_report_generate. Requires: evidence_case_file_create → caseFileId, with sealed evidence groups inside.",
            action: 'Preview case file report',
          },
          {
            name: "EM Search Case File",
            value: 'evidence_case_file_search',
            description: "Searches case files with optional filters (name, status, dates, pagination). Use to find a caseFileId when you don't have it, or to list what exists before creating a new case file with evidence_case_file_create.",
            action: 'Search case file',
          },
          {
            name: "EM Search Evidence",
            value: 'evidence_search',
            description: "Searches evidences across the tenant with optional filters (state, dates, pagination) — not scoped to one group. Use to find an evidenceId or audit what exists; for one group's content use evidence_group_get instead.",
            action: 'Search evidence',
          },
          {
            name: "EM Search Group",
            value: 'evidence_group_search',
            description: "Searches evidence groups across case files with optional filters (status, dates, pagination). Use to find an evidenceGroupId or list groups pending sealing; for one group's full detail use evidence_group_get.",
            action: 'Search group',
          },
          {
            name: "EM Update Bulk",
            value: 'evidence_update_bulk',
            description: "Updates the editable metadata of SEVERAL evidences in one call (each entry carries its own evidenceId and changes). Prefer evidence_update for a single evidence. Requires: the evidenceIds to update (evidence_search to find them).",
            action: 'Update bulk',
          },
          {
            name: "EM Update Case File",
            value: 'evidence_case_file_update',
            description: "Updates a single case file's editable metadata (e.g. name, description). Requires: evidence_case_file_create or evidence_case_file_search → caseFileId. To change its OPEN/CLOSE lifecycle state use evidence_case_file_status_update instead.",
            action: 'Update case file',
          },
          {
            name: "EM Update Case File Report",
            value: 'evidence_case_file_report_update',
            description: "Updates a previously generated case-file report's metadata. Requires: evidence_case_file_report_generate → reportId (and the caseFileId it belongs to). Does not re-generate the report content — generate a new report for updated evidence.",
            action: 'Update case file report',
          },
          {
            name: "EM Update Case File Status",
            value: 'evidence_case_file_status_update',
            description: "Changes a case file's lifecycle status (OPEN or CLOSE). Use CLOSE when work on the case file is finished and it should no longer accept new evidence groups; reopen with OPEN. Requires: evidence_case_file_create or evidence_case_file_search → caseFileId.",
            action: 'Update case file status',
          },
          {
            name: "EM Update Evidence",
            value: 'evidence_update',
            description: "Updates a single evidence's editable metadata (e.g. name, description) by evidenceId. The file content and hash are immutable — re-register a new evidence for changed files. Requires: evidence_group_evidence_register or generate_evidence → evidenceId.",
            action: 'Update evidence',
          },
          {
            name: "EM Update Group",
            value: 'evidence_group_update',
            description: "Updates an evidence group's editable metadata (e.g. name, description). Only meaningful while the group is OPEN — sealed groups are immutable. Requires: caseFileId + evidence_group_create → evidenceGroupId.",
            action: 'Update group',
          },
          {
            name: "EM Upload Url Create",
            value: 'evidence_upload_url_create',
            description: "Creates a fresh presigned upload URL for an already-registered evidence by evidenceId — step 2 of the register-then-upload flow (PUT the file bytes to the returned URL). Pairs with generate_evidence the way evidence_group_evidence_upload_url_create pairs with evidence_group_evidence_register. Requires: generate_evidence → evidenceId. Who uploads: this tool only returns the presigned URL — you must PUT the raw file bytes to it yourself (no Authorization header; send x-amz-checksum-sha256 set to the base64 of the file's raw SHA-256 digest, or the upload answers 403 SignatureDoesNotMatch).",
            action: 'Upload url create',
          },
        ],
        default: 'evidence_case_file_relationship_assign',
      },
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { '@version': [1], resource: ['notification'] } },
        options: [
          {
            name: "NM Add Document",
            value: 'notification_document_add',
            description: 'Registers one or more document attachments (metadata only — fileName + SHA-256 hash) on a draft notification request. Use once per batch of documents before activating. Requires: notification_request_create → requestId. This only registers metadata: the result\'s uploadLinks carry one presigned URL per attachment (URL, expiration, fileId) — call notification_document_upload_url_create only when a link has expired, passing its fileId as attachmentId. Who uploads: you must PUT each file\'s raw bytes to its uploadLinks URL yourself (no Authorization header; send x-amz-checksum-sha256 set to the base64 of the file\'s raw SHA-256 digest, or the upload answers 403 SignatureDoesNotMatch). No operation of this connector uploads notification attachments, so this PUT is always yours.',
            action: 'Add document',
          },
          {
            name: "NM Add Receiver",
            value: 'notification_receiver_add',
            description: "Adds one or more receivers to a draft notification request — each receiver becomes its own per-channel notification under the shared requestId (there is no separate receiverId; track receivers by the notificationIds this call returns). Use once per batch of receivers before calling notification_request_send; if the request was created with `autosend: true`, they are messaged without that call. Requires: notification_request_create → requestId. Each receiver's shape depends on its `provider` (SMTP/SMS/NOTICEMAN/WFB) — see the schema for the fields each variant needs. Notification delivery provider: SMTP = Email delivery. SMS = SMS text message delivery. NOTICEMAN = EAD Factory's own certified notification channel (qualified electronic delivery). NOTICEMAN_AND_WHATSAPP = Certified channel plus a WhatsApp copy. NOTICEMAN_AND_WHATSAPP_AND_RCS = Certified channel plus WhatsApp and RCS copies. NOTICEMAN_AND_RCS = Certified channel plus an RCS (Rich Communication Services) copy. WFB = WhatsApp Business messaging, uncertified (no Noticeman qualified channel). RCS = RCS (Rich Communication Services) messaging only, uncertified.",
            action: 'Add receiver',
          },
          {
            name: "NM Certificate Generate",
            value: 'notification_certificate_generate',
            description: "Generates a delivery-certificate report for one or more notifications on a request. Use once notification_request_status shows the relevant notifications have left their in-flight state. Requires: notification_request_create → requestId, notification_request_status → notificationIds. Returns a reportId — call notification_certificate_pdf_url_get with it to get the actual download URL (2-step, same shape as Evidence's report tools).",
            action: 'Certificate generate',
          },
          {
            name: "NM Create Document Download Url",
            value: 'notification_document_download_url_create',
            description: "Creates a presigned download URL for a document attachment on a notification request. Requires: notification_request_create → requestId, notification_document_add → attachmentId.",
            action: 'Nm create document download url',
          },
          {
            name: "NM Create Document Upload Url",
            value: 'notification_document_upload_url_create',
            description: 'Creates a fresh presigned upload URL for a document attachment already registered via notification_document_add — needed only when the uploadLinks URL that call returned has expired. Requires: notification_request_create → requestId, and the attachment\'s ID as attachmentId (the fileId in notification_document_add\'s uploadLinks). Who uploads: this tool only returns the presigned URL — you must PUT the raw file bytes to it yourself (no Authorization header; send x-amz-checksum-sha256 set to the base64 of the file\'s raw SHA-256 digest, or the upload answers 403 SignatureDoesNotMatch). No operation of this connector uploads notification attachments, so this PUT is always yours.',
            action: 'Create document upload url',
          },
          {
            name: "NM Create Request",
            value: 'notification_request_create',
            description: "Creates a new notification request (draft) — the top-level container for receivers and attachments in a certified-notification flow. Use this first, before any other Notification-manager tool. No prerequisites. With `autosend: true` it is sent as soon as it is created (or once its attachments are uploaded). To add receivers and documents over several calls and send with notification_request_send, set `autosend: false`: omitted, your account's default applies, and it may be to send. `language` and `data` are both required: `data.provider` names the channel (SMTP, NOTICEMAN, SMS, WFB, RCS) and `data` carries that channel's block — for SMTP, `data.smtp` with a `subject` and at least one `receiver`; for NOTICEMAN, `data.noticeman` with those plus `sender.address` and `notificationType`. Without `data` the platform answers 500 with no detail. Returns requestId and one notificationId per receiver given here.",
            action: 'Create request',
          },
          {
            name: "NM Get Certificate Pdf Url",
            value: 'notification_certificate_pdf_url_get',
            description: "Retrieves the download URL for a previously generated notification delivery certificate. Requires: notification_certificate_generate → reportId.",
            action: 'Get certificate pdf url',
          },
          {
            name: "NM Request Status",
            value: 'notification_request_status',
            description: "Searches notifications, optionally filtered by requestId and/or delivery state — the closest equivalent to \"checking a request's status\": a request fans out into one notification per receiver, each with its own state history, so this returns every notification matching the filter with its current state. Omit requestId to search across every request. Requires: notification_request_create → requestId (if filtering to one request).",
            action: 'Request status',
          },
          {
            name: "NM Send Request",
            value: 'notification_request_send',
            description: "Activates a notification request, triggering delivery to every added receiver across their configured channels (email/SMS/Noticeman/WhatsApp/RCS). It returns as soon as the platform accepts the request and does not wait for delivery: read the state of each notification with notification_request_status. Requires: notification_request_create → requestId, at least one receiver added via notification_receiver_add.",
            action: 'Send request',
          },
        ],
        default: 'notification_document_add',
      },
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { '@version': [2], resource: ['notification'] } },
        options: [
          {
            name: "NM Add Document",
            value: 'notification_document_add',
            description: 'Registers one or more document attachments (metadata only — fileName + SHA-256 hash) on a draft notification request. Use once per batch of documents before activating. Requires: notification_request_create → requestId. This only registers metadata: the result\'s uploadLinks carry one presigned URL per attachment (URL, expiration, fileId) — call notification_document_upload_url_create only when a link has expired, passing its fileId as attachmentId. Who uploads: you must PUT each file\'s raw bytes to its uploadLinks URL yourself (no Authorization header; send x-amz-checksum-sha256 set to the base64 of the file\'s raw SHA-256 digest, or the upload answers 403 SignatureDoesNotMatch). No operation of this connector uploads notification attachments, so this PUT is always yours.',
            action: 'Add document',
          },
          {
            name: "NM Add Receiver",
            value: 'notification_receiver_add',
            description: "Adds one or more receivers to a draft notification request — each receiver becomes its own per-channel notification under the shared requestId (there is no separate receiverId; track receivers by the notificationIds this call returns). Use once per batch of receivers before calling notification_request_send; if the request was created with `autosend: true`, they are messaged without that call. Requires: notification_request_create → requestId. Each receiver's shape depends on its `provider` (SMTP/SMS/NOTICEMAN/WFB) — see the schema for the fields each variant needs. Notification delivery provider: SMTP = Email delivery. SMS = SMS text message delivery. NOTICEMAN = EAD Factory's own certified notification channel (qualified electronic delivery). NOTICEMAN_AND_WHATSAPP = Certified channel plus a WhatsApp copy. NOTICEMAN_AND_WHATSAPP_AND_RCS = Certified channel plus WhatsApp and RCS copies. NOTICEMAN_AND_RCS = Certified channel plus an RCS (Rich Communication Services) copy. WFB = WhatsApp Business messaging, uncertified (no Noticeman qualified channel). RCS = RCS (Rich Communication Services) messaging only, uncertified.",
            action: 'Add receiver',
          },
          {
            name: "NM Certificate Generate",
            value: 'notification_certificate_generate',
            description: "Generates a delivery-certificate report for one or more notifications on a request. Use once notification_request_status shows the relevant notifications have left their in-flight state. Requires: notification_request_create → requestId, notification_request_status → notificationIds. Returns a reportId — call notification_certificate_pdf_url_get with it to get the actual download URL (2-step, same shape as Evidence's report tools).",
            action: 'Certificate generate',
          },
          {
            name: "NM Create Document Upload Url",
            value: 'notification_document_upload_url_create',
            description: 'Creates a fresh presigned upload URL for a document attachment already registered via notification_document_add — needed only when the uploadLinks URL that call returned has expired. Requires: notification_request_create → requestId, and the attachment\'s ID as attachmentId (the fileId in notification_document_add\'s uploadLinks). Who uploads: this tool only returns the presigned URL — you must PUT the raw file bytes to it yourself (no Authorization header; send x-amz-checksum-sha256 set to the base64 of the file\'s raw SHA-256 digest, or the upload answers 403 SignatureDoesNotMatch). No operation of this connector uploads notification attachments, so this PUT is always yours.',
            action: 'Create document upload url',
          },
          {
            name: "NM Create Request",
            value: 'notification_request_create',
            description: "Creates a new notification request (draft) — the top-level container for receivers and attachments in a certified-notification flow. Use this first, before any other Notification-manager tool. No prerequisites. With `autosend: true` it is sent as soon as it is created (or once its attachments are uploaded). To add receivers and documents over several calls and send with notification_request_send, set `autosend: false`: omitted, your account's default applies, and it may be to send. `language` and `data` are both required: `data.provider` names the channel (SMTP, NOTICEMAN, SMS, WFB, RCS) and `data` carries that channel's block — for SMTP, `data.smtp` with a `subject` and at least one `receiver`; for NOTICEMAN, `data.noticeman` with those plus `sender.address` and `notificationType`. Without `data` the platform answers 500 with no detail. Returns requestId and one notificationId per receiver given here.",
            action: 'Create request',
          },
          {
            name: "NM Get Certificate Pdf Url",
            value: 'notification_certificate_pdf_url_get',
            description: "Retrieves the download URL for a previously generated notification delivery certificate. Requires: notification_certificate_generate → reportId.",
            action: 'Get certificate pdf url',
          },
          {
            name: "NM Request Status",
            value: 'notification_request_status',
            description: "Searches notifications, optionally filtered by requestId and/or delivery state — the closest equivalent to \"checking a request's status\": a request fans out into one notification per receiver, each with its own state history, so this returns every notification matching the filter with its current state. Omit requestId to search across every request. Requires: notification_request_create → requestId (if filtering to one request).",
            action: 'Request status',
          },
          {
            name: "NM Send Request",
            value: 'notification_request_send',
            description: "Activates a notification request, triggering delivery to every added receiver across their configured channels (email/SMS/Noticeman/WhatsApp/RCS). It returns as soon as the platform accepts the request and does not wait for delivery: read the state of each notification with notification_request_status. Requires: notification_request_create → requestId, at least one receiver added via notification_receiver_add.",
            action: 'Send request',
          },
        ],
        default: 'notification_document_add',
      },
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['signature'] } },
        options: [
          {
            name: "SM Activate Signature Request",
            value: 'activate_signature_request',
            description: "Activates a signature request, sending signing notifications to every added signatory — after this, no more documents or signatories can be added (use add_validator_to_signatory / add_observer_to_document before activating if you need those roles). Requires: create_signature_request → signatureRequestId, at least one document (add_document_to_signature_request) with its bytes uploaded, and at least one signatory per document (add_signatory_to_document).",
            action: 'Activate signature request',
          },
          {
            name: "SM Add Document To Signature Request",
            value: 'add_document_to_signature_request',
            description: "Adds a document to a signature request — the first step of a 2-step upload (add, then PUT the file bytes to the returned upload URL). Use once per document that needs signing. Requires: create_signature_request → signatureRequestId, and the document's SHA-256 hash (compute it before calling). Add signatories with add_signatory_to_document before activating. Signature type: INTERPOSITION = EAD Factory mediates the signing act on the signatory's behalf (e.g. an OTP sent via WhatsApp/SMS) — the signatory needs no software or certificate. ADVANCED = Advanced electronic signature — the signatory signs directly (signing pad or certificate); a stronger legal tier than INTERPOSITION. OTHER = A signature type not covered by INTERPOSITION or ADVANCED. Who uploads: this tool registers the document and returns a presigned URL — you must PUT the raw file bytes to it yourself (no Authorization header; send x-amz-checksum-sha256 set to the base64 of the file's raw SHA-256 digest, or the upload answers 403 SignatureDoesNotMatch).",
            action: 'Add document to signature request',
          },
          {
            name: "SM Add Observer To Document",
            value: 'add_observer_to_document',
            description: "Adds an observer to a signature request's document: a person who receives read-only visibility of the process and the signed result without signing. Add observers BEFORE activate_signature_request. Requires: create_signature_request → signatureRequestId, add_document_to_signature_request → documentId.",
            action: 'Add observer to document',
          },
          {
            name: "SM Add Signatory To Document",
            value: 'add_signatory_to_document',
            description: "Adds a signatory (by name + email) to a document within a signature request. Use once per person who needs to sign that specific document. Requires: create_signature_request → signatureRequestId, add_document_to_signature_request → documentId. Add all signatories before calling activate_signature_request — signatories cannot be added after activation.",
            action: 'Add signatory to document',
          },
          {
            name: "SM Add Validator To Signatory",
            value: 'add_validator_to_signatory',
            description: "Adds a validator to a document's signatory: a person who must approve (validate) that signatory's identity or the document before the signature can proceed. Add validators BEFORE activate_signature_request. Requires: add_document_to_signature_request → documentId, add_signatory_to_document → signatoryId.",
            action: 'Add validator to signatory',
          },
          {
            name: "SM Cancel Request",
            value: 'signature_request_cancel',
            description: "Cancels a signature request — no further signing can occur. Use when a request was activated in error or is no longer needed. Its signatories are messaged that it was cancelled (its validators and observers too, when the request has `notifications` on), also when it is a draft and they had never been invited. Requires: create_signature_request → signatureRequestId. Cannot be undone.",
            action: 'Cancel request',
          },
          {
            name: "SM Certificate Generate",
            value: 'signature_certificate_generate',
            description: "Generates the well-signed appearance certificate document for a signature request. Use once every signatory has signed (check with get_signature_request). Requires: create_signature_request → signatureRequestId. Unlike EAD Enterprise's equivalent tool (a GET that polls an already-generated URL), this triggers generation and returns the result in the same call.",
            action: 'Certificate generate',
          },
          {
            name: "SM Create Signature Request",
            value: 'create_signature_request',
            description: "Creates a new signature request — the top-level container for documents and signatories in a signing flow. Use this first, before add_document_to_signature_request. No prerequisites. The platform posts the request's status changes to every address in `webhookUris`. Example: create_signature_request({ name: 'NDA — Acme Corp', createdBy: 'jane@company.com' }) returns { ID, ... } — use the returned ID as signatureRequestId in subsequent calls.",
            action: 'Create signature request',
          },
          {
            name: "SM Get Document Download Url",
            value: 'signature_document_download_url_get',
            description: "Retrieves the download link for the FINAL, well-signed version of a document — the actual signed file, once every signatory has signed. Requires: create_signature_request → signatureRequestId, add_document_to_signature_request → documentId. Use get_signature_request first to confirm signing is complete before calling this. Not to be confused with signature_certificate_generate, which produces a separate appearance certificate document, not the signed document itself.",
            action: 'Get document download url',
          },
          {
            name: "SM Get Signature Request",
            value: 'get_signature_request',
            description: "Retrieves a signature request's details and status by ID (legacy top-level name). Use to check signing progress after activation. Requires: create_signature_request → signatureRequestId.",
            action: 'Get signature request',
          },
          {
            name: "SM List Request",
            value: 'signature_request_list',
            description: "List signature requests, optionally filtered by close condition among other criteria. Use to find a request when you don't have its ID (e.g. by name or status). Signature-request close condition: ALL_REQUIRED = The request only closes once EVERY signatory has signed. PARTIAL_ALLOWED = The request can close once the minimum required signatories have signed, even if others haven't yet.",
            action: 'List request',
          },
          {
            name: "SM Set Coordinate",
            value: 'signature_coordinate_set',
            description: "Sets the on-page (x, y, page) coordinates where a signatory's signature appears on a document. Use after add_signatory_to_document if the signature placement needs to be explicit rather than auto-positioned. Requires: create_signature_request → signatureRequestId, add_document_to_signature_request → documentId, add_signatory_to_document → signatoryId.",
            action: 'Set coordinate',
          },
        ],
        default: 'activate_signature_request',
      },
      {
        displayName: "Request ID",
        name: 'requestId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID you generate yourself to identify THIS bulk request — it is not obtained from any other tool, and it is NOT a notification request ID. The upstream API does not document what it does with the value; send a fresh UUID per batch.",
        required: true,
        displayOptions: { show: { operation: ['evidence_case_file_delete_bulk'] } },
      },
      {
        displayName: "IDs",
        name: 'ids',
        type: 'json',
        default: {},
        required: true,
        displayOptions: { show: { operation: ['evidence_case_file_delete_bulk'] } },
      },
      {
        displayName: "Filter",
        name: 'filter',
        type: 'json',
        default: {},
        description: "Search filter — flat fields become query parameters. Example for case files: {\"status\":\"OPEN\",\"page\":0,\"size\":20}. Results are returned under \"records\".",
        required: true,
        displayOptions: { show: { operation: ['evidence_case_file_search'] } },
      },
      {
        displayName: "ID",
        name: 'id',
        type: 'string',
        default: "",
        description: "UUID v4 identifier. Leave empty — the node generates it automatically.",
        displayOptions: { show: { operation: ['evidence_case_file_create'] } },
      },
      {
        displayName: "Code",
        name: 'code',
        type: 'string',
        default: "",
        displayOptions: { show: { operation: ['evidence_case_file_create'] } },
      },
      {
        displayName: "Item Description",
        name: 'description',
        type: 'string',
        default: "",
        description: "Short plain-text description (e.g. \"My case file\"). Required by the API.",
        required: true,
        displayOptions: { show: { operation: ['evidence_case_file_create'] } },
      },
      {
        displayName: "Category",
        name: 'category',
        type: 'string',
        default: "",
        displayOptions: { show: { operation: ['evidence_case_file_create'] } },
      },
      {
        displayName: "Owner",
        name: 'owner',
        type: 'string',
        default: "",
        displayOptions: { show: { operation: ['evidence_case_file_create'] } },
      },
      {
        displayName: "Title",
        name: 'title',
        type: 'string',
        default: "",
        displayOptions: { show: { operation: ['evidence_case_file_create'] } },
      },
      {
        displayName: "IDs",
        name: 'ids',
        type: 'json',
        default: {},
        required: true,
        displayOptions: { show: { operation: ['evidence_case_file_update_bulk'] } },
      },
      {
        displayName: "Patch",
        name: 'patch',
        type: 'json',
        default: {},
        displayOptions: { show: { operation: ['evidence_case_file_update_bulk'] } },
      },
      {
        displayName: "Case File ID",
        name: 'caseFileId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the parent case file. Obtain from evidence_case_file_create.",
        required: true,
        displayOptions: { show: { operation: ['evidence_case_file_get'] } },
      },
      {
        displayName: "Case File ID",
        name: 'caseFileId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the parent case file. Obtain from evidence_case_file_create.",
        required: true,
        displayOptions: { show: { operation: ['evidence_case_file_update'] } },
      },
      {
        displayName: "Code",
        name: 'code',
        type: 'string',
        default: "",
        displayOptions: { show: { operation: ['evidence_case_file_update'] } },
      },
      {
        displayName: "Item Description",
        name: 'description',
        type: 'string',
        default: "",
        description: "Short plain-text description (e.g. \"My case file\"). Required by the API.",
        required: true,
        displayOptions: { show: { operation: ['evidence_case_file_update'] } },
      },
      {
        displayName: "Category",
        name: 'category',
        type: 'string',
        default: "",
        displayOptions: { show: { operation: ['evidence_case_file_update'] } },
      },
      {
        displayName: "Owner",
        name: 'owner',
        type: 'string',
        default: "",
        displayOptions: { show: { operation: ['evidence_case_file_update'] } },
      },
      {
        displayName: "Title",
        name: 'title',
        type: 'string',
        default: "",
        displayOptions: { show: { operation: ['evidence_case_file_update'] } },
      },
      {
        displayName: "Case File ID",
        name: 'caseFileId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the parent case file. Obtain from evidence_case_file_create.",
        required: true,
        displayOptions: { show: { operation: ['evidence_case_file_relationship_assign'] } },
      },
      {
        displayName: "Item Type",
        name: 'itemType',
        type: 'options',
        options: [
          { name: "Chat Conversation", value: "CHAT_CONVERSATION" },
        ],
        default: "CHAT_CONVERSATION",
        required: true,
        displayOptions: { show: { operation: ['evidence_case_file_relationship_assign'] } },
      },
      {
        displayName: "Item Value",
        name: 'itemValue',
        type: 'string',
        default: "",
        required: true,
        displayOptions: { show: { operation: ['evidence_case_file_relationship_assign'] } },
      },
      {
        displayName: "Case File ID",
        name: 'caseFileId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the parent case file. Obtain from evidence_case_file_create.",
        required: true,
        displayOptions: { show: { operation: ['evidence_case_file_report_preview'] } },
      },
      {
        displayName: "Template",
        name: 'template',
        type: 'string',
        default: "",
        description: "MANDATORY. Uppercase identifier matching ^[A-Z][A-Z0-9_]+$, e.g. DEFAULT_TEMPLATE. A lowercase value is rejected client-side before the request is sent.",
        required: true,
        displayOptions: { show: { operation: ['evidence_case_file_report_preview'] } },
      },
      {
        displayName: "Language Code",
        name: 'languageCode',
        type: 'string',
        default: "es_ES",
        description: "Language of the generated report/certificate. Locale form — e.g. \"es_ES\", \"en_GB\". (Distinct from the Language field on notice/signature operations, which takes a bare \"es\"/\"en\".)",
        required: true,
        displayOptions: { show: { operation: ['evidence_case_file_report_preview'] } },
      },
      {
        displayName: "Data",
        name: 'data',
        type: 'json',
        default: {},
        description: 'Report data — the evidence groups (and their evidences) to include. Example: {"groups":[{"ID":"&lt;uuid&gt;","code":"GRP-1","name":"Group 1","type":"FILE","capturedFrom":"2026-01-01T00:00:00Z","capturedUntil":"2026-01-01T00:00:00Z","evidences":[{"ID":"&lt;uuid&gt;","title":"Evidence 1"}]}]}.',
        displayOptions: { show: { operation: ['evidence_case_file_report_preview'] } },
      },
      {
        displayName: "Ignore Not Completed Evidences",
        name: 'ignoreNotCompletedEvidences',
        type: 'boolean',
        default: false,
        description: "Whether to enable this option. OPTIONAL. When true, evidences that are not COMPLETED are excluded from the report/preview instead of failing the generation. Defaults to the tenant configuration.",
        displayOptions: { show: { operation: ['evidence_case_file_report_preview'] } },
      },
      {
        displayName: "Case File ID",
        name: 'caseFileId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the parent case file. Obtain from evidence_case_file_create.",
        required: true,
        displayOptions: { show: { operation: ['evidence_case_file_report_generate'] } },
      },
      {
        displayName: "Report ID",
        name: 'reportId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the report.",
        required: true,
        displayOptions: { show: { operation: ['evidence_case_file_report_generate'] } },
      },
      {
        displayName: "Filename",
        name: 'filename',
        type: 'string',
        default: "",
        displayOptions: { show: { operation: ['evidence_case_file_report_generate'] } },
      },
      {
        displayName: "Template",
        name: 'template',
        type: 'string',
        default: "",
        description: "MANDATORY. Uppercase identifier matching ^[A-Z][A-Z0-9_]+$, e.g. DEFAULT_TEMPLATE. A lowercase value is rejected client-side before the request is sent.",
        required: true,
        displayOptions: { show: { operation: ['evidence_case_file_report_generate'] } },
      },
      {
        displayName: "Language Code",
        name: 'languageCode',
        type: 'string',
        default: "es_ES",
        description: "Language of the generated report/certificate. Locale form — e.g. \"es_ES\", \"en_GB\". (Distinct from the Language field on notice/signature operations, which takes a bare \"es\"/\"en\".)",
        required: true,
        displayOptions: { show: { operation: ['evidence_case_file_report_generate'] } },
      },
      {
        displayName: "Data",
        name: 'data',
        type: 'json',
        default: {},
        description: 'Report data — the evidence groups (and their evidences) to include. Example: {"groups":[{"ID":"&lt;uuid&gt;","code":"GRP-1","name":"Group 1","type":"FILE","capturedFrom":"2026-01-01T00:00:00Z","capturedUntil":"2026-01-01T00:00:00Z","evidences":[{"ID":"&lt;uuid&gt;","title":"Evidence 1"}]}]}.',
        displayOptions: { show: { operation: ['evidence_case_file_report_generate'] } },
      },
      {
        displayName: "Ignore Not Completed Evidences",
        name: 'ignoreNotCompletedEvidences',
        type: 'boolean',
        default: false,
        description: "Whether to enable this option. OPTIONAL. When true, evidences that are not COMPLETED are excluded from the report/preview instead of failing the generation. Defaults to the tenant configuration.",
        displayOptions: { show: { operation: ['evidence_case_file_report_generate'] } },
      },
      {
        displayName: "Case File ID",
        name: 'caseFileId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the parent case file. Obtain from evidence_case_file_create.",
        required: true,
        displayOptions: { show: { operation: ['evidence_case_file_report_update'] } },
      },
      {
        displayName: "Report ID",
        name: 'reportId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the report.",
        required: true,
        displayOptions: { show: { operation: ['evidence_case_file_report_update'] } },
      },
      {
        displayName: "Case File ID",
        name: 'caseFileId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the parent case file. Obtain from evidence_case_file_create.",
        required: true,
        displayOptions: { show: { operation: ['evidence_case_file_report_pdf_url_get'] } },
      },
      {
        displayName: "Report ID",
        name: 'reportId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the report.",
        required: true,
        displayOptions: { show: { operation: ['evidence_case_file_report_pdf_url_get'] } },
      },
      {
        displayName: "Case File ID",
        name: 'caseFileId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the parent case file. Obtain from evidence_case_file_create.",
        required: true,
        displayOptions: { show: { operation: ['evidence_case_file_report_zip_url_get'] } },
      },
      {
        displayName: "Report ID",
        name: 'reportId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the report.",
        required: true,
        displayOptions: { show: { operation: ['evidence_case_file_report_zip_url_get'] } },
      },
      {
        displayName: "Case File ID",
        name: 'caseFileId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the parent case file. Obtain from evidence_case_file_create.",
        required: true,
        displayOptions: { show: { operation: ['evidence_case_file_status_update'] } },
      },
      {
        displayName: "Status",
        name: 'status',
        type: 'json',
        default: {},
        required: true,
        displayOptions: { show: { operation: ['evidence_case_file_status_update'] } },
      },
      {
        displayName: "Report ID",
        name: 'reportId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the report.",
        required: true,
        displayOptions: { show: { operation: ['evidence_report_delete'] } },
      },
      {
        displayName: "Case File ID",
        name: 'caseFileId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the parent case file. Obtain from evidence_case_file_create.",
        required: true,
        displayOptions: { show: { operation: ['evidence_group_evidence_register'] } },
      },
      {
        displayName: "Evidence Group ID",
        name: 'evidenceGroupId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the evidence group. Obtain from evidence_group_create.",
        required: true,
        displayOptions: { show: { operation: ['evidence_group_evidence_register'] } },
      },
      {
        displayName: "Evidence ID",
        name: 'evidenceId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the evidence record. Obtain from evidence_group_evidence_register or generate_evidence.",
        required: true,
        displayOptions: { show: { operation: ['evidence_group_evidence_register'] } },
      },
      {
        displayName: "Hash",
        name: 'hash',
        type: 'string',
        default: "",
        required: true,
        displayOptions: { show: { operation: ['evidence_group_evidence_register'] } },
      },
      {
        displayName: "Created By",
        name: 'createdBy',
        type: 'string',
        default: "",
        displayOptions: { show: { operation: ['evidence_group_evidence_register'] } },
      },
      {
        displayName: "Title",
        name: 'title',
        type: 'string',
        default: "",
        displayOptions: { show: { operation: ['evidence_group_evidence_register'] } },
      },
      {
        displayName: "Type",
        name: 'type',
        type: 'string',
        default: "",
        displayOptions: { show: { operation: ['evidence_group_evidence_register'] } },
      },
      {
        displayName: "Captured At",
        name: 'capturedAt',
        type: 'string',
        default: "",
        required: true,
        displayOptions: { show: { operation: ['evidence_group_evidence_register'] } },
      },
      {
        displayName: "Custody Type",
        name: 'custodyType',
        type: 'options',
        options: [
          { name: "External", value: "EXTERNAL" },
          { name: "Internal", value: "INTERNAL" },
        ],
        default: "INTERNAL",
        description: "Who holds the file. INTERNAL = the platform stores and custodies it. EXTERNAL = it lives outside; only its hash is attested.",
        required: true,
        displayOptions: { show: { operation: ['evidence_group_evidence_register'] } },
      },
      {
        displayName: "File Name",
        name: 'fileName',
        type: 'string',
        default: "",
        displayOptions: { show: { operation: ['evidence_group_evidence_register'] } },
      },
      {
        displayName: "Testimony",
        name: 'testimony',
        type: 'json',
        default: {},
        description: "Qualified-timestamp providers, keyed by family (TSP=eIDAS timestamp, DLT=blockchain). Example: {\"TSP\":{\"required\":true,\"providers\":[\"EADTrust\"]}}. Valid providers: EADTrust, EADTrustCompanySeal, Kepler, LACNet.",
        required: true,
        displayOptions: { show: { operation: ['evidence_group_evidence_register'] } },
      },
      {
        displayName: "Required Testimony Providers",
        name: 'requiredTestimonyProviders',
        type: 'json',
        default: {},
        description: "Testimony providers required for this evidence (overrides tenant config). Example: [\"EADTrust\"], or [] for none.",
        required: true,
        displayOptions: { show: { operation: ['evidence_group_evidence_register'] } },
      },
      {
        displayName: "Case File ID",
        name: 'caseFileId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the parent case file. Obtain from evidence_case_file_create.",
        required: true,
        displayOptions: { show: { operation: ['evidence_group_evidence_get'] } },
      },
      {
        displayName: "Evidence Group ID",
        name: 'evidenceGroupId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the evidence group. Obtain from evidence_group_create.",
        required: true,
        displayOptions: { show: { operation: ['evidence_group_evidence_get'] } },
      },
      {
        displayName: "Evidence ID",
        name: 'evidenceId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the evidence record. Obtain from evidence_group_evidence_register or generate_evidence.",
        required: true,
        displayOptions: { show: { operation: ['evidence_group_evidence_get'] } },
      },
      {
        displayName: "Case File ID",
        name: 'caseFileId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the parent case file. Obtain from evidence_case_file_create.",
        required: true,
        displayOptions: { show: { operation: ['evidence_group_evidence_delete'] } },
      },
      {
        displayName: "Evidence Group ID",
        name: 'evidenceGroupId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the evidence group. Obtain from evidence_group_create.",
        required: true,
        displayOptions: { show: { operation: ['evidence_group_evidence_delete'] } },
      },
      {
        displayName: "Evidence ID",
        name: 'evidenceId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the evidence record. Obtain from evidence_group_evidence_register or generate_evidence.",
        required: true,
        displayOptions: { show: { operation: ['evidence_group_evidence_delete'] } },
      },
      {
        displayName: "Case File ID",
        name: 'caseFileId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the parent case file. Obtain from evidence_case_file_create.",
        required: true,
        displayOptions: { show: { operation: ['evidence_group_evidence_download_url_create'] } },
      },
      {
        displayName: "Evidence Group ID",
        name: 'evidenceGroupId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the evidence group. Obtain from evidence_group_create.",
        required: true,
        displayOptions: { show: { operation: ['evidence_group_evidence_download_url_create'] } },
      },
      {
        displayName: "Evidence ID",
        name: 'evidenceId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the evidence record. Obtain from evidence_group_evidence_register or generate_evidence.",
        required: true,
        displayOptions: { show: { operation: ['evidence_group_evidence_download_url_create'] } },
      },
      {
        displayName: "Case File ID",
        name: 'caseFileId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the parent case file. Obtain from evidence_case_file_create.",
        required: true,
        displayOptions: { show: { operation: ['evidence_group_evidence_upload_url_create'] } },
      },
      {
        displayName: "Evidence Group ID",
        name: 'evidenceGroupId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the evidence group. Obtain from evidence_group_create.",
        required: true,
        displayOptions: { show: { operation: ['evidence_group_evidence_upload_url_create'] } },
      },
      {
        displayName: "Evidence ID",
        name: 'evidenceId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the evidence record. Obtain from evidence_group_evidence_register or generate_evidence.",
        required: true,
        displayOptions: { show: { operation: ['evidence_group_evidence_upload_url_create'] } },
      },
      {
        displayName: "Request Model",
        name: 'requestModel',
        type: 'json',
        default: {},
        displayOptions: { show: { operation: ['evidence_group_evidence_upload_url_create'] } },
      },
      {
        displayName: "Case File ID",
        name: 'caseFileId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the parent case file. Obtain from evidence_case_file_create.",
        required: true,
        displayOptions: { show: { operation: ['evidence_thumbnail_url_get'] } },
      },
      {
        displayName: "Group ID",
        name: 'groupId',
        type: 'string',
        default: "",
        required: true,
        displayOptions: { show: { operation: ['evidence_thumbnail_url_get'] } },
      },
      {
        displayName: "Evidence ID",
        name: 'evidenceId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the evidence record. Obtain from evidence_group_evidence_register or generate_evidence.",
        required: true,
        displayOptions: { show: { operation: ['evidence_thumbnail_url_get'] } },
      },
      {
        displayName: "Thumbnail Size",
        name: 'thumbnailSize',
        type: 'string',
        default: "",
        required: true,
        displayOptions: { show: { operation: ['evidence_thumbnail_url_get'] } },
      },
      {
        displayName: "Filter",
        name: 'filter',
        type: 'json',
        default: {},
        description: "Search filter — flat fields become query parameters. Example for case files: {\"status\":\"OPEN\",\"page\":0,\"size\":20}. Results are returned under \"records\".",
        required: true,
        displayOptions: { show: { operation: ['evidence_search'] } },
      },
      {
        displayName: "Evidence ID",
        name: 'evidenceId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the evidence record. Obtain from evidence_group_evidence_register or generate_evidence.",
        required: true,
        displayOptions: { show: { operation: ['generate_evidence'] } },
      },
      {
        displayName: "Hash",
        name: 'hash',
        type: 'string',
        default: "",
        required: true,
        displayOptions: { show: { operation: ['generate_evidence'] } },
      },
      {
        displayName: "Created By",
        name: 'createdBy',
        type: 'string',
        default: "",
        displayOptions: { show: { operation: ['generate_evidence'] } },
      },
      {
        displayName: "Title",
        name: 'title',
        type: 'string',
        default: "",
        displayOptions: { show: { operation: ['generate_evidence'] } },
      },
      {
        displayName: "Type",
        name: 'type',
        type: 'string',
        default: "",
        displayOptions: { show: { operation: ['generate_evidence'] } },
      },
      {
        displayName: "Captured At",
        name: 'capturedAt',
        type: 'string',
        default: "",
        required: true,
        displayOptions: { show: { operation: ['generate_evidence'] } },
      },
      {
        displayName: "Custody Type",
        name: 'custodyType',
        type: 'options',
        options: [
          { name: "External", value: "EXTERNAL" },
          { name: "Internal", value: "INTERNAL" },
        ],
        default: "INTERNAL",
        description: "Who holds the file. INTERNAL = the platform stores and custodies it. EXTERNAL = it lives outside; only its hash is attested.",
        required: true,
        displayOptions: { show: { operation: ['generate_evidence'] } },
      },
      {
        displayName: "File Name",
        name: 'fileName',
        type: 'string',
        default: "",
        displayOptions: { show: { operation: ['generate_evidence'] } },
      },
      {
        displayName: "Testimony",
        name: 'testimony',
        type: 'json',
        default: {},
        description: "Qualified-timestamp providers, keyed by family (TSP=eIDAS timestamp, DLT=blockchain). Example: {\"TSP\":{\"required\":true,\"providers\":[\"EADTrust\"]}}. Valid providers: EADTrust, EADTrustCompanySeal, Kepler, LACNet.",
        required: true,
        displayOptions: { show: { operation: ['generate_evidence'] } },
      },
      {
        displayName: "Required Testimony Providers",
        name: 'requiredTestimonyProviders',
        type: 'json',
        default: {},
        description: "Testimony providers required for this evidence (overrides tenant config). Example: [\"EADTrust\"], or [] for none.",
        required: true,
        displayOptions: { show: { operation: ['generate_evidence'] } },
      },
      {
        displayName: "IDs",
        name: 'ids',
        type: 'json',
        default: {},
        required: true,
        displayOptions: { show: { operation: ['evidence_update_bulk'] } },
      },
      {
        displayName: "Patch",
        name: 'patch',
        type: 'json',
        default: {},
        displayOptions: { show: { operation: ['evidence_update_bulk'] } },
      },
      {
        displayName: "Evidence ID",
        name: 'evidenceId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the evidence record. Obtain from evidence_group_evidence_register or generate_evidence.",
        required: true,
        displayOptions: { show: { operation: ['get_evidence'] } },
      },
      {
        displayName: "Evidence ID",
        name: 'evidenceId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the evidence record. Obtain from evidence_group_evidence_register or generate_evidence.",
        required: true,
        displayOptions: { show: { operation: ['evidence_delete'] } },
      },
      {
        displayName: "Evidence ID",
        name: 'evidenceId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the evidence record. Obtain from evidence_group_evidence_register or generate_evidence.",
        required: true,
        displayOptions: { show: { operation: ['evidence_update'] } },
      },
      {
        displayName: "Title",
        name: 'title',
        type: 'string',
        default: "",
        displayOptions: { show: { operation: ['evidence_update'] } },
      },
      {
        displayName: "Created By",
        name: 'createdBy',
        type: 'string',
        default: "",
        displayOptions: { show: { operation: ['evidence_update'] } },
      },
      {
        displayName: "Custody",
        name: 'custody',
        type: 'options',
        options: [
          { name: "External", value: "EXTERNAL" },
          { name: "Internal", value: "INTERNAL" },
        ],
        default: "INTERNAL",
        displayOptions: { show: { operation: ['evidence_update'] } },
      },
      {
        displayName: "Evidence ID",
        name: 'evidenceId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the evidence record. Obtain from evidence_group_evidence_register or generate_evidence.",
        required: true,
        displayOptions: { show: { operation: ['evidence_download_url_create'] } },
      },
      {
        displayName: "Evidence ID",
        name: 'evidenceId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the evidence record. Obtain from evidence_group_evidence_register or generate_evidence.",
        required: true,
        displayOptions: { show: { operation: ['evidence_upload_url_create'] } },
      },
      {
        displayName: "File Name",
        name: 'fileName',
        type: 'string',
        default: "",
        required: true,
        displayOptions: { show: { operation: ['evidence_upload_url_create'] } },
      },
      {
        displayName: "Case File ID",
        name: 'caseFileId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the parent case file. Obtain from evidence_case_file_create.",
        displayOptions: { show: { operation: ['evidence_temp_file_upload_url_create'] } },
      },
      {
        displayName: "Evidence Group ID",
        name: 'evidenceGroupId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the evidence group. Obtain from evidence_group_create.",
        displayOptions: { show: { operation: ['evidence_temp_file_upload_url_create'] } },
      },
      {
        displayName: "Evidence ID",
        name: 'evidenceId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the evidence record. Obtain from evidence_group_evidence_register or generate_evidence.",
        required: true,
        displayOptions: { show: { operation: ['evidence_temp_file_upload_url_create'] } },
      },
      {
        displayName: "Created By",
        name: 'createdBy',
        type: 'string',
        default: "",
        required: true,
        displayOptions: { show: { operation: ['evidence_temp_file_upload_url_create'] } },
      },
      {
        displayName: "Title",
        name: 'title',
        type: 'string',
        default: "",
        required: true,
        displayOptions: { show: { operation: ['evidence_temp_file_upload_url_create'] } },
      },
      {
        displayName: "Captured At",
        name: 'capturedAt',
        type: 'string',
        default: "",
        required: true,
        displayOptions: { show: { operation: ['evidence_temp_file_upload_url_create'] } },
      },
      {
        displayName: "File Name",
        name: 'fileName',
        type: 'string',
        default: "",
        required: true,
        displayOptions: { show: { operation: ['evidence_temp_file_upload_url_create'] } },
      },
      {
        displayName: "Testimony",
        name: 'testimony',
        type: 'json',
        default: {},
        description: "Qualified-timestamp providers, keyed by family (TSP=eIDAS timestamp, DLT=blockchain). Example: {\"TSP\":{\"required\":true,\"providers\":[\"EADTrust\"]}}. Valid providers: EADTrust, EADTrustCompanySeal, Kepler, LACNet.",
        required: true,
        displayOptions: { show: { operation: ['evidence_temp_file_upload_url_create'] } },
      },
      {
        displayName: "Required Testimony Providers",
        name: 'requiredTestimonyProviders',
        type: 'json',
        default: {},
        description: "Testimony providers required for this evidence (overrides tenant config). Example: [\"EADTrust\"], or [] for none.",
        displayOptions: { show: { operation: ['evidence_temp_file_upload_url_create'] } },
      },
      {
        displayName: "Evidence ID",
        name: 'evidenceId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the evidence record. Obtain from evidence_group_evidence_register or generate_evidence.",
        required: true,
        displayOptions: { show: { operation: ['evidence_multipart_upload_start'] } },
      },
      {
        displayName: "File Name",
        name: 'fileName',
        type: 'string',
        default: "",
        required: true,
        displayOptions: { show: { operation: ['evidence_multipart_upload_start'] } },
      },
      {
        displayName: "Case File ID",
        name: 'caseFileId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the parent case file. Obtain from evidence_case_file_create.",
        displayOptions: { show: { operation: ['evidence_multipart_upload_start'] } },
      },
      {
        displayName: "Evidence Group ID",
        name: 'evidenceGroupId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the evidence group. Obtain from evidence_group_create.",
        displayOptions: { show: { operation: ['evidence_multipart_upload_start'] } },
      },
      {
        displayName: "Created By",
        name: 'createdBy',
        type: 'string',
        default: "",
        required: true,
        displayOptions: { show: { operation: ['evidence_multipart_upload_start'] } },
      },
      {
        displayName: "Title",
        name: 'title',
        type: 'string',
        default: "",
        required: true,
        displayOptions: { show: { operation: ['evidence_multipart_upload_start'] } },
      },
      {
        displayName: "Captured At",
        name: 'capturedAt',
        type: 'string',
        default: "",
        required: true,
        displayOptions: { show: { operation: ['evidence_multipart_upload_start'] } },
      },
      {
        displayName: "Testimony",
        name: 'testimony',
        type: 'json',
        default: {},
        description: "Qualified-timestamp providers, keyed by family (TSP=eIDAS timestamp, DLT=blockchain). Example: {\"TSP\":{\"required\":true,\"providers\":[\"EADTrust\"]}}. Valid providers: EADTrust, EADTrustCompanySeal, Kepler, LACNet.",
        required: true,
        displayOptions: { show: { operation: ['evidence_multipart_upload_start'] } },
      },
      {
        displayName: "Required Testimony Providers",
        name: 'requiredTestimonyProviders',
        type: 'json',
        default: {},
        description: "Testimony providers required for this evidence (overrides tenant config). Example: [\"EADTrust\"], or [] for none.",
        displayOptions: { show: { operation: ['evidence_multipart_upload_start'] } },
      },
      {
        displayName: "Case File ID",
        name: 'caseFileId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the parent case file. Obtain from evidence_case_file_create.",
        required: true,
        displayOptions: { show: { operation: ['evidence_group_delete_bulk'] } },
      },
      {
        displayName: "Request ID",
        name: 'requestId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID you generate yourself to identify THIS bulk request — it is not obtained from any other tool, and it is NOT a notification request ID. The upstream API does not document what it does with the value; send a fresh UUID per batch.",
        required: true,
        displayOptions: { show: { operation: ['evidence_group_delete_bulk'] } },
      },
      {
        displayName: "IDs",
        name: 'ids',
        type: 'json',
        default: {},
        required: true,
        displayOptions: { show: { operation: ['evidence_group_delete_bulk'] } },
      },
      {
        displayName: "Case File ID",
        name: 'caseFileId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the parent case file. Obtain from evidence_case_file_create.",
        required: true,
        displayOptions: { show: { operation: ['evidence_group_create'] } },
      },
      {
        displayName: "ID",
        name: 'id',
        type: 'string',
        default: "",
        description: "UUID v4 identifier. Leave empty — the node generates it automatically.",
        displayOptions: { show: { operation: ['evidence_group_create'] } },
      },
      {
        displayName: "Code",
        name: 'code',
        type: 'string',
        default: "",
        displayOptions: { show: { operation: ['evidence_group_create'] } },
      },
      {
        displayName: "Type",
        name: 'type',
        type: 'options',
        options: [
          { name: "File", value: "FILE" },
          { name: "Photo", value: "PHOTO" },
          { name: "Video", value: "VIDEO" },
          { name: "Web Plugin", value: "WEB_PLUGIN" },
        ],
        default: "FILE",
        required: true,
        displayOptions: { show: { operation: ['evidence_group_create'] } },
      },
      {
        displayName: "Name",
        name: 'name',
        type: 'string',
        default: "",
        displayOptions: { show: { operation: ['evidence_group_create'] } },
      },
      {
        displayName: "Item Description",
        name: 'description',
        type: 'string',
        default: "",
        description: "Short plain-text description (e.g. \"My case file\"). Required by the API.",
        required: true,
        displayOptions: { show: { operation: ['evidence_group_create'] } },
      },
      {
        displayName: "Created By",
        name: 'createdBy',
        type: 'string',
        default: "",
        displayOptions: { show: { operation: ['evidence_group_create'] } },
      },
      {
        displayName: "Case File ID",
        name: 'caseFileId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the parent case file. Obtain from evidence_case_file_create.",
        required: true,
        displayOptions: { show: { operation: ['evidence_group_get'] } },
      },
      {
        displayName: "Evidence Group ID",
        name: 'evidenceGroupId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the evidence group. Obtain from evidence_group_create.",
        required: true,
        displayOptions: { show: { operation: ['evidence_group_get'] } },
      },
      {
        displayName: "Case File ID",
        name: 'caseFileId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the parent case file. Obtain from evidence_case_file_create.",
        required: true,
        displayOptions: { show: { operation: ['evidence_group_discard'] } },
      },
      {
        displayName: "Evidence Group ID",
        name: 'evidenceGroupId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the evidence group. Obtain from evidence_group_create.",
        required: true,
        displayOptions: { show: { operation: ['evidence_group_discard'] } },
      },
      {
        displayName: "Case File ID",
        name: 'caseFileId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the parent case file. Obtain from evidence_case_file_create.",
        required: true,
        displayOptions: { show: { operation: ['evidence_group_update'] } },
      },
      {
        displayName: "Evidence Group ID",
        name: 'evidenceGroupId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the evidence group. Obtain from evidence_group_create.",
        required: true,
        displayOptions: { show: { operation: ['evidence_group_update'] } },
      },
      {
        displayName: "Name",
        name: 'name',
        type: 'string',
        default: "",
        displayOptions: { show: { operation: ['evidence_group_update'] } },
      },
      {
        displayName: "Item Description",
        name: 'description',
        type: 'string',
        default: "",
        description: "Short plain-text description (e.g. \"My case file\"). Required by the API.",
        required: true,
        displayOptions: { show: { operation: ['evidence_group_update'] } },
      },
      {
        displayName: "Code",
        name: 'code',
        type: 'string',
        default: "",
        displayOptions: { show: { operation: ['evidence_group_update'] } },
      },
      {
        displayName: "Created By",
        name: 'createdBy',
        type: 'string',
        default: "",
        displayOptions: { show: { operation: ['evidence_group_update'] } },
      },
      {
        displayName: "Case File ID",
        name: 'caseFileId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the parent case file. Obtain from evidence_case_file_create.",
        required: true,
        displayOptions: { show: { operation: ['evidence_group_close'] } },
      },
      {
        displayName: "Evidence Group ID",
        name: 'evidenceGroupId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the evidence group. Obtain from evidence_group_create.",
        required: true,
        displayOptions: { show: { operation: ['evidence_group_close'] } },
      },
      {
        displayName: "Evidences Count",
        name: 'evidencesCount',
        type: 'number',
        default: 0,
        required: true,
        typeOptions: {"minValue":-2147483648,"maxValue":2147483647,"numberPrecision":0},
        displayOptions: { show: { operation: ['evidence_group_close'] } },
      },
      {
        displayName: "Filter",
        name: 'filter',
        type: 'json',
        default: {},
        description: "Search filter — flat fields become query parameters. Example for case files: {\"status\":\"OPEN\",\"page\":0,\"size\":20}. Results are returned under \"records\".",
        required: true,
        displayOptions: { show: { operation: ['evidence_group_search'] } },
      },
      {
        displayName: "IDs",
        name: 'ids',
        type: 'json',
        default: {},
        required: true,
        displayOptions: { show: { operation: ['evidence_group_update_bulk'] } },
      },
      {
        displayName: "Patch",
        name: 'patch',
        type: 'json',
        default: {},
        displayOptions: { show: { operation: ['evidence_group_update_bulk'] } },
      },
      {
        displayName: "Report ID",
        name: 'reportId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the report.",
        required: true,
        displayOptions: { show: { operation: ['evidence_report_pdf_url_get'] } },
      },
      {
        displayName: "Report ID",
        name: 'reportId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the report.",
        required: true,
        displayOptions: { show: { operation: ['evidence_report_zip_url_get'] } },
      },
      {
        displayName: "Name",
        name: 'name',
        type: 'string',
        default: "",
        required: true,
        displayOptions: { show: { operation: ['create_signature_request'] } },
      },
      {
        displayName: "Item Description",
        name: 'description',
        type: 'string',
        default: "",
        description: "Short plain-text description (e.g. \"My case file\"). Required by the API.",
        required: true,
        displayOptions: { show: { operation: ['create_signature_request'] } },
      },
      {
        displayName: "Created By",
        name: 'createdBy',
        type: 'string',
        default: "",
        required: true,
        displayOptions: { show: { operation: ['create_signature_request'] } },
      },
      {
        displayName: "Signature Request Body",
        name: 'signatureRequestBody',
        type: 'json',
        default: {},
        displayOptions: { show: { operation: ['create_signature_request'] } },
      },
      {
        displayName: "Notifications",
        name: 'notifications',
        type: 'boolean',
        default: false,
        description: "Whether to enable this option",
        displayOptions: { show: { operation: ['create_signature_request'] } },
      },
      {
        displayName: "Language",
        name: 'language',
        type: 'string',
        default: "es",
        description: "Language for the notice/signature emails. Two-letter code only — \"es\" or \"en\". NOT a locale: \"es_ES\" is rejected with \"Invalid language code\". (Report and certificate operations use a separate Language Code field, which does take \"es_ES\".)",
        required: true,
        displayOptions: { show: { operation: ['create_signature_request'] } },
      },
      {
        displayName: "Unique Validator",
        name: 'uniqueValidator',
        type: 'boolean',
        default: false,
        description: "Whether to enable this option",
        displayOptions: { show: { operation: ['create_signature_request'] } },
      },
      {
        displayName: "Provider",
        name: 'provider',
        type: 'options',
        options: [
          { name: "Noticeman", value: "NOTICEMAN" },
          { name: "Noticeman And Rcs", value: "NOTICEMAN_AND_RCS" },
          { name: "Noticeman And Whatsapp", value: "NOTICEMAN_AND_WHATSAPP" },
          { name: "Noticeman And Whatsapp And Rcs", value: "NOTICEMAN_AND_WHATSAPP_AND_RCS" },
        ],
        default: "NOTICEMAN",
        displayOptions: { show: { operation: ['create_signature_request'] } },
      },
      {
        displayName: "Notification Provider",
        name: 'notificationProvider',
        type: 'json',
        default: {},
        displayOptions: { show: { operation: ['create_signature_request'] } },
      },
      {
        displayName: "Close Config",
        name: 'closeConfig',
        type: 'json',
        default: {},
        displayOptions: { show: { operation: ['create_signature_request'] } },
      },
      {
        displayName: "Signature Request ID",
        name: 'signatureRequestId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the signature request. Obtain from create_signature_request.",
        required: true,
        displayOptions: { show: { operation: ['add_document_to_signature_request'] } },
      },
      {
        displayName: "Filename",
        name: 'filename',
        type: 'string',
        default: "",
        required: true,
        displayOptions: { show: { operation: ['add_document_to_signature_request'] } },
      },
      {
        displayName: "Title",
        name: 'title',
        type: 'string',
        default: "",
        required: true,
        displayOptions: { show: { operation: ['add_document_to_signature_request'] } },
      },
      {
        displayName: "Item Description",
        name: 'description',
        type: 'string',
        default: "",
        description: "Short plain-text description (e.g. \"My case file\"). Required by the API.",
        required: true,
        displayOptions: { show: { operation: ['add_document_to_signature_request'] } },
      },
      {
        displayName: "Hash",
        name: 'hash',
        type: 'string',
        default: "",
        required: true,
        displayOptions: { show: { operation: ['add_document_to_signature_request'] } },
      },
      {
        displayName: "Signature Deadline",
        name: 'signatureDeadline',
        type: 'string',
        default: "",
        displayOptions: { show: { operation: ['add_document_to_signature_request'] } },
      },
      {
        displayName: "Provider",
        name: 'provider',
        type: 'options',
        options: [
          { name: "Eadtrust", value: "EADTRUST" },
        ],
        default: "EADTRUST",
        displayOptions: { show: { operation: ['add_document_to_signature_request'] } },
      },
      {
        displayName: "Signature Type",
        name: 'signatureType',
        type: 'options',
        options: [
          { name: "Advanced", value: "ADVANCED" },
          { name: "Interposition", value: "INTERPOSITION" },
          { name: "Other", value: "OTHER" },
        ],
        default: "INTERPOSITION",
        description: "How the document is signed. INTERPOSITION = the platform mediates (e.g. OTP). ADVANCED = advanced electronic signature (requires the signatory phone).",
        required: true,
        displayOptions: { show: { operation: ['add_document_to_signature_request'] } },
      },
      {
        displayName: "Evidence ID",
        name: 'evidenceId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the evidence record. Obtain from evidence_group_evidence_register or generate_evidence.",
        displayOptions: { show: { operation: ['add_document_to_signature_request'] } },
      },
      {
        displayName: "Certificate Files",
        name: 'certificateFiles',
        type: 'json',
        default: {},
        displayOptions: { show: { operation: ['add_document_to_signature_request'] } },
      },
      {
        displayName: "Sequence",
        name: 'sequence',
        type: 'number',
        default: 0,
        description: "Signing order. Leave at 0 for PARALLEL signing (all signatories sign at once — the API default). Set 1, 2, 3… only to require a sequential order.",
        typeOptions: {"minValue":-9007199254740991,"maxValue":9007199254740991,"numberPrecision":0},
        displayOptions: { show: { operation: ['add_document_to_signature_request'] } },
      },
      {
        displayName: "Detached",
        name: 'detached',
        type: 'boolean',
        default: false,
        description: "Whether to enable this option",
        displayOptions: { show: { operation: ['add_document_to_signature_request'] } },
      },
      {
        displayName: "Convert To PDF",
        name: 'convertToPdf',
        type: 'boolean',
        default: false,
        description: "Whether to enable this option",
        displayOptions: { show: { operation: ['add_document_to_signature_request'] } },
      },
      {
        displayName: "Signature Request ID",
        name: 'signatureRequestId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the signature request. Obtain from create_signature_request.",
        required: true,
        displayOptions: { show: { operation: ['add_signatory_to_document'] } },
      },
      {
        displayName: "Document ID",
        name: 'documentId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the document within the signature request. Obtain from add_document_to_signature_request.",
        required: true,
        displayOptions: { show: { operation: ['add_signatory_to_document'] } },
      },
      {
        displayName: "Name",
        name: 'name',
        type: 'string',
        default: "",
        required: true,
        displayOptions: { show: { operation: ['add_signatory_to_document'] } },
      },
      {
        displayName: "Surnames",
        name: 'surnames',
        type: 'string',
        default: "",
        displayOptions: { show: { operation: ['add_signatory_to_document'] } },
      },
      {
        displayName: "Email",
        name: 'email',
        type: 'string',
								placeholder: 'name@email.com',
        default: "",
        required: true,
        displayOptions: { show: { operation: ['add_signatory_to_document'] } },
      },
      {
        displayName: "Phone",
        name: 'phone',
        type: 'string',
        default: "",
        description: "Signatory phone (e.g. +34600000000). REQUIRED when the document is signed with signatureType ADVANCED (set in the Add Document step); optional otherwise.",
        displayOptions: { show: { operation: ['add_signatory_to_document'] } },
      },
      {
        displayName: "Coordinates",
        name: 'coordinates',
        type: 'json',
        default: {},
        description: "On-page signature placement(s), in points from the bottom-left. Example: [{\"x\":100,\"y\":100,\"page\":1}]. REQUIRED when the document to sign is a PDF (or a Word converted with Convert To Pdf) — activation fails without it.",
        displayOptions: { show: { operation: ['add_signatory_to_document'] } },
      },
      {
        displayName: "Sequence",
        name: 'sequence',
        type: 'number',
        default: 0,
        description: "Signing order. Leave at 0 for PARALLEL signing (all signatories sign at once — the API default). Set 1, 2, 3… only to require a sequential order.",
        typeOptions: {"minValue":-9007199254740991,"maxValue":9007199254740991,"numberPrecision":0},
        displayOptions: { show: { operation: ['add_signatory_to_document'] } },
      },
      {
        displayName: "Unique Validator",
        name: 'uniqueValidator',
        type: 'boolean',
        default: false,
        description: "Whether to enable this option",
        displayOptions: { show: { operation: ['add_signatory_to_document'] } },
      },
      {
        displayName: "Provider",
        name: 'provider',
        type: 'options',
        options: [
          { name: "Noticeman", value: "NOTICEMAN" },
          { name: "Noticeman And Rcs", value: "NOTICEMAN_AND_RCS" },
          { name: "Noticeman And Whatsapp", value: "NOTICEMAN_AND_WHATSAPP" },
          { name: "Noticeman And Whatsapp And Rcs", value: "NOTICEMAN_AND_WHATSAPP_AND_RCS" },
        ],
        default: "NOTICEMAN",
        displayOptions: { show: { operation: ['add_signatory_to_document'] } },
      },
      {
        displayName: "Document ID",
        name: 'documentId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the document within the signature request. Obtain from add_document_to_signature_request.",
        required: true,
        displayOptions: { show: { operation: ['add_validator_to_signatory'] } },
      },
      {
        displayName: "Signatory ID",
        name: 'signatoryId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the signatory. Obtain from add_signatory_to_document.",
        required: true,
        displayOptions: { show: { operation: ['add_validator_to_signatory'] } },
      },
      {
        displayName: "Name",
        name: 'name',
        type: 'string',
        default: "",
        required: true,
        displayOptions: { show: { operation: ['add_validator_to_signatory'] } },
      },
      {
        displayName: "Surnames",
        name: 'surnames',
        type: 'string',
        default: "",
        displayOptions: { show: { operation: ['add_validator_to_signatory'] } },
      },
      {
        displayName: "Phone",
        name: 'phone',
        type: 'string',
        default: "",
        description: "Signatory phone (e.g. +34600000000). REQUIRED when the document is signed with signatureType ADVANCED (set in the Add Document step); optional otherwise.",
        displayOptions: { show: { operation: ['add_validator_to_signatory'] } },
      },
      {
        displayName: "Email",
        name: 'email',
        type: 'string',
								placeholder: 'name@email.com',
        default: "",
        required: true,
        displayOptions: { show: { operation: ['add_validator_to_signatory'] } },
      },
      {
        displayName: "Provider",
        name: 'provider',
        type: 'options',
        options: [
          { name: "Noticeman", value: "NOTICEMAN" },
          { name: "Noticeman And Rcs", value: "NOTICEMAN_AND_RCS" },
          { name: "Noticeman And Whatsapp", value: "NOTICEMAN_AND_WHATSAPP" },
          { name: "Noticeman And Whatsapp And Rcs", value: "NOTICEMAN_AND_WHATSAPP_AND_RCS" },
        ],
        default: "NOTICEMAN",
        displayOptions: { show: { operation: ['add_validator_to_signatory'] } },
      },
      {
        displayName: "Signature Request ID",
        name: 'signatureRequestId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the signature request. Obtain from create_signature_request.",
        required: true,
        displayOptions: { show: { operation: ['add_observer_to_document'] } },
      },
      {
        displayName: "Document ID",
        name: 'documentId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the document within the signature request. Obtain from add_document_to_signature_request.",
        required: true,
        displayOptions: { show: { operation: ['add_observer_to_document'] } },
      },
      {
        displayName: "Name",
        name: 'name',
        type: 'string',
        default: "",
        required: true,
        displayOptions: { show: { operation: ['add_observer_to_document'] } },
      },
      {
        displayName: "Surnames",
        name: 'surnames',
        type: 'string',
        default: "",
        displayOptions: { show: { operation: ['add_observer_to_document'] } },
      },
      {
        displayName: "Email",
        name: 'email',
        type: 'string',
								placeholder: 'name@email.com',
        default: "",
        required: true,
        displayOptions: { show: { operation: ['add_observer_to_document'] } },
      },
      {
        displayName: "Provider",
        name: 'provider',
        type: 'options',
        options: [
          { name: "Noticeman", value: "NOTICEMAN" },
          { name: "Noticeman And Rcs", value: "NOTICEMAN_AND_RCS" },
          { name: "Noticeman And Whatsapp", value: "NOTICEMAN_AND_WHATSAPP" },
          { name: "Noticeman And Whatsapp And Rcs", value: "NOTICEMAN_AND_WHATSAPP_AND_RCS" },
        ],
        default: "NOTICEMAN",
        displayOptions: { show: { operation: ['add_observer_to_document'] } },
      },
      {
        displayName: "Signature Request ID",
        name: 'signatureRequestId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the signature request. Obtain from create_signature_request.",
        required: true,
        displayOptions: { show: { operation: ['activate_signature_request'] } },
      },
      {
        displayName: "Signature Request ID",
        name: 'signatureRequestId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the signature request. Obtain from create_signature_request.",
        required: true,
        displayOptions: { show: { operation: ['get_signature_request'] } },
      },
      {
        displayName: "IDs",
        name: 'ids',
        type: 'json',
        default: {},
        displayOptions: { show: { operation: ['signature_request_list'] } },
      },
      {
        displayName: "Names",
        name: 'names',
        type: 'json',
        default: {},
        displayOptions: { show: { operation: ['signature_request_list'] } },
      },
      {
        displayName: "Creators",
        name: 'creators',
        type: 'json',
        default: {},
        displayOptions: { show: { operation: ['signature_request_list'] } },
      },
      {
        displayName: "Statuses",
        name: 'statuses',
        type: 'json',
        default: {},
        displayOptions: { show: { operation: ['signature_request_list'] } },
      },
      {
        displayName: "Cancellation Reasons",
        name: 'cancellationReasons',
        type: 'json',
        default: {},
        displayOptions: { show: { operation: ['signature_request_list'] } },
      },
      {
        displayName: "Date From",
        name: 'dateFrom',
        type: 'json',
        default: {},
        displayOptions: { show: { operation: ['signature_request_list'] } },
      },
      {
        displayName: "Date To",
        name: 'dateTo',
        type: 'json',
        default: {},
        displayOptions: { show: { operation: ['signature_request_list'] } },
      },
      {
        displayName: "Signature Types",
        name: 'signatureTypes',
        type: 'json',
        default: {},
        displayOptions: { show: { operation: ['signature_request_list'] } },
      },
      {
        displayName: "Providers",
        name: 'providers',
        type: 'json',
        default: {},
        displayOptions: { show: { operation: ['signature_request_list'] } },
      },
      {
        displayName: "Email Signatories",
        name: 'emailSignatories',
        type: 'json',
        default: {},
        displayOptions: { show: { operation: ['signature_request_list'] } },
      },
      {
        displayName: "Email Observers",
        name: 'emailObservers',
        type: 'json',
        default: {},
        displayOptions: { show: { operation: ['signature_request_list'] } },
      },
      {
        displayName: "Hashes",
        name: 'hashes',
        type: 'json',
        default: {},
        displayOptions: { show: { operation: ['signature_request_list'] } },
      },
      {
        displayName: "Close Condition",
        name: 'closeCondition',
        type: 'json',
        default: {},
        displayOptions: { show: { operation: ['signature_request_list'] } },
      },
      {
        displayName: "Close At From",
        name: 'closeAtFrom',
        type: 'json',
        default: {},
        displayOptions: { show: { operation: ['signature_request_list'] } },
      },
      {
        displayName: "Close At To",
        name: 'closeAtTo',
        type: 'json',
        default: {},
        displayOptions: { show: { operation: ['signature_request_list'] } },
      },
      {
        displayName: "Page",
        name: 'page',
        type: 'json',
        default: {},
        description: 'Zero-based page number for paginated results (e.g. 0 for the first page)',
        displayOptions: { show: { operation: ['signature_request_list'] } },
      },
      {
        displayName: "Size",
        name: 'size',
        type: 'json',
        default: {},
        description: 'Page size — how many records to return (e.g. 20)',
        displayOptions: { show: { operation: ['signature_request_list'] } },
      },
      {
        displayName: "Sort",
        name: 'sort',
        type: 'json',
        default: {},
        description: 'Field to sort by (see the operation description for the accepted fields)',
        displayOptions: { show: { operation: ['signature_request_list'] } },
      },
      {
        displayName: "Signature Request ID",
        name: 'signatureRequestId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the signature request. Obtain from create_signature_request.",
        required: true,
        displayOptions: { show: { operation: ['signature_request_cancel'] } },
      },
      {
        displayName: "Signature Request ID",
        name: 'signatureRequestId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the signature request. Obtain from create_signature_request.",
        required: true,
        displayOptions: { show: { operation: ['signature_certificate_generate'] } },
      },
      {
        displayName: "Signature Request ID",
        name: 'signatureRequestId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the signature request. Obtain from create_signature_request.",
        required: true,
        displayOptions: { show: { operation: ['signature_coordinate_set'] } },
      },
      {
        displayName: "Document ID",
        name: 'documentId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the document within the signature request. Obtain from add_document_to_signature_request.",
        required: true,
        displayOptions: { show: { operation: ['signature_coordinate_set'] } },
      },
      {
        displayName: "Signatory ID",
        name: 'signatoryId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the signatory. Obtain from add_signatory_to_document.",
        required: true,
        displayOptions: { show: { operation: ['signature_coordinate_set'] } },
      },
      {
        displayName: "Coordinates",
        name: 'coordinates',
        type: 'json',
        default: {},
        description: "On-page signature placement(s), in points from the bottom-left. Example: [{\"x\":100,\"y\":100,\"page\":1}]. REQUIRED when the document to sign is a PDF (or a Word converted with Convert To Pdf) — activation fails without it.",
        displayOptions: { show: { operation: ['signature_coordinate_set'] } },
      },
      {
        displayName: "Signature Request ID",
        name: 'signatureRequestId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the signature request. Obtain from create_signature_request.",
        required: true,
        displayOptions: { show: { operation: ['signature_document_download_url_get'] } },
      },
      {
        displayName: "Document ID",
        name: 'documentId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the document within the signature request. Obtain from add_document_to_signature_request.",
        required: true,
        displayOptions: { show: { operation: ['signature_document_download_url_get'] } },
      },
      {
        displayName: "Request ID",
        name: 'requestId',
        type: 'string',
        default: "",
        description: "OPTIONAL. Supply a UUID here only if you want to choose the new request's ID yourself; omit it and the API assigns one. Either way this call RETURNS the requestId that every other Notification tool then requires — do not try to obtain it beforehand.",
        displayOptions: { show: { operation: ['notification_request_create'] } },
      },
      {
        displayName: "Content (HTML)",
        name: 'content',
        type: 'string',
        default: "",
        description: "Must be valid HTML. Supported tags only: <p>, <strong>, <em>, <ul><li>, <ol><li>. No other tags or CSS. Example: <p>Your document is <strong>ready</strong> for review.</p>",
        required: true,
        displayOptions: { show: { operation: ['notification_request_create'] } },
      },
      {
        displayName: "Language",
        name: 'language',
        type: 'string',
        default: "es",
        description: "Language for the notice/signature emails. Two-letter code only — \"es\" or \"en\". NOT a locale: \"es_ES\" is rejected with \"Invalid language code\". (Report and certificate operations use a separate Language Code field, which does take \"es_ES\".)",
        required: true,
        displayOptions: { show: { operation: ['notification_request_create'] } },
      },
      {
        displayName: "Data",
        name: 'data',
        type: 'json',
        default: {},
        description: 'Report data — the evidence groups (and their evidences) to include. Example: {"groups":[{"ID":"&lt;uuid&gt;","code":"GRP-1","name":"Group 1","type":"FILE","capturedFrom":"2026-01-01T00:00:00Z","capturedUntil":"2026-01-01T00:00:00Z","evidences":[{"ID":"&lt;uuid&gt;","title":"Evidence 1"}]}]}.',
        displayOptions: { show: { operation: ['notification_request_create'] } },
      },
      {
        displayName: "Request ID",
        name: 'requestId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the notification request. Obtain from notification_request_create.",
        required: true,
        displayOptions: { show: { operation: ['notification_request_send'] } },
      },
      {
        displayName: "IDs",
        name: 'ids',
        type: 'json',
        default: {},
        displayOptions: { show: { operation: ['notification_request_status'] } },
      },
      {
        displayName: "Request ID",
        name: 'requestId',
        type: 'json',
        default: {},
        description: "UUID of the notification request. Obtain from notification_request_create.",
        displayOptions: { show: { operation: ['notification_request_status'] } },
      },
      {
        displayName: "States",
        name: 'states',
        type: 'json',
        default: {},
        displayOptions: { show: { operation: ['notification_request_status'] } },
      },
      {
        displayName: "Filters",
        name: 'filters',
        type: 'json',
        default: {},
        displayOptions: { show: { operation: ['notification_request_status'] } },
      },
      {
        displayName: "Page",
        name: 'page',
        type: 'json',
        default: {},
        description: 'Zero-based page number for paginated results (e.g. 0 for the first page)',
        displayOptions: { show: { operation: ['notification_request_status'] } },
      },
      {
        displayName: "Size",
        name: 'size',
        type: 'json',
        default: {},
        description: 'Page size — how many records to return (e.g. 20)',
        displayOptions: { show: { operation: ['notification_request_status'] } },
      },
      {
        displayName: "Sort",
        name: 'sort',
        type: 'json',
        default: {},
        description: 'Field to sort by (see the operation description for the accepted fields)',
        displayOptions: { show: { operation: ['notification_request_status'] } },
      },
      {
        displayName: "Request ID",
        name: 'requestId',
        type: 'string',
        default: "",
        description: "UUID of the notification request. Obtain from notification_request_create.",
        required: true,
        displayOptions: { show: { operation: ['notification_receiver_add'] } },
      },
      {
        displayName: "Receivers",
        name: 'receivers',
        type: 'json',
        default: {},
        required: true,
        displayOptions: { show: { operation: ['notification_receiver_add'] } },
      },
      {
        displayName: "Request ID",
        name: 'requestId',
        type: 'string',
        default: "",
        description: "UUID of the notification request. Obtain from notification_request_create.",
        required: true,
        displayOptions: { show: { operation: ['notification_document_add'] } },
      },
      {
        displayName: "Attachments",
        name: 'attachments',
        type: 'json',
        default: {},
        required: true,
        displayOptions: { show: { operation: ['notification_document_add'] } },
      },
      {
        displayName: "Request ID",
        name: 'requestId',
        type: 'string',
        default: "",
        description: "UUID of the notification request. Obtain from notification_request_create.",
        required: true,
        displayOptions: { show: { operation: ['notification_document_upload_url_create'] } },
      },
      {
        displayName: "Attachment ID",
        name: 'attachmentId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the attachment. Obtain from notification_document_add.",
        required: true,
        displayOptions: { show: { operation: ['notification_document_upload_url_create'] } },
      },
      {
        displayName: "Report ID",
        name: 'reportId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the report.",
        displayOptions: { show: { operation: ['notification_certificate_generate'] } },
      },
      {
        displayName: "Request ID",
        name: 'requestId',
        type: 'string',
        default: "",
        description: "UUID of the notification request. Obtain from notification_request_create.",
        required: true,
        displayOptions: { show: { operation: ['notification_certificate_generate'] } },
      },
      {
        displayName: "Template",
        name: 'template',
        type: 'string',
        default: "",
        required: true,
        displayOptions: { show: { operation: ['notification_certificate_generate'] } },
      },
      {
        displayName: "Language Code",
        name: 'languageCode',
        type: 'string',
        default: "es_ES",
        description: "Language of the generated report/certificate. Locale form — e.g. \"es_ES\", \"en_GB\". (Distinct from the Language field on notice/signature operations, which takes a bare \"es\"/\"en\".)",
        required: true,
        displayOptions: { show: { operation: ['notification_certificate_generate'] } },
      },
      {
        displayName: "Notification IDs",
        name: 'notificationIds',
        type: 'json',
        default: {},
        required: true,
        displayOptions: { show: { operation: ['notification_certificate_generate'] } },
      },
      {
        displayName: "Report ID",
        name: 'reportId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the report.",
        required: true,
        displayOptions: { show: { operation: ['notification_certificate_pdf_url_get'] } },
      },
      {
        displayName: "Request ID",
        name: 'requestId',
        type: 'string',
        default: "",
        description: "UUID of the notification request. Obtain from notification_request_create.",
        required: true,
        displayOptions: { show: { '@version': [1], operation: ['notification_document_download_url_create'] } },
      },
      {
        displayName: "Attachment ID",
        name: 'attachmentId',
        type: 'string',
        default: "",
        description: "MANDATORY. UUID of the attachment. Obtain from notification_document_add.",
        required: true,
        displayOptions: { show: { '@version': [1], operation: ['notification_document_download_url_create'] } },
      },
      {
        displayName: 'Additional Fields',
        name: 'additionalFields',
        type: 'collection',
        placeholder: 'Add Field',
        default: {},
        displayOptions: { show: { operation: ['evidence_case_file_create'] } },
        options: [
          {
            displayName: "Metadata",
            name: 'metadata',
            type: 'json',
            description: "Free key:value string map for extra attributes. Example: {\"cliente\":\"ACME\",\"expediente\":\"EXP-2026-001\"}.",
            default: {},
          },
        ],
      },
      {
        displayName: 'Additional Fields',
        name: 'additionalFields',
        type: 'collection',
        placeholder: 'Add Field',
        default: {},
        displayOptions: { show: { operation: ['evidence_case_file_update'] } },
        options: [
          {
            displayName: "Metadata",
            name: 'metadata',
            type: 'json',
            description: "Free key:value string map for extra attributes. Example: {\"cliente\":\"ACME\",\"expediente\":\"EXP-2026-001\"}.",
            default: {},
          },
        ],
      },
      {
        displayName: 'Additional Fields',
        name: 'additionalFields',
        type: 'collection',
        placeholder: 'Add Field',
        default: {},
        displayOptions: { show: { operation: ['evidence_case_file_report_preview'] } },
        options: [
          {
            displayName: "Additional Data",
            name: 'additionalData',
            type: 'json',
            default: {},
          },
          {
            displayName: "Metadata",
            name: 'metadata',
            type: 'json',
            description: "Free key:value string map for extra attributes. Example: {\"cliente\":\"ACME\",\"expediente\":\"EXP-2026-001\"}.",
            default: {},
          },
        ],
      },
      {
        displayName: 'Additional Fields',
        name: 'additionalFields',
        type: 'collection',
        placeholder: 'Add Field',
        default: {},
        displayOptions: { show: { operation: ['evidence_case_file_report_generate'] } },
        options: [
          {
            displayName: "Additional Data",
            name: 'additionalData',
            type: 'json',
            default: {},
          },
          {
            displayName: "Deletion Date",
            name: 'deletionDate',
            type: 'string',
            default: "",
          },
          {
            displayName: "Metadata",
            name: 'metadata',
            type: 'json',
            description: "Free key:value string map for extra attributes. Example: {\"cliente\":\"ACME\",\"expediente\":\"EXP-2026-001\"}.",
            default: {},
          },
        ],
      },
      {
        displayName: 'Additional Fields',
        name: 'additionalFields',
        type: 'collection',
        placeholder: 'Add Field',
        default: {},
        displayOptions: { show: { operation: ['evidence_case_file_report_update'] } },
        options: [
          {
            displayName: "Deletion Date",
            name: 'deletionDate',
            type: 'json',
            default: {},
          },
        ],
      },
      {
        displayName: 'Additional Fields',
        name: 'additionalFields',
        type: 'collection',
        placeholder: 'Add Field',
        default: {},
        displayOptions: { show: { operation: ['evidence_group_evidence_register'] } },
        options: [
          {
            displayName: "Deletion Date",
            name: 'deletionDate',
            type: 'json',
            default: {},
          },
          {
            displayName: "Deletion Type",
            name: 'deletionType',
            type: 'json',
            default: {},
          },
          {
            displayName: "File Size",
            name: 'fileSize',
            type: 'number',
            typeOptions: {"minValue":-9007199254740991,"maxValue":9007199254740991,"numberPrecision":0},
            default: 0,
          },
          {
            displayName: "Metadata",
            name: 'metadata',
            type: 'json',
            description: "Free key:value string map for extra attributes. Example: {\"cliente\":\"ACME\",\"expediente\":\"EXP-2026-001\"}.",
            default: {},
          },
        ],
      },
      {
        displayName: 'Additional Fields',
        name: 'additionalFields',
        type: 'collection',
        placeholder: 'Add Field',
        default: {},
        displayOptions: { show: { operation: ['generate_evidence'] } },
        options: [
          {
            displayName: "Deletion Date",
            name: 'deletionDate',
            type: 'json',
            default: {},
          },
          {
            displayName: "Deletion Type",
            name: 'deletionType',
            type: 'json',
            default: {},
          },
          {
            displayName: "File Size",
            name: 'fileSize',
            type: 'number',
            typeOptions: {"minValue":-9007199254740991,"maxValue":9007199254740991,"numberPrecision":0},
            default: 0,
          },
          {
            displayName: "Metadata",
            name: 'metadata',
            type: 'json',
            description: "Free key:value string map for extra attributes. Example: {\"cliente\":\"ACME\",\"expediente\":\"EXP-2026-001\"}.",
            default: {},
          },
        ],
      },
      {
        displayName: 'Additional Fields',
        name: 'additionalFields',
        type: 'collection',
        placeholder: 'Add Field',
        default: {},
        displayOptions: { show: { operation: ['evidence_update'] } },
        options: [
          {
            displayName: "Deletion Date",
            name: 'deletionDate',
            type: 'json',
            default: {},
          },
          {
            displayName: "Deletion Type",
            name: 'deletionType',
            type: 'json',
            default: {},
          },
          {
            displayName: "Metadata",
            name: 'metadata',
            type: 'json',
            description: "Free key:value string map for extra attributes. Example: {\"cliente\":\"ACME\",\"expediente\":\"EXP-2026-001\"}.",
            default: {},
          },
        ],
      },
      {
        displayName: 'Additional Fields',
        name: 'additionalFields',
        type: 'collection',
        placeholder: 'Add Field',
        default: {},
        displayOptions: { show: { operation: ['evidence_temp_file_upload_url_create'] } },
        options: [
          {
            displayName: "Metadata",
            name: 'metadata',
            type: 'json',
            description: "Free key:value string map for extra attributes. Example: {\"cliente\":\"ACME\",\"expediente\":\"EXP-2026-001\"}.",
            default: {},
          },
        ],
      },
      {
        displayName: 'Additional Fields',
        name: 'additionalFields',
        type: 'collection',
        placeholder: 'Add Field',
        default: {},
        displayOptions: { show: { operation: ['evidence_multipart_upload_start'] } },
        options: [
          {
            displayName: "Metadata",
            name: 'metadata',
            type: 'json',
            description: "Free key:value string map for extra attributes. Example: {\"cliente\":\"ACME\",\"expediente\":\"EXP-2026-001\"}.",
            default: {},
          },
        ],
      },
      {
        displayName: 'Additional Fields',
        name: 'additionalFields',
        type: 'collection',
        placeholder: 'Add Field',
        default: {},
        displayOptions: { show: { operation: ['evidence_group_create'] } },
        options: [
          {
            displayName: "Metadata",
            name: 'metadata',
            type: 'json',
            description: "Free key:value string map for extra attributes. Example: {\"cliente\":\"ACME\",\"expediente\":\"EXP-2026-001\"}.",
            default: {},
          },
        ],
      },
      {
        displayName: 'Additional Fields',
        name: 'additionalFields',
        type: 'collection',
        placeholder: 'Add Field',
        default: {},
        displayOptions: { show: { operation: ['evidence_group_update'] } },
        options: [
          {
            displayName: "Metadata",
            name: 'metadata',
            type: 'json',
            description: "Free key:value string map for extra attributes. Example: {\"cliente\":\"ACME\",\"expediente\":\"EXP-2026-001\"}.",
            default: {},
          },
        ],
      },
      {
        displayName: 'Additional Fields',
        name: 'additionalFields',
        type: 'collection',
        placeholder: 'Add Field',
        default: {},
        displayOptions: { show: { operation: ['evidence_group_close'] } },
        options: [
          {
            displayName: "Collect Metadata",
            name: 'collectMetadata',
            type: 'json',
            default: {},
          },
        ],
      },
      {
        displayName: 'Additional Fields',
        name: 'additionalFields',
        type: 'collection',
        placeholder: 'Add Field',
        default: {},
        displayOptions: { show: { operation: ['create_signature_request'] } },
        options: [
          {
            displayName: "Sender Address",
            name: 'senderAddress',
            type: 'string',
            default: "",
          },
          {
            displayName: "Sender Name",
            name: 'senderName',
            type: 'string',
            default: "",
          },
          {
            displayName: "Webhook URIs",
            name: 'webhookUris',
            type: 'json',
            default: {},
          },
        ],
      },
      {
        displayName: 'Additional Fields',
        name: 'additionalFields',
        type: 'collection',
        placeholder: 'Add Field',
        default: {},
        displayOptions: { show: { operation: ['add_document_to_signature_request'] } },
        options: [
          {
            displayName: "File Size",
            name: 'fileSize',
            type: 'number',
            typeOptions: {"minValue":1,"maxValue":9007199254740991,"numberPrecision":0},
            default: 0,
          },
          {
            displayName: "Metadata",
            name: 'metadata',
            type: 'json',
            description: "Free key:value string map for extra attributes. Example: {\"cliente\":\"ACME\",\"expediente\":\"EXP-2026-001\"}.",
            default: {},
          },
        ],
      },
      {
        displayName: 'Additional Fields',
        name: 'additionalFields',
        type: 'collection',
        placeholder: 'Add Field',
        default: {},
        displayOptions: { show: { operation: ['notification_request_create'] } },
        options: [
          {
            displayName: "Autosend",
            name: 'autosend',
            type: 'boolean',
            description: "Whether to enable this option. Send `false` to keep the request as a draft until notification_request_send. `true` sends it as soon as it is created. Omitted, your account's default applies, and it may be to send.",
            default: false,
          },
          {
            displayName: "Metadata",
            name: 'metadata',
            type: 'json',
            description: "Free key:value string map for extra attributes. Example: {\"cliente\":\"ACME\",\"expediente\":\"EXP-2026-001\"}.",
            default: {},
          },
        ],
      },
      {
        displayName: 'Additional Fields',
        name: 'additionalFields',
        type: 'collection',
        placeholder: 'Add Field',
        default: {},
        displayOptions: { show: { operation: ['notification_document_upload_url_create'] } },
        options: [
          {
            displayName: "File Size",
            name: 'fileSize',
            type: 'number',
            typeOptions: {"minValue":1,"maxValue":9007199254740991,"numberPrecision":0},
            default: 0,
          },
        ],
      },
      {
        displayName: 'Additional Fields',
        name: 'additionalFields',
        type: 'collection',
        placeholder: 'Add Field',
        default: {},
        displayOptions: { show: { operation: ['notification_certificate_generate'] } },
        options: [
          {
            displayName: "Additional Data",
            name: 'additionalData',
            type: 'json',
            default: {},
          },
          {
            displayName: "Embed Attachments Enabled",
            name: 'embedAttachmentsEnabled',
            type: 'boolean',
            description: "Whether to enable this option",
            default: false,
          },
        ],
      },
    ],
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData();
    const out: INodeExecutionData[] = [];
    const creds = await this.getCredentials('eadFactoryOAuth2Api');
    const baseUrl = String(creds.baseUrl ?? '').replace(/\/$/, '');

    // --- Obtain Bearer token (once per execute call) ---
    // Epic 16: the credential extends n8n's oAuth2Api, so n8n acquires, caches and
    // refreshes the client_credentials token itself. Every REST call below goes through
    // this.helpers.httpRequestWithAuthentication — there is no manual token fetch and no
    // Bearer constructed here.

    // --- Per-item REST calls ---
    for (let i = 0; i < items.length; i++) {
      try {
        const operation = this.getNodeParameter('operation', i) as string;
        const meta = OPERATION_META[operation];
        if (!meta) {
          throw new NodeOperationError(this.getNode(), `Unknown operation: ${operation}`, { itemIndex: i });
        }
        if (meta.stub) {
          throw new NodeOperationError(
            this.getNode(),
            `Operation '${operation}' is not available in this connector.`,
            { itemIndex: i },
          );
        }

        // Replace URL path params {paramName} from input; remaining args → body/query.
        // Story 13.3 (FR53): for multi-manager products, insert the per-operation
        // manager base-path prefix between the credential's gateway-root base URL and
        // the operation path, so one credential serves every manager. Empty for
        // single-API products.
        let url = `${baseUrl}${OPERATION_BASE_PREFIX[operation] ?? ''}${meta.urlTemplate}`;
        const propsForOp = OPERATION_PROPERTY_NAMES[operation] ?? [];
        const body: IDataObject = {};
        // Story 13.2a tier 3: path-param values kept aside so a pre-flight guard can
        // build its own lookup URL after `url` has already been substituted.
        const pathParamValues: IDataObject = {};
        const isCreateOrAdd = operation.endsWith('_create') || operation.endsWith('_add');
        let generatedId: string | undefined;
        for (const propName of propsForOp) {
          let val = this.getNodeParameter(propName, i);
          // Auto-generate UUID for 'id' in _create/_add BEFORE the skip check
          if (propName === 'id' && isCreateOrAdd && (val === '' || val === null || val === undefined)) {
            val = randomUUID();
            generatedId = val as string;
          }
          if (val === '' || val === null || val === undefined) continue;
          val = parseJsonProperty(this, operation, propName, val, i) as typeof val;
          if (val === '') continue;
          if (typeof val === 'object' && !Array.isArray(val) && Object.keys(val as object).length === 0) continue;
          const placeholder = `{${propName}}`;
          const isPathParam = url.includes(placeholder);
          // Story 13.1 (FR51): omit an OPTIONAL body parameter the user left at its
          // declared default — n8n always returns the default from getNodeParameter,
          // so without this a boolean 'false', a number '0', or a defaulted string
          // (e.g. language) would be sent on every call and rejected by the API.
          // Required params and path params are never in OPTIONAL_DEFAULTS, so a real
          // missing-required gap still surfaces as an API error.
          if (!isPathParam) {
            const optDefaults = OPTIONAL_DEFAULTS[operation];
            if (
              optDefaults &&
              Object.prototype.hasOwnProperty.call(optDefaults, propName) &&
              JSON.stringify(val) === JSON.stringify(optDefaults[propName])
            ) {
              continue;
            }
          }
          if (isPathParam) {
            pathParamValues[propName] = val as IDataObject[string];
            url = url.replace(placeholder, encodeURIComponent(String(val)));
          } else {
            body[propName] = val;
          }
        }

        // Story 13.2b (FR52): "Additional Fields" collection — secondary parameters.
        // n8n returns ONLY the keys the user explicitly added, so an unset field is
        // simply absent: no default-comparison (Story 13.1) is needed here. Path
        // params never live in the collection, so these only ever reach body/query.
        const additionalFields = this.getNodeParameter('additionalFields', i, {}) as IDataObject;
        for (const [propName, rawVal] of Object.entries(additionalFields)) {
          if (rawVal === '' || rawVal === null || rawVal === undefined) continue;
          const val = parseJsonProperty(this, operation, propName, rawVal, i);
          if (val === '') continue;
          if (typeof val === 'object' && !Array.isArray(val) && Object.keys(val as object).length === 0) continue;
          body[propName] = val as IDataObject[string];
        }
        // Substitute any remaining {placeholder} patterns from credential values,
        // matched by credential key name (e.g. a {baseUrl} or {userKey} in a path).
        for (const [credKey, credVal] of Object.entries(creds)) {
          const placeholder = `{${credKey}}`;
          if (url.includes(placeholder) && credVal) {
            url = url.replace(placeholder, encodeURIComponent(String(credVal)));
          }
        }
        // Nothing filled this placeholder — neither an input nor a credential. Firing
        // the URL with a literal `{name}` in it only yields an opaque 404, so name the
        // missing input instead.
        const unresolved = /\{([^}]+)\}/.exec(url);
        if (unresolved) {
          throw new NodeOperationError(
            this.getNode(),
            `Operation '${operation}' needs '${unresolved[1]}', but it was left empty and no credential field supplies it.`,
            { itemIndex: i },
          );
        }

        // --- Smart defaults for remaining body fields ---
        // validityFrom: default to now (ISO 8601)
        if ('validityFrom' in body && (body.validityFrom === '' || body.validityFrom === null || body.validityFrom === undefined)) {
          body.validityFrom = new Date().toISOString();
        }
        // validityTo: default to 1 year from now
        if ('validityTo' in body && (body.validityTo === '' || body.validityTo === null || body.validityTo === undefined)) {
          const oneYearLater = new Date();
          oneYearLater.setFullYear(oneYearLater.getFullYear() + 1);
          body.validityTo = oneYearLater.toISOString();
        }

        // --- Story 13.2a tier 3 (FR52): pre-flight guards ---
        // Some parameters are mandatory only in a configuration this node cannot see: the
        // driver was set on a DIFFERENT operation (a previous node), so n8n's displayOptions
        // cannot express it and the API's rejection is opaque. When such a field is left
        // empty we resolve the driver from the server once and explain the problem instead.
        // Zero cost when the user filled the field in — only empty ones trigger a lookup.
        // Best-effort by design: any lookup failure falls through to the real API call
        // rather than inventing a blocker.
        const guards = (PREFLIGHT_GUARDS[operation] ?? []).filter((g) => body[g.field] === undefined);
        if (guards.length > 0) {
          const lookupCache = new Map<string, IDataObject>();
          for (const guard of guards) {
            let lookupUrl = `${baseUrl}${OPERATION_BASE_PREFIX[operation] ?? ''}${guard.lookupUrl}`;
            for (const [k, v] of Object.entries(pathParamValues)) {
              lookupUrl = lookupUrl.replace(`{${k}}`, encodeURIComponent(String(v)));
            }
            if (lookupUrl.includes('{')) continue; // a path param wasn't supplied — can't guard
            let state = lookupCache.get(lookupUrl);
            if (!state) {
              try {
                // Coerce to an object: a 2xx-but-empty/204 lookup yields ''/undefined,
                // which would later throw on `state[guard.arrayPath]` (outside this catch).
                const lookupRaw = await this.helpers.httpRequestWithAuthentication.call(this, 'eadFactoryOAuth2Api', { method: 'GET', url: lookupUrl, json: true });
                state = lookupRaw && typeof lookupRaw === 'object' ? (lookupRaw as IDataObject) : {};
              } catch { continue; }
              lookupCache.set(lookupUrl, state);
            }
            let scope: IDataObject | undefined = state;
            if (guard.arrayPath && guard.matchParam) {
              const arr = state[guard.arrayPath];
              const wanted = String(pathParamValues[guard.matchParam] ?? '');
              scope = Array.isArray(arr)
                ? (arr as IDataObject[]).find((entry) => String(entry.id) === wanted)
                : undefined;
            }
            const driverVal = scope ? scope[guard.driver] : undefined;
            if (driverVal === undefined || driverVal === null) continue;
            const conditionHolds = guard.equals !== undefined
              ? String(driverVal) === guard.equals
              : new RegExp(guard.matchesRe as string, 'i').test(String(driverVal));
            if (conditionHolds) {
              throw new NodeOperationError(this.getNode(), guard.message, { itemIndex: i });
            }
          }
        }

        const isBodyless = meta.method === 'GET' || meta.method === 'DELETE';
        if (isBodyless && Object.keys(body).length > 0) {
          const pairs: Array<[string, string]> = [];
          if (QUERY_PARAM_STYLE === 'flat') {
            // Story 13.6: the API's search endpoints expect FLAT query params
            // (`?status=OPEN&size=20`) and ignore bracketed ones. A top-level object
            // param (e.g. `filter`) is spread so its fields become the query params.
            const pushVal = (key: string, v: unknown): void => {
              if (v === null || v === undefined || v === '') return;
              if (Array.isArray(v)) { for (const item of v) pairs.push([key, String(item)]); }
              else if (typeof v === 'object') { for (const [k2, v2] of Object.entries(v as IDataObject)) pushVal(`${key}[${k2}]`, v2); }
              else pairs.push([key, String(v)]);
            };
            for (const [k, v] of Object.entries(body)) {
              if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
                // Spread the wrapper object (filter) into flat params.
                for (const [k2, v2] of Object.entries(v as IDataObject)) pushVal(k2, v2);
              } else {
                pushVal(k, v);
              }
            }
          } else {
            // 'bracket' (default): qs/NestJS-style nested notation, matching hey-api:
            // { filter: { ownerId: 'uuid' }, page: { number: 1 } } → filter[ownerId]=uuid&page[number]=1
            const flattenQs = (obj: IDataObject, prefix = ''): Array<[string, string]> => {
              const out: Array<[string, string]> = [];
              for (const [k, v] of Object.entries(obj)) {
                if (v === null || v === undefined || v === '') continue;
                const key = prefix ? `${prefix}[${k}]` : k;
                if (typeof v === 'object' && !Array.isArray(v)) {
                  if (Object.keys(v as object).length === 0) continue;
                  out.push(...flattenQs(v as IDataObject, key));
                } else if (Array.isArray(v)) {
                  for (const item of v) out.push([`${key}[]`, String(item)]);
                } else {
                  out.push([key, String(v)]);
                }
              }
              return out;
            };
            pairs.push(...flattenQs(body));
          }
          if (pairs.length > 0) {
            url = `${url}?${new URLSearchParams(pairs).toString()}`;
          }
        }

        // n8n injects the OAuth2 Bearer (refreshing it if expired). The helper returns
        // the parsed body and throws a NodeApiError on non-2xx — the outer catch
        // re-wraps it with itemIndex. returnFullResponse keeps 204/empty distinguishable.
        const apiResponse = await this.helpers.httpRequestWithAuthentication.call(this, 'eadFactoryOAuth2Api', {
          method: meta.method as IHttpRequestMethods,
          url,
          // json:true makes n8n serialize the body and set the JSON content type.
          ...(isBodyless ? {} : { body }),
          json: true,
          returnFullResponse: true,
        });
        const rawBody = apiResponse.body as unknown;
        const json: IDataObject = rawBody && typeof rawBody === 'object' ? (rawBody as IDataObject) : {};
        // Inject auto-generated id with semantic field name so downstream nodes
        // can reference it directly (e.g. $json.caseFileId, $json.chatId).
        if (generatedId) {
          const semanticId = AUTO_ID_OUTPUT_FIELD[operation];
          if (semanticId && !json[semanticId]) json[semanticId] = generatedId;
          if (!json['id']) json['id'] = generatedId;
        }
        // pairedItem links this output back to the input item it came from, so the
        // execution UI can trace a row through the workflow.
        out.push({ json: json as IDataObject, pairedItem: { item: i } });
      } catch (error) {
        if (this.continueOnFail()) {
          out.push({
            json: this.getInputData(i)[0].json,
            error: error as NodeOperationError,
            pairedItem: { item: i },
          });
          continue;
        }
        // Always wrap: a raw re-throw loses the HTTP context in the n8n UI, and n8n's
        // require-node-api-error rule rejects any bare `throw error` inside a catch —
        // even one guarded by an instanceof. NodeApiError carries the message of
        // whatever it is given, so our own NodeApiError/NodeOperationError throws
        // (auth, pre-flight guards, unknown operation) still read the same.
        throw new NodeApiError(this.getNode(), error as JsonObject, { itemIndex: i });
      }
    }

    return [out];
  }
}

// Semantic output field name for auto-generated 'id' values.
// When a _create/_add operation auto-generates a UUID for 'id', it is also
// injected into the output under this field name so downstream nodes can
// reference it with its domain-specific name (e.g. $json.caseFileId).
// Generated per-node from the operations this product actually exposes — entries
// for absent operations (e.g. chat_* on a node without chat) are never emitted.
const AUTO_ID_OUTPUT_FIELD: Record<string, string> = {
  'evidence_group_create': 'evidenceGroupId',
  'notification_request_create': 'notificationRequestId',
  'notification_receiver_add': 'receiverId',
  'notification_document_add': 'documentId',
};

// HTTP metadata per operation — method + URL template.
// 'stub: true' means the tool has no REST annotation and requires self-hosted n8n.
const OPERATION_META: Record<string, { method: string; urlTemplate: string; stub?: true }> = {
  'evidence_case_file_delete_bulk': { method: 'DELETE', urlTemplate: "/api/v1/private/bulk/case-files" },
  'evidence_case_file_search': { method: 'GET', urlTemplate: "/api/v1/private/case-files" },
  'evidence_case_file_create': { method: 'POST', urlTemplate: "/api/v1/private/case-files" },
  'evidence_case_file_update_bulk': { method: 'PATCH', urlTemplate: "/api/v1/private/case-files" },
  'evidence_case_file_get': { method: 'GET', urlTemplate: "/api/v1/private/case-files/{caseFileId}" },
  'evidence_case_file_update': { method: 'PATCH', urlTemplate: "/api/v1/private/case-files/{caseFileId}" },
  'evidence_case_file_relationship_assign': { method: 'POST', urlTemplate: "/api/v1/private/case-files/{caseFileId}/relationship" },
  'evidence_case_file_report_preview': { method: 'POST', urlTemplate: "/api/v1/private/case-files/{caseFileId}/report-preview" },
  'evidence_case_file_report_generate': { method: 'POST', urlTemplate: "/api/v1/private/case-files/{caseFileId}/reports" },
  'evidence_case_file_report_update': { method: 'PATCH', urlTemplate: "/api/v1/private/case-files/{caseFileId}/reports/{reportId}" },
  'evidence_case_file_report_pdf_url_get': { method: 'GET', urlTemplate: "/api/v1/private/case-files/{caseFileId}/reports/{reportId}/document" },
  'evidence_case_file_report_zip_url_get': { method: 'GET', urlTemplate: "/api/v1/private/case-files/{caseFileId}/reports/{reportId}/package" },
  'evidence_case_file_status_update': { method: 'PUT', urlTemplate: "/api/v1/private/case-files/{caseFileId}/status" },
  'evidence_report_delete': { method: 'DELETE', urlTemplate: "/api/v1/private/reports/{reportId}" },
  'evidence_group_evidence_register': { method: 'POST', urlTemplate: "/api/v1/private/case-files/{caseFileId}/evidence-groups/{evidenceGroupId}/evidences" },
  'evidence_group_evidence_get': { method: 'GET', urlTemplate: "/api/v1/private/case-files/{caseFileId}/evidence-groups/{evidenceGroupId}/evidences/{evidenceId}" },
  'evidence_group_evidence_delete': { method: 'DELETE', urlTemplate: "/api/v1/private/case-files/{caseFileId}/evidence-groups/{evidenceGroupId}/evidences/{evidenceId}" },
  'evidence_group_evidence_download_url_create': { method: 'GET', urlTemplate: "/api/v1/private/case-files/{caseFileId}/evidence-groups/{evidenceGroupId}/evidences/{evidenceId}/download-url" },
  'evidence_group_evidence_upload_url_create': { method: 'POST', urlTemplate: "/api/v1/private/case-files/{caseFileId}/evidence-groups/{evidenceGroupId}/evidences/{evidenceId}/upload-url" },
  'evidence_thumbnail_url_get': { method: 'GET', urlTemplate: "/api/v1/private/case-files/{caseFileId}/evidence-groups/{groupId}/evidences/{evidenceId}/thumbnail-url/{thumbnailSize}" },
  'evidence_search': { method: 'GET', urlTemplate: "/api/v1/private/evidences" },
  'generate_evidence': { method: 'POST', urlTemplate: "/api/v1/private/evidences" },
  'evidence_update_bulk': { method: 'PATCH', urlTemplate: "/api/v1/private/evidences" },
  'get_evidence': { method: 'GET', urlTemplate: "/api/v1/private/evidences/{evidenceId}" },
  'evidence_delete': { method: 'DELETE', urlTemplate: "/api/v1/private/evidences/{evidenceId}" },
  'evidence_update': { method: 'PATCH', urlTemplate: "/api/v1/private/evidences/{evidenceId}" },
  'evidence_download_url_create': { method: 'GET', urlTemplate: "/api/v1/private/evidences/{evidenceId}/download-url" },
  'evidence_upload_url_create': { method: 'POST', urlTemplate: "/api/v1/private/evidences/{evidenceId}/upload-url" },
  'evidence_temp_file_upload_url_create': { method: 'POST', urlTemplate: "/api/v1/private/files" },
  'evidence_multipart_upload_start': { method: 'POST', urlTemplate: "/api/v1/private/uploads/{evidenceId}/{fileName}" },
  'evidence_group_delete_bulk': { method: 'DELETE', urlTemplate: "/api/v1/private/bulk/case-files/{caseFileId}/evidence-groups" },
  'evidence_group_create': { method: 'POST', urlTemplate: "/api/v1/private/case-files/{caseFileId}/evidence-groups" },
  'evidence_group_get': { method: 'GET', urlTemplate: "/api/v1/private/case-files/{caseFileId}/evidence-groups/{evidenceGroupId}" },
  'evidence_group_discard': { method: 'DELETE', urlTemplate: "/api/v1/private/case-files/{caseFileId}/evidence-groups/{evidenceGroupId}" },
  'evidence_group_update': { method: 'PATCH', urlTemplate: "/api/v1/private/case-files/{caseFileId}/evidence-groups/{evidenceGroupId}" },
  'evidence_group_close': { method: 'POST', urlTemplate: "/api/v1/private/case-files/{caseFileId}/evidence-groups/{evidenceGroupId}/close" },
  'evidence_group_search': { method: 'GET', urlTemplate: "/api/v1/private/evidence-groups" },
  'evidence_group_update_bulk': { method: 'PATCH', urlTemplate: "/api/v1/private/evidence-groups" },
  'evidence_report_pdf_url_get': { method: 'GET', urlTemplate: "/api/v1/private/reports/{reportId}/document" },
  'evidence_report_zip_url_get': { method: 'GET', urlTemplate: "/api/v1/private/reports/{reportId}/package" },
  'create_signature_request': { method: 'POST', urlTemplate: "/api/v1/private/signature-requests" },
  'add_document_to_signature_request': { method: 'POST', urlTemplate: "/api/v1/private/signature-requests/{signatureRequestId}/documents" },
  'add_signatory_to_document': { method: 'POST', urlTemplate: "/api/v1/private/signature-requests/{signatureRequestId}/documents/{documentId}/signatories" },
  'add_validator_to_signatory': { method: 'POST', urlTemplate: "/api/v1/private/documents/{documentId}/signatories/{signatoryId}/validators" },
  'add_observer_to_document': { method: 'POST', urlTemplate: "/api/v1/private/signature-requests/{signatureRequestId}/documents/{documentId}/observers" },
  'activate_signature_request': { method: 'POST', urlTemplate: "/api/v1/private/signature-requests/{signatureRequestId}/activate" },
  'get_signature_request': { method: 'GET', urlTemplate: "/api/v1/private/signature-requests/{signatureRequestId}" },
  'signature_request_list': { method: 'GET', urlTemplate: "/api/v1/private/signature-requests" },
  'signature_request_cancel': { method: 'POST', urlTemplate: "/api/v1/private/signature-requests/{signatureRequestId}/cancel" },
  'signature_certificate_generate': { method: 'POST', urlTemplate: "/api/v1/private/signature-requests/{signatureRequestId}/certificates" },
  'signature_coordinate_set': { method: 'PATCH', urlTemplate: "/api/v1/private/signature-requests/{signatureRequestId}/documents/{documentId}/signatories/{signatoryId}/coordinates" },
  'signature_document_download_url_get': { method: 'GET', urlTemplate: "/api/v1/private/signature-requests/{signatureRequestId}/documents/{documentId}/links/signed/download" },
  'notification_request_create': { method: 'POST', urlTemplate: "/api/v1/private/notifications/v2" },
  'notification_request_send': { method: 'POST', urlTemplate: "/api/v1/private/notifications/requests/{requestId}/activate" },
  'notification_request_status': { method: 'GET', urlTemplate: "/api/v1/private/notifications" },
  'notification_receiver_add': { method: 'POST', urlTemplate: "/api/v1/private/notifications/requests/{requestId}/receivers" },
  'notification_document_add': { method: 'POST', urlTemplate: "/api/v1/private/notifications/requests/{requestId}/attachments" },
  'notification_document_upload_url_create': { method: 'POST', urlTemplate: "/api/v1/private/requests/{requestId}/attachments/{attachmentId}/upload-url" },
  'notification_certificate_generate': { method: 'POST', urlTemplate: "/api/v1/private/reports" },
  'notification_certificate_pdf_url_get': { method: 'GET', urlTemplate: "/api/v1/private/reports/{reportId}/file" },
  'notification_document_download_url_create': { method: 'POST', urlTemplate: "/api/v1/private/requests/{requestId}/attachments/{attachmentId}/download-url" },
};

// Per-operation input property names for argument gathering.
const OPERATION_PROPERTY_NAMES: Record<string, readonly string[]> = {
  'evidence_case_file_delete_bulk': ['requestId', 'ids'],
  'evidence_case_file_search': ['filter'],
  'evidence_case_file_create': ['id', 'code', 'description', 'category', 'owner', 'title'],
  'evidence_case_file_update_bulk': ['ids', 'patch'],
  'evidence_case_file_get': ['caseFileId'],
  'evidence_case_file_update': ['caseFileId', 'code', 'description', 'category', 'owner', 'title'],
  'evidence_case_file_relationship_assign': ['caseFileId', 'itemType', 'itemValue'],
  'evidence_case_file_report_preview': ['caseFileId', 'template', 'languageCode', 'data', 'ignoreNotCompletedEvidences'],
  'evidence_case_file_report_generate': ['caseFileId', 'reportId', 'filename', 'template', 'languageCode', 'data', 'ignoreNotCompletedEvidences'],
  'evidence_case_file_report_update': ['caseFileId', 'reportId'],
  'evidence_case_file_report_pdf_url_get': ['caseFileId', 'reportId'],
  'evidence_case_file_report_zip_url_get': ['caseFileId', 'reportId'],
  'evidence_case_file_status_update': ['caseFileId', 'status'],
  'evidence_report_delete': ['reportId'],
  'evidence_group_evidence_register': ['caseFileId', 'evidenceGroupId', 'evidenceId', 'hash', 'createdBy', 'title', 'type', 'capturedAt', 'custodyType', 'fileName', 'testimony', 'requiredTestimonyProviders'],
  'evidence_group_evidence_get': ['caseFileId', 'evidenceGroupId', 'evidenceId'],
  'evidence_group_evidence_delete': ['caseFileId', 'evidenceGroupId', 'evidenceId'],
  'evidence_group_evidence_download_url_create': ['caseFileId', 'evidenceGroupId', 'evidenceId'],
  'evidence_group_evidence_upload_url_create': ['caseFileId', 'evidenceGroupId', 'evidenceId', 'requestModel'],
  'evidence_thumbnail_url_get': ['caseFileId', 'groupId', 'evidenceId', 'thumbnailSize'],
  'evidence_search': ['filter'],
  'generate_evidence': ['evidenceId', 'hash', 'createdBy', 'title', 'type', 'capturedAt', 'custodyType', 'fileName', 'testimony', 'requiredTestimonyProviders'],
  'evidence_update_bulk': ['ids', 'patch'],
  'get_evidence': ['evidenceId'],
  'evidence_delete': ['evidenceId'],
  'evidence_update': ['evidenceId', 'title', 'createdBy', 'custody'],
  'evidence_download_url_create': ['evidenceId'],
  'evidence_upload_url_create': ['evidenceId', 'fileName'],
  'evidence_temp_file_upload_url_create': ['caseFileId', 'evidenceGroupId', 'evidenceId', 'createdBy', 'title', 'capturedAt', 'fileName', 'testimony', 'requiredTestimonyProviders'],
  'evidence_multipart_upload_start': ['evidenceId', 'fileName', 'caseFileId', 'evidenceGroupId', 'createdBy', 'title', 'capturedAt', 'testimony', 'requiredTestimonyProviders'],
  'evidence_group_delete_bulk': ['caseFileId', 'requestId', 'ids'],
  'evidence_group_create': ['caseFileId', 'id', 'code', 'type', 'name', 'description', 'createdBy'],
  'evidence_group_get': ['caseFileId', 'evidenceGroupId'],
  'evidence_group_discard': ['caseFileId', 'evidenceGroupId'],
  'evidence_group_update': ['caseFileId', 'evidenceGroupId', 'name', 'description', 'code', 'createdBy'],
  'evidence_group_close': ['caseFileId', 'evidenceGroupId', 'evidencesCount'],
  'evidence_group_search': ['filter'],
  'evidence_group_update_bulk': ['ids', 'patch'],
  'evidence_report_pdf_url_get': ['reportId'],
  'evidence_report_zip_url_get': ['reportId'],
  'create_signature_request': ['name', 'description', 'createdBy', 'signatureRequestBody', 'notifications', 'language', 'uniqueValidator', 'provider', 'notificationProvider', 'closeConfig'],
  'add_document_to_signature_request': ['signatureRequestId', 'filename', 'title', 'description', 'hash', 'signatureDeadline', 'provider', 'signatureType', 'evidenceId', 'certificateFiles', 'sequence', 'detached', 'convertToPdf'],
  'add_signatory_to_document': ['signatureRequestId', 'documentId', 'name', 'surnames', 'email', 'phone', 'coordinates', 'sequence', 'uniqueValidator', 'provider'],
  'add_validator_to_signatory': ['documentId', 'signatoryId', 'name', 'surnames', 'phone', 'email', 'provider'],
  'add_observer_to_document': ['signatureRequestId', 'documentId', 'name', 'surnames', 'email', 'provider'],
  'activate_signature_request': ['signatureRequestId'],
  'get_signature_request': ['signatureRequestId'],
  'signature_request_list': ['ids', 'names', 'creators', 'statuses', 'cancellationReasons', 'dateFrom', 'dateTo', 'signatureTypes', 'providers', 'emailSignatories', 'emailObservers', 'hashes', 'closeCondition', 'closeAtFrom', 'closeAtTo', 'page', 'size', 'sort'],
  'signature_request_cancel': ['signatureRequestId'],
  'signature_certificate_generate': ['signatureRequestId'],
  'signature_coordinate_set': ['signatureRequestId', 'documentId', 'signatoryId', 'coordinates'],
  'signature_document_download_url_get': ['signatureRequestId', 'documentId'],
  'notification_request_create': ['requestId', 'content', 'language', 'data'],
  'notification_request_send': ['requestId'],
  'notification_request_status': ['ids', 'requestId', 'states', 'filters', 'page', 'size', 'sort'],
  'notification_receiver_add': ['requestId', 'receivers'],
  'notification_document_add': ['requestId', 'attachments'],
  'notification_document_upload_url_create': ['requestId', 'attachmentId'],
  'notification_certificate_generate': ['reportId', 'requestId', 'template', 'languageCode', 'notificationIds'],
  'notification_certificate_pdf_url_get': ['reportId'],
  'notification_document_download_url_create': ['requestId', 'attachmentId'],
 };

// Per-operation properties of n8n type 'json'. n8n's JSON editor stores what the
// user typed as a string; it has to be parsed before it is sent, or the API receives
// a string where it expects an array/object. An expression already yields a value.
const JSON_PROPERTY_NAMES: Record<string, readonly string[]> = {
  'evidence_case_file_delete_bulk': ['ids'],
  'evidence_case_file_search': ['filter'],
  'evidence_case_file_create': ['metadata'],
  'evidence_case_file_update_bulk': ['ids', 'patch'],
  'evidence_case_file_update': ['metadata'],
  'evidence_case_file_report_preview': ['data', 'additionalData', 'metadata'],
  'evidence_case_file_report_generate': ['data', 'additionalData', 'metadata'],
  'evidence_case_file_report_update': ['deletionDate'],
  'evidence_case_file_status_update': ['status'],
  'evidence_group_evidence_register': ['testimony', 'requiredTestimonyProviders', 'deletionDate', 'deletionType', 'metadata'],
  'evidence_group_evidence_upload_url_create': ['requestModel'],
  'evidence_search': ['filter'],
  'generate_evidence': ['testimony', 'requiredTestimonyProviders', 'deletionDate', 'deletionType', 'metadata'],
  'evidence_update_bulk': ['ids', 'patch'],
  'evidence_update': ['deletionDate', 'deletionType', 'metadata'],
  'evidence_temp_file_upload_url_create': ['testimony', 'requiredTestimonyProviders', 'metadata'],
  'evidence_multipart_upload_start': ['testimony', 'requiredTestimonyProviders', 'metadata'],
  'evidence_group_delete_bulk': ['ids'],
  'evidence_group_create': ['metadata'],
  'evidence_group_update': ['metadata'],
  'evidence_group_close': ['collectMetadata'],
  'evidence_group_search': ['filter'],
  'evidence_group_update_bulk': ['ids', 'patch'],
  'create_signature_request': ['signatureRequestBody', 'notificationProvider', 'closeConfig', 'webhookUris'],
  'add_document_to_signature_request': ['certificateFiles', 'metadata'],
  'add_signatory_to_document': ['coordinates'],
  'signature_request_list': ['ids', 'names', 'creators', 'statuses', 'cancellationReasons', 'dateFrom', 'dateTo', 'signatureTypes', 'providers', 'emailSignatories', 'emailObservers', 'hashes', 'closeCondition', 'closeAtFrom', 'closeAtTo', 'page', 'size', 'sort'],
  'signature_coordinate_set': ['coordinates'],
  'notification_request_create': ['data', 'metadata'],
  'notification_request_status': ['ids', 'requestId', 'states', 'filters', 'page', 'size', 'sort'],
  'notification_receiver_add': ['receivers'],
  'notification_document_add': ['attachments'],
  'notification_certificate_generate': ['notificationIds', 'additionalData'],
 };

// The subset of the above whose schema also accepts a plain string (an id, a date, an
// enum): typed text that does not open like JSON is that string and is sent as-is.
const JSON_TEXT_PROPERTY_NAMES: Record<string, readonly string[]> = {
  'evidence_group_evidence_register': ['deletionDate', 'deletionType'],
  'generate_evidence': ['deletionDate', 'deletionType'],
  'create_signature_request': ['notificationProvider'],
  'signature_request_list': ['dateFrom', 'dateTo', 'closeCondition', 'closeAtFrom', 'closeAtTo'],
  'notification_request_status': ['requestId'],
 };

function parseJsonProperty(
  ctx: IExecuteFunctions,
  operation: string,
  propName: string,
  val: unknown,
  itemIndex: number,
): unknown {
  if (typeof val !== 'string' || !(JSON_PROPERTY_NAMES[operation] ?? []).includes(propName)) return val;
  const text = val.trim();
  if (text === '') return '';
  const acceptsText = (JSON_TEXT_PROPERTY_NAMES[operation] ?? []).includes(propName);
  if (acceptsText && !/^[[{"]/.test(text)) return text;
  try {
    return JSON.parse(text) as unknown;
  } catch (err) {
    if (acceptsText) return text;
    throw new NodeOperationError(ctx.getNode(), `The "${propName}" field must be valid JSON.`, {
      itemIndex,
      description: `It could not be parsed (${(err as Error).message}). Write a JSON array or object, for example [1, 2] or {"key": "value"}.`,
    });
  }
}

// Per-operation default values for OPTIONAL body parameters (Story 13.1 / FR51).
// A value equal to its default is treated as "unset" and omitted from the request.
// Required params and path params are never listed here, so a genuinely missing
// required field still surfaces as an API error.
const OPTIONAL_DEFAULTS: Record<string, Record<string, unknown>> = {
  'evidence_case_file_report_preview': { 'ignoreNotCompletedEvidences': false, },
  'evidence_case_file_report_generate': { 'ignoreNotCompletedEvidences': false, },
  'evidence_update': { 'custody': "INTERNAL", },
  'create_signature_request': { 'notifications': false, 'uniqueValidator': false, 'provider': "NOTICEMAN", },
  'add_document_to_signature_request': { 'provider': "EADTRUST", 'sequence': 0, 'detached': false, 'convertToPdf': false, },
  'add_signatory_to_document': { 'sequence': 0, 'uniqueValidator': false, 'provider': "NOTICEMAN", },
  'add_validator_to_signatory': { 'provider': "NOTICEMAN", },
  'add_observer_to_document': { 'provider': "NOTICEMAN", },
 };

// Per-operation manager base-path prefix (Story 13.3 / FR53). Non-empty only for
// multi-manager products; inserted between the credential base URL and the op path
// so a single credential (gateway root) serves every manager.
// Written manager by manager and turned into the per-operation lookup below. As
// `'<operation>': '<prefix>'` pairs, n8n's lint (no-hardcoded-secrets) reads an
// operation whose name contains "certificate" or "key", next to a path, as a secret.
const OPERATIONS_BY_BASE_PREFIX: Record<string, readonly string[]> = {
  '/digital-trust': [
    'evidence_case_file_delete_bulk',
    'evidence_case_file_search',
    'evidence_case_file_create',
    'evidence_case_file_update_bulk',
    'evidence_case_file_get',
    'evidence_case_file_update',
    'evidence_case_file_relationship_assign',
    'evidence_case_file_report_preview',
    'evidence_case_file_report_generate',
    'evidence_case_file_report_update',
    'evidence_case_file_report_pdf_url_get',
    'evidence_case_file_report_zip_url_get',
    'evidence_case_file_status_update',
    'evidence_report_delete',
    'evidence_group_evidence_register',
    'evidence_group_evidence_get',
    'evidence_group_evidence_delete',
    'evidence_group_evidence_download_url_create',
    'evidence_group_evidence_upload_url_create',
    'evidence_thumbnail_url_get',
    'evidence_search',
    'generate_evidence',
    'evidence_update_bulk',
    'get_evidence',
    'evidence_delete',
    'evidence_update',
    'evidence_download_url_create',
    'evidence_upload_url_create',
    'evidence_temp_file_upload_url_create',
    'evidence_multipart_upload_start',
    'evidence_group_delete_bulk',
    'evidence_group_create',
    'evidence_group_get',
    'evidence_group_discard',
    'evidence_group_update',
    'evidence_group_close',
    'evidence_group_search',
    'evidence_group_update_bulk',
    'evidence_report_pdf_url_get',
    'evidence_report_zip_url_get',
  ],
  '/signature-manager': [
    'create_signature_request',
    'add_document_to_signature_request',
    'add_signatory_to_document',
    'add_validator_to_signatory',
    'add_observer_to_document',
    'activate_signature_request',
    'get_signature_request',
    'signature_request_list',
    'signature_request_cancel',
    'signature_certificate_generate',
    'signature_coordinate_set',
    'signature_document_download_url_get',
  ],
  '/notifications': [
    'notification_request_create',
    'notification_request_send',
    'notification_request_status',
    'notification_receiver_add',
    'notification_document_add',
    'notification_document_upload_url_create',
    'notification_certificate_generate',
    'notification_certificate_pdf_url_get',
    'notification_document_download_url_create',
  ],
};
const OPERATION_BASE_PREFIX: Record<string, string> = {};
for (const [prefix, operations] of Object.entries(OPERATIONS_BY_BASE_PREFIX)) {
  for (const operation of operations) OPERATION_BASE_PREFIX[operation] = prefix;
}

// Per-operation pre-flight guards (Story 13.2a tier 3 / FR52). Each entry says "this
// field is mandatory when the server reports <driver> is X" — a condition set on a
// DIFFERENT operation, which n8n's displayOptions cannot see. execute() resolves it from
// the server ONLY when the field was left empty, and never blocks on a failed lookup.
interface PreflightGuard {
  field: string;
  lookupUrl: string;
  arrayPath?: string;
  matchParam?: string;
  driver: string;
  equals?: string;
  matchesRe?: string;
  message: string;
}
const PREFLIGHT_GUARDS: Record<string, readonly PreflightGuard[]> = {
  'add_signatory_to_document': [{"field":"phone","lookupUrl":"/api/v1/private/signature-requests/{signatureRequestId}","arrayPath":"documents","matchParam":"documentId","driver":"signatureType","equals":"ADVANCED","message":"This document is signed with signatureType ADVANCED, so the signatory Phone is mandatory (the signatory is authenticated by phone). Set Phone — e.g. +34600000000 — or use INTERPOSITION on the Add Document step."},{"field":"coordinates","lookupUrl":"/api/v1/private/signature-requests/{signatureRequestId}","arrayPath":"documents","matchParam":"documentId","driver":"filename","matchesRe":"\\.pdf$","message":"The document to sign is a PDF, so Coordinates are mandatory — activating the request fails without them. Set the on-page placement, e.g. [{\"x\":100,\"y\":100,\"page\":1}]."}],
 };

// GET query-parameter serialization style (Story 13.3/13.6). 'flat' spreads a
// top-level object (e.g. filter) into key=val params; 'bracket' uses qs-style
// filter[key]=val. Empty template value → default 'bracket'.
const QUERY_PARAM_STYLE: 'bracket' | 'flat' = ('flat' as string) === 'flat' ? 'flat' : 'bracket';
