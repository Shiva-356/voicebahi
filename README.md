# VoiceBahi — hackathon-ready prototype

VoiceBahi is a mobile-first, voice-assisted daily transaction ledger for rural banking CSP operators. The prototype demonstrates speech-to-fields parsing, mandatory human review, local ledger storage, gross-volume tally comparison, transaction history, append-only audit events, soft deletion, CSV export, browser print-to-PDF, draft recovery, configurable demonstration limits, and a bank-attempt estimator.

> **Important:** This is a demonstration prototype, not a banking product. It has no bank/API integration, authentication, server-side database, encryption-at-rest, trusted timestamp service, device biometric integration, or regulatory approval. Do not use real customer data, full Aadhaar numbers, PINs, OTPs, card details, or real account numbers during a demo.


## Guided voice mode (main flow)

Press **Start transaction**. The app speaks each question in the selected language (Telugu, Hindi or English), listens, and moves on:

1. **Mode** - withdrawal or deposit. Then the type: fingerprint / ATM card, or savings / SB / loan. Saying "savings deposit" in one go skips a question.
2. **Amount** - say it ("5000", "five thousand", "ఐదు వేలు") or tap a quick amount, or type it.
3. **Customer name** - say it, tap a recent customer, or type it.
4. **Review** - the app reads the record aloud and asks you to press **Save**. If you do not, it repeats a spoken warning every 15 seconds. **Edit** opens the full edit form.

Every question also has buttons and a typed field, so it still works in a noisy shop or without a microphone. Leaving the screen without saving keeps the entry as a "Pending entry" on Home.

**Spoken voice.** Generic questions can use a phone voice or the optional online voice. Customer-specific review/save summaries are device-local only and are never sent to the online text-to-speech endpoint. If the phone has no suitable local voice for the selected language, the summary may not be spoken; the on-screen review remains available. On Android, install the Telugu voice under Settings > Text-to-speech output.

After the name the app asks for one identifier: **Aadhaar last 4 digits** (fingerprint withdrawal), **ATM card last 4 digits** (card withdrawal) or the **full account number** (deposit). The full deposit account number is validated in memory while entering; only the last four digits are retained. Digits can be spoken in English, Telugu or Hindi. The step can be skipped. Bank name is not asked.

**Privacy.** Only the last four digits of every identifier are retained in entries, drafts, held transactions, audit snapshots and CSV exports. The full account number is never saved to localStorage or shown on the review/history screens. Existing v1 and v2 local data is scrubbed on load. Customer-specific spoken summaries use the phone's local text-to-speech engine only; the optional online voice is used for generic prompts, not customer names, amounts or identifiers. Browser speech recognition may be processed by the browser provider; do not use real customer data in this prototype.

**Voice engines (Settings > Voice).** Auto mode uses a voice installed on the phone; if none exists for Telugu or Hindi, generic prompts may use an online voice (needs internet; the public translate_tts endpoint is unofficial and may be limited). Customer-specific summaries never use online TTS. Use **Test voice** to check. For production use a supported text-to-speech API.

## How the tally compares results
1. Ledger total = all saved, non-deleted entries of the day: withdrawals (cash out) + deposits (cash in).
2. The agent types the total shown in the company mobile app.
3. Difference = app total - ledger total. 0 = Tallied. Positive = an entry may be missing or typed too low. Negative = a duplicate or an amount typed too high. These are hints, not proof.

## Run locally

**Option A — no Docker (easiest on Windows):** Open CMD in the folder containing `index.html`, then run:

```cmd
py -m http.server 3000
```

Open **http://localhost:3000**. If `py` is unavailable, install Python and use `python -m http.server 3000`. Stop with `Ctrl+C`.

**Option B — Docker:** If Docker Desktop is installed and running, run:

```bash
docker compose up --build
```

Open **http://localhost:3000**. No API key, `.env`, npm install, build step, or external CDN is required. Stop with `Ctrl+C`; run `docker compose down` to stop the container.

## Main demo flow

1. Choose Telugu, Hindi, or English.
2. Tap the microphone and say one transaction, or use typed entry.
3. Review and correct the parsed transaction fields.
4. Confirm and save. Home cash-in, cash-out, net, and count update.
5. Open History to search, edit, or soft-delete an entry. Changes are shown in the audit event list.
6. Open Tally, enter the company's gross transaction volume (cash-in + cash-out), and compare.
7. Load the sample day: the company app total is ₹43,000 while the ledger contains ₹35,000 because one ₹8,000 withdrawal is intentionally omitted.
8. Export CSV or use Print / Save PDF from the History screen.

## Privacy behaviour

- The app does not persist the raw speech transcript.
- The app validates a full account number in memory but persists only its final four digits. The guided review also displays and speaks only the final four digits.
- For fingerprint withdrawals, enter only the last four Aadhaar digits. Never enter the full Aadhaar number.
- Held entries and auto-saved drafts retain only the final four identifier digits. An edited deposit requires the account number to be re-entered for validation.
- Existing `voicebahi.v1` and `voicebahi.v2` browser data is scrubbed on load; identifiers in entries, held items, drafts, and nested audit snapshots are reduced to their final four digits.
- Data remains in browser `localStorage`. This is not encrypted storage and is not appropriate for real banking/customer data.

## Behaviour and limitations

