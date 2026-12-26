# Presto

Presto is a React and TypeScript presentation editor. It supports slide and element editing, previews, revision history, and saving presentations through a separate backend.

## Run locally

Use Node.js 20.19+ or 22.12+ and install dependencies with `npm install`. Start the backend on port 5005, then run `npm run dev` to serve the frontend on port 3000. To use another backend origin, copy `.env.example` to `.env` and set `VITE_BACKEND_URL`.

The backend port used when `VITE_BACKEND_URL` is unset is defined in `backend.config.json`.

## Checks

- `npm run build`: typecheck and build the production bundle
- `npm run lint`: run ESLint
- `npm test`: run Vitest unit and component tests
- `npm run test:browser`: run Playwright interaction tests (backend requests are mocked)
- `npm run format:check`: check formatting

See [src/README.md](src/README.md) for the source layout.
