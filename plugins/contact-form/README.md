# Engobe contact form

The plugin supplies a browser submission controller and locally bundled ALTCHA widget for a
separately operated form service. Nanopix hosting is currently available; another backend may be
used if it implements the same challenge and submission contract. No SMTP credentials belong in
the site. This package has not yet been published.

## Installation and standard form

After publication, install `Engobe.Plugin.ContactForm` with `engobe plugin add`. Enable
`contact-form` for the relevant collection in `site.yaml` and ensure its layout renders
`{{ slot 'body_end' }}`. For example:

```yaml
collections:
  pages:
    directory: content/pages
    plugins:
      contact-form:
        enabled: true
plugins:
  contact-form:
    priority: 10
```

In the page Markdown, use `{% contact_form "your-public-form-id" %}`. An optional second
argument overrides the service base URL:

```text
{% contact_form "your-public-form-id" "https://form-service.example" %}
```

The default base URL is `https://formmail.nanopix.de`. Form IDs are public routing keys, not
credentials. The service operator must register the website's exact origin and the form's owner
recipients in the protected service configuration. The visitor cannot choose recipients.

## Custom HTML and CSS

Instead of the shortcode, a site can supply its own HTML while the same plugin script handles
submission. The page must include a single `altcha-widget`, status element, retry-warning
container, confirmation checkbox and initially disabled submit button per form:

```html
<form data-contact-form data-contact-form-id="your-public-form-id"
      data-contact-endpoint="https://formmail.nanopix.de" method="post">
 <fieldset data-contact-fields disabled>
  <legend>Kontaktformular</legend>
  <label>E-Mail <input name="email" type="text" inputmode="email" autocomplete="email" required></label>
  <label>Nachricht <textarea name="message" required></textarea></label>
  <altcha-widget></altcha-widget>
  <p data-contact-status role="status" aria-live="polite"></p>
  <p data-contact-uncertain hidden>
    <label><input type="checkbox" data-contact-confirm-retry>
      Die Nachricht könnte bereits angenommen worden sein; beim erneuten Senden kann eine Dublette entstehen.
    </label>
  </p>
  <button type="submit" disabled>Nachricht senden</button>
 </fieldset>
  <noscript>Zum Senden muss JavaScript aktiviert sein.</noscript>
</form>
```

Optional text inputs or textareas named `name` and `subject` are supported. Fields must be unique,
enabled, labelled, and not nested in another form. The site controls layout and styling; do not
hide the challenge, status or duplicate-warning controls. The ALTCHA widget has its own styling
and supports its documented CSS customization options. Each form maintains separate state.

Only `name`, `email`, `subject`, `message` and the generated challenge proof are sent. The plugin
fails closed when another named form control is present, rather than silently dropping its value.
To explicitly mark a control as **not submitted**, use `data-contact-ignore`; never put required
visitor information there. Native constraints on these controls are still validated. Additional
message fields and attachments are not supported by the
current backend. The plugin sets field limits, requires email and message, and enforces the 16 KiB
UTF-8 JSON limit. The service remains authoritative for email syntax, DNS and all abuse controls.

Keep the fieldset and submit button disabled in the initial markup: the script enables them only
after successful initialization. With JavaScript disabled or assets unavailable, use another contact method. A site
using CSP must allow its own plugin script, connections to the configured endpoint and the
locally bundled widget's styles/workers; verify the exact policy in the target browsers.

## Results, privacy and operations

ALTCHA is served from the site and contacts the configured backend for a proof-of-work challenge;
the ten-minute proof expires and cannot be reused. No third-party CAPTCHA service or server secret
is used by the plugin. The visitor's email is provided to the service as the reply address.

`202` means mailcow accepted the message, not that it was delivered. The plugin does not retry
automatically. If an outcome is uncertain, it warns about possible duplicates and requires an
explicit checkbox confirmation before a manual retry. Rate limits respect `Retry-After`.

Before public use, the service operator must configure approved owner recipients, test abuse
limits and alerting, and verify independent form/tenant shutdown. CORS and public form IDs are not
authentication. A separate SMTP egress is not required.

## Building and testing

From this directory, install the pinned dependencies with `pnpm install --frozen-lockfile
--ignore-scripts`, run `node build.mjs`, then `node node_modules/@playwright/test/cli.js test`.
Install the Playwright Chromium runtime if missing. The build creates the ignored `static/` bundle
and copies the ALTCHA MIT license into the package. Run the build before packing. The live test is
opt-in and uses an unrouteable IP-literal address so the service cannot send mail:
`CONTACT_FORM_LIVE_TEST=1 node node_modules/@playwright/test/cli.js test tests/live.spec.js`.

The independent Semantic Release configuration uses `contact-form-v<version>` tags and the
`contact-form` commit scope. Its workflow builds and tests the assets before creating the NuGet
package. Releases remain subject to the repository's `RELEASE_ENABLED` gate and independent
review.