- Speech recognition uses the browser's built-in Web Speech API. Availability and quality vary by browser, device, network, locale, and background noise. Chrome/Edge are recommended; typed entry is the fallback. On Android, browser microphone access may require HTTPS; the Docker demo serves HTTP only.
- The parser is rule-based. It recognises a limited set of English, Hindi, and Telugu terms and number phrases, including spoken English digit sequences after Aadhaar/last-four cues. It is not a general-purpose language model; regional accents, alternate phrasing, and many Telugu/Hindi speech patterns remain unsupported. Every field must be checked by the operator before saving. The interface translation is partial: some secondary labels, validation messages, and notifications remain in English. Privacy-critical account labels and notices are translated.
- Tally compares **gross volume** (cash-in + cash-out), not net balance. A mismatch is an investigation prompt, not proof of fraud or a specific missing transaction.
- Audit events are append-only in the user interface and include before/after summaries. Because this is client-side `localStorage`, a technically capable user can alter or remove them; this is not a tamper-proof audit system.
- Drafts expire after five minutes of inactivity when the app is next opened. A held entry is retained until resumed or the local data is reset.
- Bank status is only an estimate based on failures manually recorded by the operator. It does not query a bank network.
- The configured limits are editable demonstration assumptions, not official banking rules. Confirm any real rules with the relevant bank/company.
- PDF export uses the browser print dialog. Choose “Save as PDF”.

## Release candidate changes (v0.3)

- Corrected spoken English Aadhaar digit parsing (for example, “four eight two one” becomes `4821`) without treating those digits as the transaction amount.
- Improved Telugu customer-name cleanup for common direction/command words such as “నుంచి” and “చేయండి”.
- Fixed false duplicate warnings when editing the same saved transaction; other matching recent entries still trigger a warning.
- Expanded parser browser tests to verify customer, bank, and identifier for the new regression examples, and added a Node regression runner.

## Tests

Run the app and open **http://localhost:3000/tests/parser.test.html** for English/Hindi/Telugu parser tests, and **http://localhost:3000/tests/logic.test.html** for date, tally, and validation tests. Both pages report pass/fail results. A Node-based regression runner is also included: from this folder run `node --experimental-default-type=module tests/run-tests.mjs` (Node 20+). It checks parser outputs, validation, tally calculations, and duplicate detection. Also complete the manual checklist below before a live demo.

## Manual test checklist

1. Open the app in Chrome on desktop.
2. Open it on an Android phone using the same local network. Note: microphone speech recognition generally requires a secure browser context (HTTPS or localhost); on a plain LAN HTTP address, use typed entry unless the browser/device explicitly permits microphone access.
3. Change language to Telugu; verify speech recognition starts with Telugu locale.
4. Change language to Hindi; verify speech recognition starts with Hindi locale.
5. Change language to English; verify speech recognition starts with English locale.
6. Deny microphone permission; verify typed entry remains available.
7. Speak a withdrawal with amount, customer, bank, method, and Aadhaar last four.
8. Verify the parsed amount, customer, bank, method, and last four before saving.
9. Speak a deposit with a full account number; verify the form validates 9–18 digits.
10. Save the deposit; inspect localStorage, guided review, history and CSV; verify only the final four digits are present and no Show control exists.
11. Refresh the page; verify saved totals and history remain.
12. Edit a fingerprint withdrawal; verify a new audit event is recorded.
13. Edit a deposit; verify the account number must be re-entered.
14. Delete a transaction; verify it is marked deleted and remains visible in history/audit.
15. Search history by customer and bank.
16. Hold an unfinished entry; resume it and verify identifier digits are reduced to four.
17. Leave a draft untouched for more than five minutes, reopen the app, and verify it expires.
18. Load the sample day; verify ledger gross volume ₹35,000 and company app total ₹43,000.
19. Compare the sample tally; verify the displayed difference is ₹8,000.
20. Export CSV and use Print / Save PDF; verify no full account/Aadhaar number is exported or displayed.

## Security and deployment note

This prototype intentionally has no authentication or backend. Do not expose it as a public service or use it for real customer transactions. A production implementation would require a secure backend, role-based access, encryption, consent and retention controls, tamper-evident audit logging, verified banking rules, threat modelling, accessibility testing, and formal security/compliance review.

## v0.6 — Privacy & Field Testing Edition

- Enforced last-four-only identifier retention at the storage layer for every identifier field, including entries, drafts, held items and nested audit snapshots.
- Scrubs both existing v2 data and legacy v1 data on load before writing the sanitized state back to localStorage.
- Full deposit account numbers remain available only during the current form/guided-entry session for 9–18 digit validation; review, history and exports show only the final four digits.
- Removed the History **Show** control and any DOM attribute containing the full identifier.
- Customer-specific spoken summaries and save confirmations use device-local speech only. Online text-to-speech remains available for generic prompts, which contain no customer-specific transaction data.
- Guided questions and unsaved reminders continue until answered, saved, or the operator leaves the flow.
- Added English, Telugu and Hindi privacy-critical labels/notices.
- Added regression tests for v1/v2 storage scrubbing, entries, drafts, held items, audit snapshots, history masking and private speech routing.


## Tests

Open these pages after `docker compose up`: `/tests/parser.test.html`, `/tests/logic.test.html`, `/tests/edit-flow.test.html`. Or run `node tests/run-tests.mjs`. They use fake data only and do not test a real microphone or voice.
