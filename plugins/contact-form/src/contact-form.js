import "altcha/i18n";

const limits = { name: 100, email: 254, subject: 150, message: 5000 };
const maxBodyBytes = 16 * 1024;
const requestTimeoutMs = 150_000;

function initialize(form) {
    form.addEventListener("submit", event => event.preventDefault());
    const status = form.querySelector("[data-contact-status]");
    const warning = form.querySelector("[data-contact-uncertain]");
    const confirmRetry = form.querySelector("[data-contact-confirm-retry]");
    const widget = form.querySelector("altcha-widget");
    const button = form.querySelector('button[type="submit"]');
    let token = "";
    let pending = false;
    let uncertain = false;
    let retryAfter = 0;

    function show(message) {
        if (status) status.textContent = message;
        else console.error("Contact form:", message);
    }

    function failConfiguration() {
        if (button) button.disabled = true;
        form.querySelectorAll("fieldset[data-contact-fields]").forEach(fieldset => { fieldset.disabled = true; });
        show("Das Kontaktformular ist nicht verfügbar. Bitte nutze eine andere Kontaktmöglichkeit.");
        console.error("Contact form: invalid markup or configuration.");
    }

    let endpoint;
    const id = form.dataset.contactFormId;
    try {
        endpoint = new URL(form.dataset.contactEndpoint);
        if ((endpoint.protocol !== "https:" &&
            !(endpoint.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(endpoint.hostname))) ||
            endpoint.username || endpoint.password || endpoint.search || endpoint.hash ||
            !id || id.length > 80 || !/^[a-zA-Z0-9_-]+$/.test(id)) {
            throw new Error("Invalid endpoint or form ID.");
        }
    } catch (error) {
        failConfiguration();
        return;
    }

    const fields = {};
    for (const name of Object.keys(limits)) {
        const matches = form.querySelectorAll(`[name="${name}"]`);
        if (matches.length > 1 || (["email", "message"].includes(name) && matches.length !== 1)) {
            failConfiguration();
            return;
        }
        const field = matches[0];
        if (field && (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) ||
            field.disabled || (field instanceof HTMLInputElement && !["text", "email"].includes(field.type)))) {
            failConfiguration();
            return;
        }
        if (field) {
            fields[name] = field;
            field.maxLength = limits[name];
            if (name === "email" || name === "message") field.required = true;
        }
    }
    if (!status || !warning || !(confirmRetry instanceof HTMLInputElement) ||
        confirmRetry.type !== "checkbox" || !widget || !button) {
        failConfiguration();
        return;
    }
    function hasUnsupportedFields() {
        return Array.from(form.elements).some(element => element.name &&
            !Object.hasOwn(limits, element.name) && element.name !== "altcha" &&
            !element.hasAttribute("data-contact-ignore"));
    }
    if (hasUnsupportedFields()) {
        failConfiguration();
        return;
    }

    form.noValidate = true;
    const root = endpoint.href.replace(/\/?$/, "/");
    widget.setAttribute("challenge", new URL("v1/altcha/challenge", root).href);
    widget.setAttribute("name", "altcha");
    widget.setAttribute("auto", "off");
    widget.addEventListener("statechange", event => {
        token = event.detail?.state === "verified" ? event.detail.payload || "" : "";
    });
    widget.addEventListener("verified", event => { token = event.detail?.payload || ""; });
    widget.addEventListener("expired", () => { token = ""; });
    form.querySelectorAll("fieldset[data-contact-fields]").forEach(fieldset => { fieldset.disabled = false; });
    button.disabled = false;

    form.addEventListener("submit", async event => {
        event.preventDefault();
        if (pending) return;
        if (hasUnsupportedFields()) {
            failConfiguration();
            return;
        }
        if (Date.now() < retryAfter) {
            show("Bitte warte, bevor du es erneut versuchst.");
            return;
        }
        if (uncertain && !confirmRetry.checked) {
            show("Bitte bestätige zuerst den Hinweis auf eine mögliche Dublette.");
            confirmRetry.focus();
            return;
        }
        for (const [name, field] of Object.entries(fields)) {
            if ((name === "email" || name === "message") && !field.value.trim()) {
                show("Bitte fülle die Pflichtfelder aus.");
                field.focus();
                return;
            }
            if (field.value.length > limits[name]) {
                show("Ein Feld überschreitet die zulässige Länge.");
                field.focus();
                return;
            }
        }
        if (Array.from(form.querySelectorAll("input, textarea, select"))
            .some(field => !field.closest("altcha-widget") && !field.reportValidity())) return;
        if (!token) {
            show("Bitte schließe zuerst die Sicherheitsprüfung ab.");
            widget.shadowRoot?.querySelector("input, button")?.focus();
            return;
        }

        const payload = {
            email: fields.email.value,
            message: fields.message.value,
            challengeToken: token
        };
        if (fields.name?.value.trim()) payload.name = fields.name.value;
        if (fields.subject?.value.trim()) payload.subject = fields.subject.value;
        const body = JSON.stringify(payload);
        if (new TextEncoder().encode(body).length > maxBodyBytes) {
            show("Die Nachricht ist zu groß. Bitte kürze deine Eingaben.");
            return;
        }

        pending = true;
        button.disabled = true;
        show("Nachricht wird gesendet …");
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), requestTimeoutMs);
        let response;
        try {
            response = await fetch(new URL(`v1/forms/${encodeURIComponent(id)}/submissions`, root), {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body,
                credentials: "omit",
                signal: controller.signal
            });
        } catch (error) {
            uncertain = true;
            show("Die Annahme konnte nicht bestätigt werden. Die Nachricht könnte bereits angenommen worden sein.");
        } finally {
            clearTimeout(timer);
            token = "";
            if (typeof widget.reset === "function") widget.reset();
            pending = false;
            button.disabled = false;
        }

        if (response) {
            if (response.status === 202) {
                uncertain = false;
                form.reset();
                show("Die Nachricht wurde zur Zustellung angenommen.");
            } else if (response.status === 429) {
                const value = response.headers.get("Retry-After");
                const seconds = value && /^\d+$/.test(value) ? Number(value) : null;
                const date = value && seconds === null ? Date.parse(value) : NaN;
                retryAfter = Math.max(Date.now(), Number.isFinite(date) ? date : Date.now() + (seconds ?? 60) * 1000);
                show("Zu viele Anfragen. Bitte versuche es später erneut.");
            } else if (response.status === 400 || response.status === 413) {
                show("Bitte prüfe deine Eingaben und versuche es erneut.");
            } else if (response.status === 404) {
                show("Das Formular ist nicht verfügbar. Bitte nutze eine andere Kontaktmöglichkeit.");
            } else if (response.status === 422) {
                show("Die Sicherheitsprüfung ist fehlgeschlagen oder abgelaufen. Bitte wiederhole sie.");
            } else if (response.status === 503) {
                show("Der Dienst ist vorübergehend nicht verfügbar. Bitte versuche es später erneut.");
            } else {
                uncertain = true;
                show("Die Annahme konnte nicht bestätigt werden. Die Nachricht könnte bereits angenommen worden sein.");
            }
        }
        warning.hidden = !uncertain;
        confirmRetry.checked = false;
    });
}

for (const form of document.querySelectorAll("form[data-contact-form]")) {
    initialize(form);
}
