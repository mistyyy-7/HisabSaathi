# HisabSaathi

**Bolo. Hisaab ho gaya.** A local-first Hindi and English khata for one seller. Start with an empty ledger, speak or photograph an entry, check the amounts, and confirm. Manual bookkeeping and the guided demo work without provider credentials.

## Run the app

Use Node.js 22.12 or later and npm. From the repository root:

```bash
npm ci
npm run dev
```

Open **http://127.0.0.1:5173**. The start command builds the offline-capable frontend and serves it alongside the Express API. Keep the same browser and origin to reopen your ledger. For source development with hot reload, use `npm run dev:watch` on a separate port or browser profile to avoid the production service worker.

No sign-in or Firebase setup is required. Existing account-specific ledgers remain saved in the browser and can be selected in Settings → Saved workspace when present.

## Two-minute demo without keys

1. Open **Try a demo** in the sidebar (on a phone, open the navigation menu). Choose **Sample sale**. Read “Pooja ko paanch saree chaar hazaar mein bechi, ek hazaar baaki hai.”
2. Choose **New customer · Pooja**, optionally add an identifying label, then **Review entry**. Check 5 sarees, ₹4,000 total, ₹3,000 received and ₹1,000 due. **Confirm entry** adds the sale to the dashboard.
3. Open **Try a demo → Sample payment**. Select the Pooja you just created and review “Pooja ne paanch sau diye.” Check the ₹1,000 balance before payment and ₹500 remaining. Confirm. Sales stay at ₹4,000, collections rise to ₹3,500, and outstanding falls to ₹500.
4. Open **Customers → Pooja** to see both entries. Choose **Prepare reminder**, edit the ₹500 message and copy it or open WhatsApp. The seller sends the message inside WhatsApp.

**Sample bill** provides a separate ₹600 paid cash memo with two cotton bags. Only the selected demo fixtures use local sample extraction. Confirmed demo entries join the device ledger. A fresh browser profile gives a separate demo workspace.

## Live voice and bill processing

**Voice without a key.** On the computer running the app, install Python 3.10+ with venv support and run the following once:

```bash
npm run voice:setup
```

This downloads a pinned multilingual Whisper small model (about 460 MB) and installs faster-whisper in the project's virtual environment. Choose **Start speaking → Start recording**, allow microphone access, speak and tap **Stop recording**. The app saves the audio, transcribes it on the app server and opens the transcript for correction. Keep recordings under two minutes. The key-free parser recognizes common Hindi, Hinglish and English sale and payment phrases. Fill any unrecognized fields during review. An unreachable server leaves the recording in Drafts for retry.

**Hosted voice and bill processing.** To enable OpenAI transcription, model-based extraction and bill reading, copy the environment template and set your server key before starting the app:

```bash
cp .env.example .env
```

| Variable            | Purpose                                                                                  |
| ------------------- | ---------------------------------------------------------------------------------------- |
| OPENAI_API_KEY      | OpenAI credential used by the Express process                                            |
| TRANSCRIPTION_MODEL | Audio transcription model, default gpt-4o-mini-transcribe                                |
| EXTRACTION_MODEL    | Chat Completions model supporting JSON object output, default gpt-4o-mini                |
| VISION_MODEL        | Vision-capable Chat Completions model supporting JSON object output, default gpt-4o-mini |
| PORT, HOST          | Default local listener 127.0.0.1:5173                                                    |

With a configured key, the server sends a recording to OpenAI’s transcription endpoint. It sends the transcript, typed statement or selected JPEG, PNG or WebP to the extraction model. It validates the JSON response with Zod. Provider responses can propose details only. The client checks integer-paise amounts, customer identity and chronological balances before committing. The server keeps no ledger and logs no request bodies. Provider features require internet access, an enabled model and available API quota. See the [transcription guide](https://developers.openai.com/api/docs/guides/speech-to-text) and [image input guide](https://developers.openai.com/api/docs/guides/images-vision).

Microphone capture and offline installation require localhost or HTTPS. For a phone, serve the app through an HTTPS origin. Use a trusted, access-controlled deployment if making a configured provider key available beyond loopback. Speech playback uses installed English or Hindi browser voices. The review amounts stay visible if playback is unavailable.

## Offline, edits and data

- Visit the production build online once and let its service worker finish caching. Reopen the same URL offline to browse the ledger, create a manual sale or payment, and confirm it.
- Stopping a recording saves it in IndexedDB and starts transcription when online. For a selected bill or failed recording, choose **Process / Retry**. Pending media is retried when the app opens online or connectivity returns. Failed requests retain the draft and offer manual entry. Successful requests need seller review and confirmation.
- **Save draft** preserves unfinished manual entry. **Cancel entry** discards the draft. A confirmation atomically records the transaction and marks its draft posted. Concurrent commits check the saved draft version. A retry of an already posted draft leaves totals unchanged.
- Tap a confirmed entry to edit it. Review and confirm the replacement. The app checks the ledger in effective-date order, retaining the original entry when an edit would invalidate a later payment. The audit history includes the before and after entry and the edit timestamp.
- **Settings** exports confirmed transactions as CSV in rupees or a full JSON backup with customers, transactions in paise, edit history, drafts and retained media. Clearing browser storage removes this device’s ledger. The in-app delete action requires confirmation and clears all business tables and pending media together.

## Verification

```bash
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

If Google Chrome is already installed, use `PW_CHANNEL=chrome npm run test:e2e` in place of the last two commands. Playwright starts its own production server on port 5174. The media tests use a simulated microphone and provider responses to exercise recording, replay availability, transcript correction, queued bills and reconnection. Other browser flows cover the Pooja example, offline reload, confirmed edits, JSON export and deletion. To serve an existing production build, use `npm start`.

## Project layout

- `frontend/src/` contains the React interface, media capture, offline queue, Dexie store and accounting rules.
- `backend/api.ts` serves transcription, text extraction and image extraction routes in both Vite and Express. The production entry point is `backend/server.ts`.
- `shared/proposal.ts` contains the extraction schema, Hindi number helpers and opt-in demo fixtures.
- `frontend/vite.config.js` emits the versioned service worker that precaches the production shell.
- `tests/` contains Vitest and Playwright coverage.
