# Spec Delta

## Purpose

Provide a reusable contact form for an Engobe site using an independently operated submission service.

## ADDED Requirements

### Requirement: Accessible form rendering
The plugin SHALL render a contact form with labelled fields and keyboard-accessible controls.

#### Scenario: Keyboard use
- **WHEN** a visitor navigates the form with a keyboard
- **THEN** each field and the submit control is reachable with visible focus.

### Requirement: Submission result
The form SHALL submit to the configured endpoint and communicate acceptance or failure without claiming successful delivery. Acceptance SHALL mean that mailcow accepted the SMTP submission; it SHALL NOT imply downstream mail delivery or final recipient delivery.

#### Scenario: Endpoint rejects a submission
- **WHEN** the endpoint rejects or cannot process a submission
- **THEN** the visitor sees an error and the form does not claim success.

#### Scenario: Endpoint accepts a submission
- **WHEN** the endpoint confirms acceptance under the agreed contract
- **THEN** the visitor sees confirmation that mailcow accepted the submission, without a promise of downstream mail delivery. mailcow may manage downstream queuing and delivery attempts.

### Requirement: Agreed service request contract
The plugin SHALL submit required `email` and `message` fields and optional `name` and `subject` fields to `POST /v1/forms/{formId}/submissions` as JSON. It SHALL validate the required fields before submission and SHALL NOT send caller-controlled recipient, sender, SMTP, arbitrary header, or attachment data.

The plugin SHALL enforce the service limits before submission: `name` 100 characters, `email` 254 characters, `subject` 150 characters, `message` 5,000 characters, and a 16 KiB UTF-8 JSON request body. The service remains authoritative and SHALL reject requests exceeding these limits.

The service SHALL perform the authoritative syntax and domain-mail-routing check for `email`; the plugin SHALL NOT perform DNS or mailbox probes in the browser or imply that a syntactically accepted address is verified or belongs to the visitor.

#### Scenario: Valid contact submission
- **WHEN** a visitor submits the configured contact form
- **THEN** the plugin sends `email`, `message` and the required anti-abuse challenge token, including `name` and `subject` only when provided.

#### Scenario: Required contact fields are missing
- **WHEN** a visitor omits `email` or `message`
- **THEN** the plugin prevents submission and identifies the missing required field accessibly.

#### Scenario: Public form identifier
- **WHEN** the generated site exposes its configured `formId`
- **THEN** the plugin treats it as a public identifier and does not present it as a secret or authentication credential.

### Requirement: Website-owner recipient binding
The plugin SHALL NOT let a visitor select or submit a recipient. The service SHALL deliver only to the website-owner recipient entered by the server owner in the protected server configuration for that form. That protected configuration entry SHALL be the service's sole recipient authorization; the existing server access SHALL be the trust boundary for configuration changes in the MVP, with no separate approval, review or audit trail. The service SHALL NOT apply a second recipient-address/domain allowlist or perform mailbox verification. SMTP acceptance by mailcow does not prove recipient ownership or mailbox existence. The visitor's validated email address SHALL be sent as `Reply-To`; it SHALL NOT be used as the SMTP `From` or envelope sender.

#### Scenario: Visitor submits a contact address
- **WHEN** a visitor provides their email address in the contact form
- **THEN** the plugin sends it only in the agreed contact-field contract; the service uses it as `Reply-To` while keeping the recipient and `From` controlled.

#### Scenario: Visitor attempts to choose a recipient
- **WHEN** a visitor or browser client adds `to`, `cc`, or `bcc` fields
- **THEN** the plugin does not generate or use those fields and the service still routes only to its configured website-owner recipient.

### Requirement: Challenge-aware submission
The plugin SHALL obtain and submit the agreed challenge proof for public form submissions, without embedding a server-side verification secret.

#### Scenario: Challenge is missing or rejected
- **WHEN** no valid challenge proof is available or the service rejects it
- **THEN** the plugin does not report success and presents an actionable, accessible error state.

### Requirement: No automatic retry after ambiguous outcome
The plugin SHALL NOT automatically retry a submission when a timeout leaves it unknown whether the service or mailcow accepted the message. If the plugin offers manual resubmission, it SHALL first warn that mailcow may already have accepted the message and require an explicit visitor action to continue.

#### Scenario: Submission times out
- **WHEN** the request times out without a definitive service response
- **THEN** the visitor is told that acceptance by mailcow could not be confirmed; the plugin does not automatically resubmit, and any manual resubmission requires an explicit duplicate warning and visitor action.

### Requirement: No embedded mail credentials
The generated site SHALL NOT contain SMTP credentials or a secret used to authenticate to the mail server.

#### Scenario: Public site inspection
- **WHEN** a visitor inspects generated HTML and JavaScript
- **THEN** no SMTP password or server-side secret is present.

### Requirement: Production abuse-control prerequisite
The plugin documentation SHALL state that public production use depends on website-owner recipients entered by the server owner in the protected server configuration, effective server-side abuse limits, alerting, and an independent form/tenant shutdown. A dedicated isolated SMTP egress SHALL NOT be a prerequisite. mailcow may deliver directly or use a known approved mailhost; delivery behavior after SMTP acceptance is outside the plugin and form-service scope.

#### Scenario: Recipient or abuse controls are not ready
- **WHEN** no recipient is explicitly approved in the protected configuration, abuse limits are not configured/tested, or the form/tenant shutdown is unavailable
- **THEN** the plugin is not enabled for public production use.

### Requirement: NuGet distribution and compatibility
The plugin SHALL be published as the independently versioned `Engobe.Plugin.ContactForm` NuGet package using the existing per-plugin semantic-release convention. It SHALL be open source under Apache-2.0 and support the current Engobe major version. The plugin SHALL NOT require or perform a runtime entitlement check; the service SHALL resolve the configured public `formId` to its server-side form, tenant, and owner-recipient configuration.

### Requirement: CORS is browser interoperability only
The plugin and service SHALL use a per-form Origin allowlist only to set `Access-Control-Allow-Origin` for browser interoperability. The service SHALL NOT treat `Origin` as authentication or reject direct submissions solely because an `Origin` header is absent or forged; server-side challenge, rate limits and fixed recipient routing remain mandatory.

### Requirement: Map service outcomes to safe user feedback
The plugin SHALL present a success state only for `202 Accepted`. It SHALL map `400`, `413`, `404`, `422`, and `429` to safe, actionable user messages; for `429`, it SHALL respect the `Retry-After` response. It SHALL show a temporary service error for `503` and an explicitly uncertain outcome for `504`. It SHALL NOT automatically retry a `503` or `504` submission because mailcow may have accepted the message before the failure.

### Requirement: Independent plugin package
The plugin SHALL have an independently versioned package with an explicit file selection that excludes repository planning files.

#### Scenario: Package inspection
- **WHEN** the plugin package is built
- **THEN** it contains the files required to render the form and does not include repository-root planning files.
