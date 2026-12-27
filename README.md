# Collab Editor

> 🧭 **Earlier AI project** on my Full-Stack portfolio account — my current AI Engineering work (LLMs, VLMs, on-device AI, agents & MCP) lives at **[github.com/tahadeab-ai](https://github.com/tahadeab-ai)**.

[![CI](https://github.com/tahadeab/collab-editor/actions/workflows/ci.yml/badge.svg)](https://github.com/tahadeab/collab-editor/actions/workflows/ci.yml)

[![Release](https://img.shields.io/github/v/release/tahadeab/collab-editor?style=flat&logo=github)](https://github.com/tahadeab/collab-editor/releases/latest)

[![CodeQL](https://github.com/tahadeab/collab-editor/actions/workflows/codeql.yml/badge.svg)](https://github.com/tahadeab/collab-editor/actions/workflows/codeql.yml)

> **In 30 seconds:** a real-time collaborative markdown editor (React · Vite · Firebase · Gemini AI) with live cursors, presence, document sharing, version history and an AI assistant. Without Firebase keys it runs in local demo mode with cross-tab sync and a passing `node --test` suite.

**Collab Editor** is a modern real-time collaborative writing workspace built with **React**, **Vite**, **Firebase**, and the **Gemini AI** API. It lets multiple users write and edit documents simultaneously, keeps a history of every version, and helps you improve your text with an AI assistant — all in a clean, accessible interface with full dark-mode support.

When Firebase credentials are not configured, the app automatically runs in a **self-contained local demo mode**: documents are stored in the browser and synchronized live across tabs, so the whole product is usable and demonstrable with zero configuration.

![Collab Editor workspace](docs/images/workspace-light.png)

*Figure 1 — Light mode: the workspace sidebar, search, document lists and the empty-state panel.*

![Collab Editor dark mode](docs/images/workspace-dark.png)

*Figure 2 — Dark mode: the editor with the markdown toolbar, statistics bar and live presence indicators.*

## Features

| Feature | Description |
| --- | --- |
| Real-time collaboration | Multiple cursors and live presence avatars when connected to Firebase; cross-tab sync in demo mode |
| Multiple documents | Create private documents (only you) or public documents (any visitor), with rename, share-link and delete actions |
| Auto-save | Debounced saves with a clear Saved / Saving / Save-failed status badge |
| Version history | Up to 15 snapshots per document with preview and one-click restore |
| AI assistant | Gemini-powered assistant: summarization, grammar fixing, rewriting and translation, plus one-click "Apply to document" |
| Quick actions | Summarize, Fix Grammar, Improve Writing, Translate to Arabic — right in the AI panel |
| Image analysis | Attach images and ask the AI about them |
| Statistics | Live word count, character count and estimated read time |
| Markdown toolbar | Bold, italic, headings, lists and block quotes |
| Export | Download any document as Markdown or plain text |
| Dark mode | System-aware theme toggle, persisted in localStorage |
| Zero-config demo | Works out of the box in the browser without any backend setup |

## Tech Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| UI | React 18 + Vite | Component model and fast development/build |
| Styling | Tailwind CSS | Utility-first responsive design with dark mode |
| Icons | Lucide React | Consistent iconography |
| Database | Firebase Firestore | Real-time multi-user document storage |
| Authentication | Firebase Anonymous Auth | Frictionless per-visitor identities |
| AI | Google Gemini (`gemini-2.0-flash`) | Summarization, rewriting, translation, vision |

## Architecture

The project is organized as a layered React application:

```
src/
├── services/
│   ├── firebase.js   # Firebase bootstrap, anonymous sign-in, path helpers
│   ├── gemini.js     # Gemini REST client with retry and streaming-safe reads
│   └── localDB.js    # Firestore-shaped in-browser store for demo mode
├── hooks/
│   ├── useIdentity.js    # stable user id + editable display name + avatar
│   ├── useDocuments.js   # document list, active-doc subscription, debounced
│   │                     # collaborative save, presence heartbeat, versioning
│   └── useAI.js          # chat state, quick actions, apply-to-document flow
├── components/
│   ├── Sidebar.jsx        # workspace, search, doc lists, identity, dark toggle
│   ├── Editor.jsx         # title bar, stats, markdown toolbar, writing area
│   ├── PresenceIndicators.jsx
│   ├── VersionHistory.jsx # preview + restore modal
│   ├── ExportMenu.jsx     # markdown / text export dropdown
│   └── AIChat.jsx         # assistant panel with quick actions
└── utils/
    ├── avatars.js         # deterministic initials + color palette
    └── export.js          # blob downloads and share links
```

Both storage backends expose the same subscription-based API to `useDocuments`, so the UI is identical whether the app runs on Firebase or in local demo mode. Collaborative saves are debounced (800 ms), presence is a heartbeat with a time-to-live, and versions are captured transparently on every save.

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 18 or newer
- [npm](https://www.npmjs.com/)

### Run locally

```bash
git clone https://github.com/tahadeab/collab-editor.git
cd collab-editor
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000) in your browser. The app starts immediately in demo mode — no environment variables required.

### Enable Firebase (optional, for true multi-user collaboration)

1. Create a project at [Firebase Console](https://console.firebase.google.com) and register a Web app.
2. Add **Firestore Database** (start in production mode) and enable **Anonymous** sign-in under Authentication → Sign-in method.
3. Set these Firestore rules (restrict each user's private collection, keep the public collection readable by anyone):

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/private/{docId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    match /users/{userId}/public/{docId} {
      allow read: if true;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

4. Copy `.env.example` to `.env` and fill in your Firebase values:

```bash
cp .env.example .env
```

Restart the dev server; the app detects the configuration and switches to Firebase automatically.

### Enable the AI assistant (optional)

1. Get a free API key from [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Add it to `.env`:

```
VITE_GEMINI_API_KEY=your-key-here
```

Without a key the assistant still works in demo mode and explains what it would do.

### Production build

```bash
npm run build   # outputs to dist/
npm run preview # preview the production build
```

The output is a static bundle that can be deployed anywhere — Vercel, Netlify, GitHub Pages, or any static host.

## Environment Variables

| Variable | Required | Effect |
| --- | --- | --- |
| `VITE_FIREBASE_API_KEY` | No | Enables Firebase mode when all Firebase vars are set |
| `VITE_FIREBASE_AUTH_DOMAIN` | No | Same |
| `VITE_FIREBASE_PROJECT_ID` | No | Same |
| `VITE_FIREBASE_STORAGE_BUCKET` | No | Same |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | No | Same |
| `VITE_FIREBASE_APP_ID` | No | Same |
| `VITE_GEMINI_API_KEY` | No | Enables real AI responses |

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Build the production bundle |
| `npm run preview` | Serve the production build locally |

## License

This project is licensed under the [MIT License](LICENSE).

## Author

**Taha Deab** — [GitHub](https://github.com/tahadeab)
