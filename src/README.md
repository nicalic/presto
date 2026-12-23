# Source structure

Group code by the part of the application that owns it:

- `auth/`: authentication state, login and registration, route protection, and logout.
- `dashboard/`: presentation cards and presentation creation.
- `editor/`: the presentation editing page, controls, element forms, gestures, and undo history.
  - `components/`: editor toolbars, panels, and canvas controls.
  - `elements/`: editable element wrappers and form-to-element conversion.
  - `hooks/`: editor actions, keyboard shortcuts, and transform integration.
  - `history/`: session-only undo and redo.
  - `pages/`: the routed editing screen and its layout styles.
- `slides/`: slide backgrounds, element schemas and content, and read-only rendering shared by previews and thumbnails.
- `preview/`: the fullscreen preview page and opening previews after pending saves finish.
- `presentations/`: presentation schemas, store access, shared session state, autosave, change merging, and persisted revision snapshots.
- `media/`: image-file reading and upload controls shared by the dashboard and editor.
- `pages/`: the public landing page.

Keep styles next to their components and tests in the owning area's `tests/` directory. Presentation-management integration tests stay in `presentations/tests/` because they span the dashboard and editor. Browser interaction tests remain in `frontend/browser-tests/`.

`App.tsx` composes routes and providers. Editing controls belong in `editor/`; content used by both thumbnails and previews belongs in `slides/`. Persisted revision data belongs in `presentations/`, while the revision-history panel belongs in `editor/`.
