# Tasks

## Pilot scope (2026-12-15)

Go-live target is the pilot `www.nanopix.de` with a single tenant, then observation in
practice. The plugin is published to NuGet for the pilot. The real browser send from the pilot
site and its privacy notice are owned by `nanopix.github.io`; findings come back here.

- [x] P.1 Verify how `503` responses are presented: service-side temporary failures before
  SMTP handoff show a retryable temporary error, ambiguous outcomes keep the duplicate warning.
  `503` now shows a temporary service error without a new duplicate warning; `504` remains
  ambiguous, and a prior ambiguous attempt keeps its warning even if a confirmed retry gets 503.
  Browser regression tests cover these outcomes.
- [ ] P.2 Basic keyboard and screen-reader check of the form, challenge and status messages
  (Chromium, VoiceOver); fix go-live-blocking findings. Chromium keyboard navigation through
  email, message, the live ALTCHA checkbox and submit was exercised; the live request reached the
  service but returned the expected IP rate limit (`429`) before the previous test's expected DNS
  rejection. The browser test uses accessible names/roles for the controls and the status region
  is `role="status"`. A real VoiceOver pass remains outstanding.
- [x] P.3 Independent review before release (3.2). The separate pilot review found no plugin
  go-live blocker; its finding on 503 presentation is addressed by P.1.
- [ ] P.4 Publish `Engobe.Plugin.ContactForm` via the per-plugin release workflow (1.6) and
  verify installation from the published package on a clean test site (2.3). The current package
  packs locally as version `0.1.0`; publication and clean-site installation from NuGet remain open.

OpenSpec validation fixes for this change (missing scenarios) are deferred to
`harden-form-service-post-pilot` in `nanopix/SMTP-Smarthosting`.

## 1. Product and service contract

- [x] 1.1 Agree with the service project on `POST /v1/forms/{formId}/submissions`, required `email`/`message`, optional `name`/`subject`, size limits, server-side email syntax/DNS routeability check (including its 400/503 behavior), owner recipient, visitor email as `Reply-To`, challenge token, fixed HTTP status/error mapping, CORS response behavior and mailcow-acceptance semantics; keep both OpenSpec changes aligned.
- [x] 1.2 Decide premium package licensing, distribution, entitlement and supported Engobe versions; document the decisions.
- [x] 1.3 Agree on a threat model covering owner-mailbox spam floods, recipient manipulation/open relay, cross-tenant delivery, challenge bypass/distributed bots, spoofed sender/Reply-To, request exhaustion and privacy; document that the server owner's protected configuration is the sole recipient authorization, alongside layered server-side limits, alerting, independent form/tenant shutdown and tenant isolation.
- [ ] 1.4 Implement the selected ALTCHA Open Source integration: deliver the widget locally, document accessibility and privacy behavior, enforce the 10-minute token lifetime and replay behavior, and provide user-facing errors and the timeout/duplicate-submission message. A manual resend after an ambiguous timeout requires an explicit duplicate warning and visitor action. No separate PoW PoC acceptance gate is required; normal integration and functional tests remain required. Apply the agreed field limits (100/254/150/5,000 characters, 16 KiB request body) in the client and validate them against service responses. Revisit the challenge architecture jointly if significant abuse or usability issues emerge. The locally bundled ALTCHA widget successfully completed a real live challenge; the service verified the proof and rejected the deliberately unrouteable test address before SMTP. The plugin now presents service `503` as a retryable temporary failure, while `504` retains the duplicate warning. Further accessibility and end-to-end failure testing remains open. Remaining full accessibility audit, Firefox/WebKit coverage and further service failure cases moved to `harden-form-service-post-pilot` in `nanopix/SMTP-Smarthosting` (pilot scope 2026-12-15).
- [ ] 1.5 Pilot: satisfied by the service pilot tasks P.2 (Uptime Kuma alert) and P.3 (form shutdown drill); fuller abuse-limit tests and alert rules follow in `harden-form-service-post-pilot`. Gate public production use on owner recipients entered by the server owner in protected server configuration, tested abuse limits and alerting, and an independent form/tenant shutdown. A dedicated isolated SMTP egress is not required; document that CORS, a challenge and public IDs alone do not prevent abuse.
- [ ] 1.6 Verify the plugin package uses Apache-2.0 metadata and the existing per-plugin NuGet semantic-release convention; publish it as `Engobe.Plugin.ContactForm` and support the current Engobe major. The package metadata, independent `contact-form` release workflow and tag format are configured; local installation and rendering were tested with Engobe 2.0.0. Publication and independent review remain open.
- [x] 1.7 Treat the configured public `formId` as a routing key only; do not add license, entitlement, or authentication checks to the plugin.
- [x] 1.8 Package the plugin's manifest, shortcode, slots and static assets in the NuGet content layout; verify install and rendering through the supported Engobe plugin command. A locally packed NuGet package was installed from a local feed and rendered in a clean Engobe 2.0.0 site.
- [x] 1.9 Configure a per-form Origin allowlist only for CORS response headers; do not reject/authorize requests based on `Origin`, and do not treat it as authentication. Service middleware and tests enforce the per-form browser policy; configured and foreign origins were also checked in a browser against the live service.
- [x] 1.10 Describe Nanopix hosting as the current prerequisite in the NuGet metadata while making clear that another backend can be used if someone provides it.

## 2. Implementation

- [ ] 2.1 Implement the fixed-field form, locally delivered ALTCHA challenge flow and accessible success/error states; require email and message, keep name and subject optional, and test keyboard use, validation, rejection, rate limiting, unavailable service and ambiguous timeout with no automatic retry and an explicit manual-resend warning. The headless markup contract and optional standard shortcode are implemented; browser tests cover acceptance, missing/rejected challenges, rate limiting, network failure, explicit retry confirmation, unsupported fields, size limits and site-owned constraints. P.1 now distinguishes retryable `503` from ambiguous `504`; keyboard navigation through the live challenge was exercised in Chromium. A real VoiceOver check and further accessibility/service failure cases remain open. Remaining full accessibility audit, Firefox/WebKit coverage and further service failure cases moved to `harden-form-service-post-pilot` in `nanopix/SMTP-Smarthosting` (pilot scope 2026-12-15).
- [x] 2.2 Package the plugin independently; inspect the package file selection and verify that no planning files or secrets are included.
- [ ] 2.3 Document installation, public configuration, challenge privacy, acceptance semantics, fixed owner-recipient behavior and abuse-control go-live prerequisites; verify the documented steps against a clean test site. Documentation exists and a local-feed installation and render were verified with Engobe 2.0.0; installation from the published package remains open.

## 3. Integration

- [x] 3.1 **Moved to `harden-form-service-post-pilot` in `nanopix/SMTP-Smarthosting`; the real browser send from the pilot site is owned by `nanopix.github.io` (pilot scope 2026-12-15). State until then:** Test the agreed service contract against an isolated test endpoint, including challenge validation, tenant isolation, rejection, rate limiting, unavailable service and ambiguous outcome. Browser tests use intercepted submission responses; a separate opt-in test verified an actual ALTCHA proof against the live service without sending mail. A later repeat hit the production IP rate limit (`429`) and was not retried. Isolated multi-tenant and SMTP integration remain open.
- [x] 3.2 Complete an independent review before releasing; do not publish packages as a validation step. The separate pilot review was completed before the release candidate; the review's service-503 UX finding is covered by P.1.
