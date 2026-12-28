# HisabSaathi API

Run the frontend and this Express service together from the repository root with `npm run dev`. The root [setup guide](../README.md) documents the provider configuration, offline behavior and test commands.

- `POST /api/transcribe` accepts a JSON object containing an audio MIME type and base64 data and returns a transcript.
- `POST /api/extract` accepts a text statement or supported bill image and returns a schema-validated draft proposal.
