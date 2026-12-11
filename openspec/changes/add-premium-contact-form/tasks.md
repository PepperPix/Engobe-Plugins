# Tasks

## 1. Product and service contract

- [x] 1.1 Agree with the service project on `POST /v1/forms/{formId}/submissions`, required `email`/`message`, optional `name`/`subject`, size limits, server-side email syntax/DNS routeability check (including its 400/503 behavior), owner recipient, visitor email as `Reply-To`, challenge token, fixed HTTP status/error mapping, CORS response behavior and mailcow-acceptance semantics; keep both OpenSpec changes aligned.
- [x] 1.2 Decide premium package licensing, distribution, entitlement and supported Engobe versions; document the decisions.
- [x] 1.3 Agree on a threat model covering owner-mailbox spam floods, recipient manipulation/open relay, cross-tenant delivery, challenge bypass/distributed bots, spoofed sender/Reply-To, request exhaustion and privacy; document that the server owner's protected configuration is the sole recipient authorization, alongside layered server-side limits, alerting, independent form/tenant shutdown and tenant isolation.
- [ ] 1.4 Implement the selected ALTCHA Open Source integration: deliver the widget locally, document accessibility and privacy behavior, enforce the 10-minute token lifetime and replay behavior, and provide user-facing errors and the timeout/duplicate-submission message. A manual resend after an ambiguous timeout requires an explicit duplicate warning and visitor action. No separate PoW PoC acceptance gate is required; normal integration and functional tests remain required. Apply the agreed field limits (100/254/150/5,000 characters, 16 KiB request body) in the client and validate them against service responses. Revisit the challenge architecture jointly if significant abuse or usability issues emerge.
- [ ] 1.5 Gate public production use on owner recipients entered by the server owner in protected server configuration, tested abuse limits and alerting, and an independent form/tenant shutdown. A dedicated isolated SMTP egress is not required; document that CORS, a challenge and public IDs alone do not prevent abuse.
- [ ] 1.6 Verify the plugin package uses Apache-2.0 metadata and the existing per-plugin NuGet semantic-release convention; publish it as `Engobe.Plugin.ContactForm` and support the current Engobe major.
- [ ] 1.7 Treat the configured public `formId` as a routing key only; do not add license, entitlement, or authentication checks to the plugin.
- [ ] 1.8 Package the plugin's manifest, shortcode, slots and static assets in the NuGet content layout; verify install and rendering through the supported Engobe plugin command.
- [ ] 1.9 Configure a per-form Origin allowlist only for CORS response headers; do not reject/authorize requests based on `Origin`, and do not treat it as authentication.
- [ ] 1.10 Describe Nanopix hosting as the current prerequisite in the NuGet metadata while making clear that another backend can be used if someone provides it.

## 2. Implementation

- [ ] 2.1 Implement the fixed-field form, locally delivered ALTCHA challenge flow and accessible success/error states; require email and message, keep name and subject optional, and test keyboard use, validation, rejection, rate limiting, unavailable service and ambiguous timeout with no automatic retry and an explicit manual-resend warning.
- [ ] 2.2 Package the plugin independently; inspect the package file selection and verify that no planning files or secrets are included.
- [ ] 2.3 Document installation, public configuration, challenge privacy, acceptance semantics, fixed owner-recipient behavior and abuse-control go-live prerequisites; verify the documented steps against a clean test site.

## 3. Integration

- [ ] 3.1 Test the agreed service contract against an isolated test endpoint, including challenge validation, tenant isolation, rejection, rate limiting, unavailable service and ambiguous outcome.
- [ ] 3.2 Complete an independent review before releasing; do not publish packages as a validation step.
