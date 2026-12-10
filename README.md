# VoiceAgent

Production-ready Next.js dashboard for OmniDimension's **Dispatch Call** API (`POST /api/v1/calls/dispatch`).

## Features

- **Server-Side Auth**: `OMNIDIM_API_KEY` is kept strictly on the server via Next.js Route Handlers (`/api/omnidim/*`) and never exposed to browser code.
- **Mock & Live API Modes**: Isolated Mock Mode for UI development without placing real calls, plus Live API mode with confirmation before dialing.
- **Searchable Comboboxes**: Accessible keyboard-navigable dropdowns for agents (`agent_id`) and caller IDs (`from_number_id`).
- **Validation & Dynamic Fields**: E.164 `to_number` validation, dynamic `call_context` and `metadata` key-value rows, per-call `__languages` (array or pipe-separated), and `__post_call_actions` (`email` and `webhook`).
- **Side-Panel Ready**: Responsive layout suited for narrow dashboard side panels (`360px`–`420px`) as well as desktop split view, with live JSON request/response previews and copy-to-clipboard buttons.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and set your API key:
   ```env
   OMNIDIM_API_KEY=your_omnidimension_api_key
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
