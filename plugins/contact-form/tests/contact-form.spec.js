import { test, expect } from "@playwright/test";
import { resolve } from "node:path";

const bundle = resolve("static/contact-form.js");
const site = "https://nanopix.github.io/contact-form-test";

async function openForm(page, endpoint = "https://formmail.nanopix.de") {
    await page.route(site, route => route.fulfill({
        contentType: "text/html; charset=utf-8",
        body: `<!doctype html><html lang="de"><body>
            <form data-contact-form data-contact-form-id="form-npx-site" data-contact-endpoint="${endpoint}" method="post">
              <label>E-Mail <input name="email"></label>
              <label>Nachricht <textarea name="message"></textarea></label>
              <input name="recipient" value="ignored@example.invalid" data-contact-ignore>
              <altcha-widget></altcha-widget>
              <p data-contact-status role="status"></p>
              <p data-contact-uncertain hidden><label><input type="checkbox" data-contact-confirm-retry>Dublette möglich</label></p>
              <button type="submit" disabled>Senden</button>
            </form></body></html>`
    }));
    await page.goto(site);
    await page.addScriptTag({ path: bundle });
    await expect(page.getByRole("button", { name: "Senden" })).toBeEnabled();
}

async function fillForm(page) {
    await page.getByLabel("E-Mail").fill("visitor@example.invalid");
    await page.getByLabel("Nachricht").fill("Browser test");
}

async function fakeProof(page) {
    await page.locator("altcha-widget").evaluate(widget =>
        widget.dispatchEvent(new CustomEvent("verified", { detail: { payload: "test-proof" } })));
}

test("sends only contract fields and displays confirmed acceptance", async ({ page }) => {
    let payload;
    await page.route("**/v1/forms/*/submissions", async route => {
        payload = route.request().postDataJSON();
        await route.fulfill({ status: 202, contentType: "application/json", body: '{"code":"accepted_by_mailcow"}' });
    });
    await openForm(page);
    await fillForm(page);
    await fakeProof(page);
    await page.getByRole("button", { name: "Senden" }).click();
    await expect(page.getByRole("status")).toContainText("zur Zustellung angenommen");
    expect(payload).toEqual({ email: "visitor@example.invalid", message: "Browser test", challengeToken: "test-proof" });
});

test("requires proof before sending", async ({ page }) => {
    let requests = 0;
    await page.route("**/v1/forms/*/submissions", async route => {
        requests++;
        await route.abort();
    });
    await openForm(page);
    await fillForm(page);
    await page.getByRole("button", { name: "Senden" }).click();
    await expect(page.getByRole("status")).toContainText("Sicherheitsprüfung");
    expect(requests).toBe(0);
});

test("warns before any retry after an uncertain network failure", async ({ page }) => {
    let requests = 0;
    await page.route("**/v1/forms/*/submissions", async route => {
        requests++;
        await route.abort();
    });
    await openForm(page);
    await fillForm(page);
    await fakeProof(page);
    await page.getByRole("button", { name: "Senden" }).click();
    await expect(page.getByText("Dublette möglich")).toBeVisible();
    await fakeProof(page);
    await page.getByRole("button", { name: "Senden" }).click();
    await expect(page.getByRole("status")).toContainText("bestätige");
    expect(requests).toBe(1);
    await page.getByRole("checkbox", { name: "Dublette möglich" }).check();
    await page.getByRole("button", { name: "Senden" }).click();
    await expect.poll(() => requests).toBe(2);
});

test("honors Retry-After and does not automatically retry", async ({ page }) => {
    let requests = 0;
    await page.route("**/v1/forms/*/submissions", async route => {
        requests++;
        await route.fulfill({ status: 429, headers: {
            "Retry-After": "60",
            "Access-Control-Allow-Origin": "https://nanopix.github.io",
            "Access-Control-Expose-Headers": "Retry-After"
        } });
    });
    await openForm(page);
    await fillForm(page);
    await fakeProof(page);
    await page.getByRole("button", { name: "Senden" }).click();
    await expect(page.getByRole("status")).toContainText("Zu viele Anfragen");
    await fakeProof(page);
    await page.getByRole("button", { name: "Senden" }).click();
    await expect(page.getByRole("status")).toContainText("Bitte warte");
    expect(requests).toBe(1);
});

