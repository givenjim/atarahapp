# Atarah — Personal data breach response runbook

Status: drafted in P3-M6. **Not yet rehearsed.** Roles marked OWNER must be filled in by the product owner before launch
(the named people, phone numbers and the ODPC contact are not in the repository). Law in scope: Kenya Data Protection Act,
2019, section 43: a data controller must notify the Office of the Data Protection Commissioner (ODPC) **within 72 hours** of
becoming aware of a breach, and the affected data subjects **without unreasonable delay** where there is a real risk of
harm to them. A processor must tell the controller **within 48 hours** (recommended contract term). The owner confirms
these periods with counsel.

## Roles

| Role | Who | Does |
| --- | --- | --- |
| Incident lead | OWNER names one person and a deputy | Owns the incident, decides severity, keeps the log |
| Engineering lead | OWNER | Contains, investigates, fixes, preserves evidence |
| Communications and legal | OWNER (with counsel) | Drafts and sends the ODPC notice and member messages |
| Scribe | Anyone available | Writes the timeline in the incident log (UTC timestamps) |

## What counts

Any confirmed or suspected loss, theft, unauthorised access, disclosure, alteration or destruction of personal data:
a leaked service-role key or database password, an exposed storage object, an access-control bug that let one member read
another's data, a compromised staff account, a lost laptop with exports, a processor reporting an incident.

## Severity

| Level | Examples | Clock |
| --- | --- | --- |
| SEV1 | Identity documents, payment data, credentials or bulk member data exposed or exfiltrated; staff account abused | Start the 72-hour ODPC clock at awareness; page everyone |
| SEV2 | A bug exposed a small number of members' non-sensitive data; secret leaked but no evidence of use | Decide within 24 hours whether it is notifiable |
| SEV3 | Near miss, no data left Atarah's control | Record and learn |

"Aware" means reasonably certain a breach happened, not when the investigation ends: start the clock early and send an
initial notice with what is known.

## First hour: contain

1. Open the incident log (a private document); record who, when, what was seen.
2. **Contain without destroying evidence.**
   - Leaked or suspect secret: rotate it now (Supabase service-role key and database password, SMS hook secret, payment
     provider secrets, `ATARAH_*` keys in the host's secret store), then redeploy. Rotating the JWT signing key signs
     everyone out (acceptable in SEV1).
   - Compromised staff account: suspend it (`POST /admin/users/:id/suspend` also bans it in Supabase Auth and deletes its
     sessions), remove its roles, and delete its Supabase sessions. Set `security.admin_ip_allowlist` to the owner's
     network to cut off other staff access if the cause is unknown.
   - Exposed object or endpoint: remove access (make the bucket private, disable the route with its feature flag).
   - Abusive members: restrict or suspend (moderation actions).
   - Platform-wide emergency: switch off the affected capability with its feature flag (`PATCH /admin/feature-flags/:key`); if the
     whole API must stop, stop the host service (there is no single maintenance switch yet; GAP, listed in docs/SECURITY.md).
3. **Preserve evidence**: export the relevant `audit_logs` rows (append-only), host request logs, Supabase Auth logs and
   storage access logs for the window; do not delete or "tidy" anything.

## Investigate (hours 1 to 24)

Answer, in the log: what data, whose, how many members, since when, how it happened, whether it is still happening,
whether the data was only exposed or also taken, whether the data was readable (hashes and encrypted payloads change the
risk). Useful sources:

- `audit_logs` (`actor`, `action`, `entityType`, `ip`, `requestId`); the `abuse.*` alerts; `access_review.completed`.
- Request logs by `requestId` (redacted: no tokens, codes, ID numbers or phone numbers).
- Supabase Auth logs for sign-in and MFA events; storage logs for object access.
- `GET /api/v1/admin/security/access-review` to see which staff accounts exist and which lack TOTP.

## Decide and notify (by hour 72)

1. **Is it notifiable to the ODPC?** Default yes for SEV1. For SEV2 record the reasoning either way.
2. **ODPC notice** (through the ODPC's breach reporting channel; OWNER records the current address): what happened, categories
   and approximate number of members and records, likely consequences, measures taken and proposed, the contact point. If
   not everything is known, send what is known and follow up.
3. **Members**: notify affected members without unreasonable delay when harm is likely (identity theft, fraud, safety).
   Plain language, no jargon: what happened, what data, what we did, what they should do (change password, watch for
   phishing), where to ask. Channels: in-app critical notice (ignores notification preferences), email, SMS for SEV1 where
   a phone number exists. Do not include anything that helps an attacker.
4. **Processors and partners**: tell the payment provider and Supabase if their systems or credentials are involved.
5. **Law enforcement** if a crime is suspected (OWNER decides).

## Recover and learn

1. Fix the root cause; add a regression test; record the decision in `docs/DECISIONS.md` and the finding in `docs/SECURITY.md`.
2. Re-run the scanners (`.github/workflows/security.yml`) and the authorisation matrix tests.
3. Post-incident review within 7 days: timeline, what worked, what to change. Blameless.
4. Keep the incident log and the notices for at least 5 years (OWNER to confirm).

## Notification templates (placeholders: wording is for counsel to approve)

**ODPC (initial):** "Atarah (Luxaion Creatives), registration [ODPC NUMBER], became aware at [UTC TIME] of [BRIEF DESCRIPTION].
[CATEGORIES] of approximately [NUMBER] data subjects are affected. We have [CONTAINMENT MEASURES]. We will provide a full
report by [DATE]. Contact: [NAME, ROLE, EMAIL, PHONE]."

**Members:** "We found a problem that affected some Atarah accounts, including yours. [WHAT HAPPENED, ONE SENTENCE.] The
information involved: [DATA]. What we did: [ACTIONS]. What you can do: [STEPS]. Questions: [CONTACT]. We are sorry."

## Drills

Rehearse once before launch and then every 6 months: a tabletop exercise for "a service-role key was pasted into a public
issue". Record the date, participants and gaps in the incident log folder. **No drill has been run yet.**
