# v0.7.1

- Fixed: editing a withdrawal and switching its type to deposit no longer lets the 4 Aadhaar/ATM digits pass as an account number (the original entry must also be a deposit).
- Android: the app waits up to 1.8 s for the phone voice list to load before deciding a language has no phone voice.
- Added `tests/edit-flow.test.html`: a browser test that opens the real app and drives the edit screen (7 checks). Verified to FAIL when the fix is removed. (An earlier copy of these notes said this test was included before it was; it is now.)
- Note: Chrome only allows the microphone on HTTPS or localhost. For a phone on Wi-Fi use an HTTPS deployment, or USB with `adb reverse tcp:3000 tcp:3000` and open http://localhost:3000 on the phone.

# v0.7

- Fixed: a saved deposit can be edited without retyping the full account number (only the unchanged last 4 digits are accepted when editing; new deposits still need the full number).
- Fixed: on phones with no Telugu/Hindi voice, the review read-back and the "saved" confirmation are spoken in Telugu/Hindi using generic sentences only. Names, amounts and digits are still never sent to the online voice.
- Browser-tested with fake mic and fake voices; real Telugu voice, the live online-voice endpoint and docker compose up not tested here.

# v0.5

- Questions repeat automatically when nothing is heard (Repeat button removed).
- New step: Aadhaar last 4 / ATM card last 4 / full account number, spoken in English, Telugu or Hindi, skippable.
- Telugu and Hindi voice: phone voice, then online voice, then English with a warning. Voice test and picker in Settings.
- Livelier UI: language buttons, colour cards, type badges, Show/Hide for account numbers.
- Clearer tally hints and a built-in explanation.
- Browser-tested with fake mic and fake voices; real Telugu voice, the live online-voice endpoint and docker compose up not tested here.

# v0.4 - guided voice mode

- New step-by-step voice flow (mode, type, amount, name, review, Save) with spoken prompts in Telugu, Hindi and English.
- Spoken read-back and the "saved" announcement now use the selected language and a matching voice; English fallback plus a warning when the device lacks that voice.
- Spoken warning every 15 s until Save is pressed; leaving unsaved keeps a pending entry.
- Bank name removed from the flow; bank, Aadhaar last 4 and account number are optional.
- Fixed: transactions could not be saved (newId bug) in the previous candidate.
- Browser-tested with a fake microphone and fake voices; real Telugu voice and docker compose up not tested here.

# VoiceBahi Hackathon Release Candidate v0.3

## Fixes in this candidate

- Corrected spoken English Aadhaar digit parsing (for example, “four eight two one” becomes `4821`) without allowing the identifier digits to override the transaction amount.
- Improved Telugu name cleanup for common command/preposition words, including “నుంచి” and “చేయండి”.
- Added spoken account-number digit parsing regression coverage.
- Fixed duplicate detection while editing: the current record is excluded from duplicate and monthly-withdrawal counts. A separate matching recent record still triggers a warning.
- Expanded browser parser assertions to cover customer, bank, and identifier fields in the two newly reported English/Telugu examples.
- Added `tests/run-tests.mjs` for repeatable local regression checks.

## Verification performed

- 36 parser checks passed, including full-field checks for spoken Aadhaar digits, Telugu customer extraction, and spoken account digits.
- 9 business-logic assertions passed for local date handling, cash-in/cash-out totals, gross-volume tally, account/Aadhaar validation, ATM validation, and duplicate warnings during create/edit scenarios.
- JavaScript syntax checks passed for all application modules.

## Not verified in this environment

- Docker image build/container launch (Docker is not installed in the execution environment).
- Real browser interaction, microphone permission flows, and Android device testing.
- Full end-to-end storage migration, audit, draft-expiry, and print/export workflows.

## Known limitations

- Speech parsing remains rule-based and supports only a limited set of phrases, accents, and number words. Always review every field before saving.
- Interface localization is partial; some secondary labels, validation text, and notifications remain in English.
- Data is stored in browser localStorage without authentication or encryption. The audit list is not tamper-proof. Do not use real customer data or deploy as a live banking system.


## v0.6 — Privacy & Field Testing Edition

- Storage-level last-four-only sanitization now applies to every identifier-bearing object, including entries, drafts, held entries and nested audit snapshots.
- Existing v2 localStorage data is scrubbed on load; v1 migration is also scrubbed before persistence.
- Deposit account numbers are validated as 9–18 digits in the active entry session, but only the final four digits are retained.
- Removed full-identifier reveal from History and removed full-number review display.
- Transaction-specific voice summaries and save confirmations use device-local TTS only; optional online TTS is limited to generic prompts.
- Guided prompts and Save reminders no longer stop after a fixed number of retries.
- Added translated privacy notices/identifier labels and regression coverage for storage migration and privacy.
- Added a no-Docker Windows launch option using `py -m http.server 3000`.
