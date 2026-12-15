# Proposal

## Why

Static Engobe sites need a usable contact form without embedding mail credentials or operating a form handler in the static site itself. The nanopix website requires this capability before production launch.

## What Changes

- Propose a reusable, accessible contact-form content plugin for a separately operated form endpoint.
- Define the browser/server contract together with the SMTP Smarthosting service project: required `email` and `message`, optional `name` and `subject`, a non-secret form identifier, server-verified abuse control, explicit acceptance/failure feedback, and no claim of final delivery.
- Require the service to deliver only to website-owner recipients entered by the server owner in protected server configuration and to enforce tested abuse limits and independent form/tenant shutdown before public production use; a dedicated isolated SMTP egress is not required. The plugin must not imply that CORS or a public identifier authenticates a visitor.
- Distribute the open-source plugin as `Engobe.Plugin.ContactForm` through NuGet, following the existing EmailProtect per-plugin semantic-release convention and its Apache-2.0 license; require no runtime entitlement check and target the current Engobe major version.
- The plugin may be offered as a premium Engobe feature, but its NuGet package is open source and performs no runtime entitlement check. Payment and billing are outside this change.
- Do not embed SMTP credentials or rely on a browser-visible key as a secret.

## Capabilities

### New Capabilities

- `contact-form`: Render and submit an accessible contact form using a separately operated endpoint.

### Modified Capabilities

None.

## Impact

- Affected plugin: `contact-form`; package: `Engobe.Plugin.ContactForm`. The change is planned on `feature/add-premium-contact-form`.
- The SMTP Smarthosting service owns server-side tenant mapping, security, mail delivery and deployment; it is not implemented in this change.
- No package publication, payment implementation, mail server, customer onboarding or site-specific production launch is included in this proposal.
- Public identifiers cannot authenticate a browser as a trusted customer. The authentication, abuse-prevention and endpoint contract require a joint design before implementation.
