# Presto

Presto is a presentation editor built with React and TypeScript. I built the frontend independently for practice using a former UNSW COMP6080 assignment spec.

You can create presentations, edit and reorder slides, add text, images, video and code, and preview the result. The editor includes selection tools, undo and redo, automatic saving, and revision history.

## Run locally

Install Node.js 20.19+ or 22.12+. Copy `.env.example` to `.env` to use the hosted backend, then run:

```sh
cp .env.example .env
npm install
npm run dev
```

The backend handles accounts and saved presentations. It is hosted separately, and its source code is not part of this repository. To use another backend, set its URL in `.env`:

```env
VITE_BACKEND_URL=https://your-backend.example.com
```

## Checks

```sh
npm test
npm run test:browser
npm run lint
npm run build
```

The browser tests use a mocked backend.
