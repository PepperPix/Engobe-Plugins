import { test, expect } from "@playwright/test";
import { resolve } from "node:path";

test("live ALTCHA proof is verified without sending mail", async ({ page }) => {
    test.skip(process.env.CONTACT_FORM_LIVE_TEST !== "1", "Explicit live test only");
    test.setTimeout(120_000);
    const url = "https://nanopix.github.io/contact-form-test";
    const builtSite = process.env.CONTACT_FORM_BUILT_SITE;
    await page.route(url, route => builtSite
        ? route.fulfill({ path: resolve(builtSite, "about/index.html"), contentType: "text/html; charset=utf-8" })
        : route.fulfill({
            contentType: "text/html; charset=utf-8",
            body: `<!doctype html><html lang="de"><body>
            <form data-contact-form data-contact-form-id="form-npx-site" data-contact-endpoint="https://formmail.nanopix.de" method="post">
              <label>E-Mail <input name="email"></label>
              <label>Nachricht <textarea name="message"></textarea></label>
              <altcha-widget></altcha-widget>
              <p data-contact-status role="status"></p>
              <p data-contact-uncertain hidden><label><input type="checkbox" data-contact-confirm-retry>Dublette möglich</label></p>
              <button type="submit" disabled>Senden</button>
            </form></body></html>`
        }));
    if (builtSite) {
        await page.route("https://nanopix.github.io/assets/plugins/contact-form/contact-form.js",
            route => route.fulfill({ path: resolve(builtSite, "assets/plugins/contact-form/contact-form.js"),
                contentType: "application/javascript" }));
    }
    await page.goto(url);
    if (!builtSite) await page.addScriptTag({ path: resolve("static/contact-form.js") });
    const widget = page.locator("altcha-widget");
    if (builtSite) await page.getByLabel("Name", { exact: true }).focus();
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("E-Mail", { exact: true })).toBeFocused();
    await page.keyboard.type("visitor@127.0.0.1");
    await page.keyboard.press("Tab");
    if (builtSite) {
        await expect(page.getByLabel("Betreff", { exact: true })).toBeFocused();
        await page.keyboard.press("Tab");
    }
    await expect(page.getByLabel("Nachricht", { exact: true })).toBeFocused();
    await page.keyboard.type("ALTCHA keyboard compatibility test");
    await page.keyboard.press("Tab");
    await expect(widget.getByRole("checkbox")).toBeFocused();
    await page.keyboard.press("Space");
    await expect.poll(() => widget.evaluate(element => element.getState?.()), { timeout: 90_000 }).toBe("verified");
    const submit = page.locator("form[data-contact-form]").getByRole("button", { name: /senden/i });
    for (let tab = 0; tab < 4 && !(await submit.evaluate(element => element.matches(":focus"))); tab++) {
        await page.keyboard.press("Tab");
    }
    await expect(submit).toBeFocused();
    const responsePromise = page.waitForResponse(response => response.url().endsWith("/v1/forms/form-npx-site/submissions"));
    await page.keyboard.press("Enter");
    const response = await responsePromise;
    expect(response.status()).toBe(400);
    expect((await response.json()).code).toBe("email_domain_unroutable");
    await expect(page.getByRole("status")).toContainText("prüfe deine Eingaben");
});
