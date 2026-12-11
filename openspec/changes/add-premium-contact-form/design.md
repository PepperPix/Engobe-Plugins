---
status: proposed
date: 2026-12-10
author: Nanopix
---

# Design

## Ziel

Das Plugin rendert ein zugängliches Kontaktformular und sendet es an den gemeinsam geplanten Formular-Endpunkt. Es übernimmt weder SMTP-Zustellung noch Mandantentrennung oder serverseitige Missbrauchsentscheidungen. Die Service-Änderung ist für den gemeinsamen HTTP-Vertrag maßgeblich; die folgenden Punkte sind der dazu abgestimmte Plugin-Gegenpart.

## Mit dem Nutzer bestätigte Leitplanken (2026-12-10)

- Das Plugin rendert und validiert die Formular-UI; Mandantenzuordnung, serverseitiger Missbrauchsschutz und Zustellung gehören zum Dienst.
- Der MVP-Payload erfordert `email` und `message`; `name` und `subject` sind optional. Anhänge sind ausgeschlossen.
- `email` und `message` sind Pflichtfelder; `name` und `subject` sind optional. Die Service-Feldgrenzen sind `name` 100, `email` 254, `subject` 150 und `message` 5.000 Zeichen; der gesamte UTF-8-JSON-Request ist auf 16 KiB begrenzt. Das Plugin soll diese Grenzen clientseitig abbilden, der Service bleibt maßgeblich.
- Die Syntaxprüfung und DNS-Mailrouting-Prüfung der E-Mail erfolgen ausschließlich serverseitig; das Plugin zeigt Servicefehler verständlich an und versucht keine DNS- oder Mailbox-Prüfung im Browser.
- Das Formular ist ein öffentlicher, anonymer Client. Das Plugin behauptet keine Authentifizierung des Besuchers; es übermittelt einen Challenge-Nachweis, dessen Prüfung und Limits der Dienst serverseitig durchsetzt.
- Die Formular-ID und `Origin` sind keine Geheimnisse oder Authentifizierungsnachweise.
- Der öffentliche Endpunkt ist `https://formmail.nanopix.de`; der Website-Betreiber konfiguriert die öffentliche `formId` im Plugin. Das Plugin führt keine Berechtigungsprüfung aus; der Form-Service ordnet die übergebene ID serverseitig Formular, Mandant und Besitzer-Empfänger zu.
- ALTCHA-Nachweise sind ab Ausstellung zehn Minuten gültig. Bei abgelaufener Challenge zeigt das Plugin einen erneuten Challenge-/Submit-Schritt, ohne die Nachricht automatisch erneut zu senden.
- Das Plugin ist Open Source unter Apache-2.0, wie das bestehende EmailProtect-Paket. Es wird als unabhängig versioniertes NuGet-Paket `Engobe.Plugin.ContactForm` über das bestehende Semantic-Release-Muster pro Plugin verteilt. Unterstützt wird die aktuelle Engobe-Hauptversion.
- Die NuGet-Paketbeschreibung nennt Nanopix-Hosting als aktuelle Voraussetzung und stellt klar, dass ein anderes Backend möglich ist, wenn es jemand bereitstellt.
- Eine formularbezogene Origin-Allowlist steuert nur `Access-Control-Allow-Origin`-Antworten für Browser. Der Dienst lehnt Requests nicht anhand von `Origin` ab; direkte Requests unterliegen denselben serverseitigen Challenge-, Limit- und Empfängerregeln.
- Der Besucher gibt seine Kontakt-E-Mail an. Diese wird validiert und ausschließlich als `Reply-To` gesetzt; `From` und SMTP-Envelope-Absender bleiben kontrolliert.
- Empfänger sind ausschließlich die Website-Besitzer-Adressen, die der Serververantwortliche in der geschützten serverseitigen Konfiguration einträgt. Dieser Konfigurationseintrag ist die einzige Empfängerfreigabe; der bestehende Serverzugriff ist im MVP die Vertrauensgrenze. Separate Änderungsfreigaben, Review, Auditspur, eine zusätzliche Empfänger-/Domain-Allowlist oder ein Mailbox-Bestätigungsworkflow sind nicht vorgesehen. SMTP-Annahme durch mailcow beweist weder Empfängereigentum noch Existenz des Zielpostfachs. Der Request enthält keine Empfängerfelder. Der Dienst ist kein allgemeiner Mailversand und kein Open Relay.
- Der Dienst übergibt synchron per SMTP an mailcow; mailcow entscheidet über die nachgelagerte direkte Zustellung an ein mailcow-Postfach oder die Zustellung an einen bekannten, betrieblich freigegebenen Mailhost. Ein separater, isolierter Formular-Egress ist kein Go-live-Gate. Zustellung, Queue, Retries und Retention nach der SMTP-Annahme liegen ausschließlich bei mailcow und sind nicht Teil des Plugin-/Form-Service-Scope.
- Das Haupt-Abuse-Risiko ist Spam gegen das Besitzerpostfach. Vor öffentlichem Go-live braucht es deshalb strenge Limits pro Formular/Besitzer/IP und global, Alarmierung sowie unabhängige Abschaltung von Formular und Mandant.
- ALTCHA Open Source ist als Challenge-Lösung für den MVP ohne separates PoC-Abnahmegate ausgewählt. Bei später erkennbaren erheblichen Abuse- oder Bedienbarkeitsproblemen wird die Challenge-Architektur gemeinsam neu bewertet; Turnstile und hCaptcha sind nicht für den MVP ausgewählt.
- Wenn die Challenge-Verifikation nicht erreichbar ist, sendet der Dienst keine Mail. Das Plugin zeigt eine klare temporäre Fehlermeldung und eine alternative Kontaktmöglichkeit.
- Der Form-Service sperrt verbrauchte Challenge-IDs atomar bis zum Ablauf des zehnminütigen Nachweises. Die Replay-Sperre enthält keine Forminhalte und ist keine Mail-Idempotenzspeicherung.
- Es gibt in der ersten Version keine Idempotenzspeicherung und keine automatische Wiederholung. Bei unklarem SMTP-Ausgang muss die Meldung vor einer manuellen Wiederholung vor möglicher Dublette warnen; ein erneuter Versand erfolgt nur nach ausdrücklicher Besucheraktion.