test("shows 503 as temporary and retryable without a duplicate warning", async ({ page }) => {
    let requests = 0;
    await page.route("**/v1/forms/*/submissions", async route => {
        requests++;
        await route.fulfill({ status: 503 });
    });
    await openForm(page);
    await fillForm(page);
    await fakeProof(page);
    await page.getByRole("button", { name: "Senden" }).click();
    await expect(page.getByRole("status")).toContainText("vorübergehend nicht verfügbar");
    await expect(page.getByText("Dublette möglich")).toBeHidden();

    await fakeProof(page);
    await page.getByRole("button", { name: "Senden" }).click();
    await expect.poll(() => requests).toBe(2);
    await expect(page.getByText("Dublette möglich")).toBeHidden();
});

test("keeps the duplicate warning for an ambiguous 504 response", async ({ page }) => {
    await page.route("**/v1/forms/*/submissions", route => route.fulfill({ status: 504 }));
    await openForm(page);
    await fillForm(page);
    await fakeProof(page);
    await page.getByRole("button", { name: "Senden" }).click();
    await expect(page.getByRole("status")).toContainText("Annahme konnte nicht bestätigt werden");
    await expect(page.getByText("Dublette möglich")).toBeVisible();
});

test("keeps an earlier duplicate warning when a confirmed retry gets 503", async ({ page }) => {
    let requests = 0;
    await page.route("**/v1/forms/*/submissions", async route => {
        requests++;
        await route.fulfill({ status: requests === 1 ? 504 : 503 });
    });
    await openForm(page);
    await fillForm(page);
    await fakeProof(page);
    await page.getByRole("button", { name: "Senden" }).click();
    await expect(page.getByText("Dublette möglich")).toBeVisible();

    await page.getByRole("checkbox", { name: "Dublette möglich" }).check();
    await fakeProof(page);
    await page.getByRole("button", { name: "Senden" }).click();
    await expect(page.getByRole("status")).toContainText("vorübergehend nicht verfügbar");
    await expect(page.getByText("Dublette möglich")).toBeVisible();
    expect(requests).toBe(2);
});

test("refuses unsupported fields instead of silently losing them", async ({ page }) => {
    await openForm(page);
    await page.locator("form").evaluate(form => {
        const field = document.createElement("input");
        field.name = "telephone";
        form.append(field);
    });
    await fillForm(page);
    await fakeProof(page);
    await page.getByRole("button", { name: "Senden" }).click();
    await expect(page.getByRole("status")).toContainText("nicht verfügbar");
    await expect(page.getByRole("button", { name: "Senden" })).toBeDisabled();
});

test("does not submit an oversized UTF-8 request", async ({ page }) => {
    let requests = 0;
    await page.route("**/v1/forms/*/submissions", async route => {
        requests++;
        await route.abort();
    });
    await openForm(page);
    await page.getByLabel("E-Mail").fill("visitor@example.invalid");
    await page.getByLabel("Nachricht").fill("\u0001".repeat(5000));
    await fakeProof(page);
    await page.getByRole("button", { name: "Senden" }).click();
    await expect(page.getByRole("status")).toContainText("zu groß");
    expect(requests).toBe(0);
});

test("respects required website controls that are not submitted", async ({ page }) => {
    let requests = 0;
    await page.route("**/v1/forms/*/submissions", async route => {
        requests++;
        await route.fulfill({ status: 202 });
    });
    await openForm(page);
    await page.locator("form").evaluate(form => {
        const consent = document.createElement("input");
        consent.type = "checkbox";
        consent.name = "consent";
        consent.required = true;
        consent.setAttribute("data-contact-ignore", "");
        form.append(consent);
    });
    await fillForm(page);
    await fakeProof(page);
    await page.getByRole("button", { name: "Senden" }).click();
    expect(requests).toBe(0);
    await page.locator('[name="consent"]').check();
    await page.getByRole("button", { name: "Senden" }).click();
    await expect.poll(() => requests).toBe(1);
});

test("requires a fresh challenge after rejection", async ({ page }) => {
    let requests = 0;
    await page.route("**/v1/forms/*/submissions", async route => {
        requests++;
        await route.fulfill({ status: 422 });
    });
    await openForm(page);
    await fillForm(page);
    await fakeProof(page);
    await page.getByRole("button", { name: "Senden" }).click();
    await expect(page.getByRole("status")).toContainText("abgelaufen");
    await page.getByRole("button", { name: "Senden" }).click();
    await expect(page.getByRole("status")).toContainText("schließe zuerst");
    expect(requests).toBe(1);
});