## Abgestimmter Vertrag

- Endpoint: `POST /v1/forms/{formId}/submissions`
- `formId` ist eine öffentliche, nicht geheime Kennung. Sie darf nicht als Authentifizierung oder Schutz vor Missbrauch dargestellt werden.
- Der JSON-Request enthält `email`, `message` und einen ALTCHA-Nachweis im provider-neutralen Feld `challengeToken`; `name` und `subject` werden nur mitgesendet, wenn sie angegeben wurden.
- Der Request enthält keine Empfänger-, Absender-, SMTP-, beliebigen Header- oder Anhangsfelder. `subject` ist Klartext, dessen Zeilenumbrüche der Dienst ablehnen oder sicher entfernen und dessen Länge er begrenzen muss. Die Empfängeradresse ist für das Formular serverseitig festgelegt und betrieblich freigegeben.
- Das öffentliche Vertragsfeld heißt provider-neutral `challengeToken`; der Dienst mappt es auf das Payload-Feld der ausgewählten Challenge-Integration.
- Fehlt der optionale Betreff oder ist er leer, verwendet der Dienst den pro Formular konfigurierten Standardbetreff.
- Das Plugin zeigt Erfolg mit `202 Accepted` erst, nachdem mailcow die Nachricht per SMTP angenommen hat. Das bestätigt keine nachgelagerte Zustellung.
- Fehler, Rate-Limit, Challenge-Fehler, nicht erreichbarer Dienst und Browser-seitig blockierte CORS-Antworten führen zu einer verständlichen Fehlermeldung. SMTP-Details werden Besuchern nicht angezeigt.
- Das Plugin sendet bei Timeouts nicht automatisch erneut, da eine SMTP-Annahme ohne erhaltene HTTP-Antwort nicht ausgeschlossen werden kann und eine Wiederholung eine Dublette erzeugen könnte. Ein manueller erneuter Versand darf erst nach ausdrücklicher Duplikatwarnung und Besucherbestätigung erfolgen.

## Browser-Sicherheit und Go-live-Abhängigkeit

- Konfiguration darf nur öffentliche Formular-ID, Endpoint und gegebenenfalls einen öffentlichen Challenge-Site-Key enthalten; keine SMTP-Geheimnisse oder Challenge-Server-Secrets.
- Eine Origin-Allowlist ist Browserzugriffskontrolle, keine Authentifizierung. Das Plugin darf nicht behaupten, dass sie direkte HTTP-Aufrufe oder Missbrauch verhindert.
- Vor öffentlichem Einsatz müssen Besitzer-Empfänger durch den Serververantwortlichen in der geschützten Konfiguration eingetragen, Limits/Alarmierung erprobt und Form-/Mandanten-Abschaltung verfügbar sein. Ein dedizierter isolierter Egress ist nicht erforderlich.

## Offene Abstimmungen

Am 11.12.2026 wurde ergänzend vereinbart: Die Website darf Formular-Markup und CSS selbst
gestalten. Das Plugin bindet sich über einen dokumentierten HTML-Vertrag daran und verantwortet
Challenge, Validierung, Versand und Zustände; zusätzlich bietet es einen Standard-Shortcode an.
Vorerst bleiben nur die vier vereinbarten Felder unterstützt. Zusätzliche frei definierbare Felder
würden eine gemeinsame Erweiterung des Dienstvertrags erfordern und werden nicht stillschweigend
übermittelt.

Engobe stellt selbstschließende Shortcodes, Plugin-Assets und Slots bereit; ein umschließender
Block-Shortcode ist für diesen Ansatz nicht nötig. Das Paket wurde lokal mit Engobe 2.0.0
installiert und der Standard-Shortcode gerendert; weitere Bedienbarkeitsprüfungen bleiben offen.

## Konsequenzen

Das Formular bestätigt ausschließlich, dass mailcow die Nachricht angenommen hat; es bestätigt weder die nachgelagerte Zustellung noch die Annahme durch einen gegebenenfalls verwendeten Relay. Bei einem mehrdeutigen Timeout muss das Plugin den Besucher darauf hinweisen, dass die Annahme nicht sicher bestätigt werden konnte. Eine manuelle Wiederholung erfordert eine ausdrückliche Duplikatwarnung und Besucherbestätigung; automatische Wiederholungen sind ausgeschlossen.
