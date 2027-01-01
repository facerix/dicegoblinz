# Dice Goblinz

Dice Goblinz keeps Dark Matter 5e character sheets and provides a shared dice roller. The sheet includes Data and Technology (Intelligence) and Piloting (Dexterity). Character sheets and solo rolling work offline after the first visit. Create a dice room and send its invite link to share the latest 50 rolls with your party.

## Architecture

- **No frameworks, no bundler** - Pure vanilla TypeScript compiled with `tsc` to ES modules
- **Web Components** - Custom elements in `/components/` with Shadow DOM
- **Data Store** - Singleton `DataStore` (EventTarget) saves character sheets in the browser
- **Rooms** - Same-origin PHP API, with server-generated results and MySQL persistence
- **DOM Creation** - Use `h()` helper from `src/domUtils.ts` for all DOM manipulation
- **Service Workers** - Offline-first caching with automatic update notifications (authored in plain JS, not compiled)

## Requirements

- **Node 24+** (see `.nvmrc`). Tests run TypeScript directly via Node's built-in type stripping, which is on by default in Node 24.
- **PHP 8.4 with `pdo_mysql`** and a **MySQL 8** database to run the shared room API.

## Setup

```sh
pnpm install
git config core.hooksPath .githooks
```

This activates pre-commit hooks that run lint and format checks before each commit.

## Development

### Commands

- **`pnpm start` / `pnpm dev`** — watches TypeScript and assets, serves the frontend with live reload on port 8020, and sends room requests to the local PHP server
- **`pnpm build`** — one-shot `tsc` build + asset copy into `dist/`
- **`pnpm typecheck`** — type-check src and tests without emitting
- **`pnpm test`** — typecheck + run `node --test` against `.ts` files with the browser-specifier resolver
- **`pnpm lint` / `pnpm lint:fix`** — oxlint
- **`pnpm format` / `pnpm format:check`** — prettier
- **`pnpm serve`** — serve the built PWA and room API with the PHP development server
- **`pnpm deploy` / `pnpm deploy:dry-run`** — rsync the frontend, public PHP entry point, and Apache rules to `DEPLOY_TARGET` from `.env`

### How the build works

`tsc` reads source from the repo root (`index.ts`, `about.ts`, `src/**`, `components/**`) and emits compiled `.js` into `dist/` (preserving the tree). `scripts/copy-assets.mjs` copies the static files and stages `server/api/rooms.php` at `dist/api/rooms.php`. The web root is `dist/`, so absolute import paths in source (`/src/foo.js`, `/components/Foo.js`) resolve correctly.

Service workers (`sw.js`, `sw-dev.js`, `sw-core.js`, and `sw-resources.js`) are **not** compiled by `tsc` — they're hand-authored classic-worker JavaScript and are copied verbatim into `dist/`. Add app-specific cache entries to `sw-resources.js` instead of editing the shared resource lists in `sw-core.js`.

### Tests and browser-style imports

Tests run through `tests/register.mjs`, which installs `tests/browserSpecifierHooks.mjs`. The hook maps browser-absolute imports such as `/src/foo.js` and `/components/Foo.js` to the corresponding TypeScript source files so Node can execute tests without changing production imports.
Keep using `.ts` imports for direct test dependencies; the hook is for transitive app imports that use browser-style absolute `.js` paths.

## Coding Standards

- **TypeScript** - `strict: true`, `verbatimModuleSyntax: true`, `moduleResolution: "bundler"`
- **ES modules** - Always use `import`/`export`. Import paths use the `.js` extension (compiled output), e.g. `import { h } from '/src/domUtils.js'`. The test files are the one exception — they import `.ts` directly so Node can run them without a build step.
- **Private fields** - Use `#fieldName` for encapsulation
- **const > let** - Prefer `const`, avoid `var`
- **Arrow functions** - For callbacks
- **async/await** - For promises

## Project Structure

```
/
├── index.html/.ts             # Main entry point
├── about.html/.ts             # About page
├── main.css                   # Global styles
├── manifest.json              # PWA manifest
├── sw.js                      # Production service worker (hand-authored JS)
├── sw-dev.js                  # Development service worker (hand-authored JS)
├── sw-core.js                 # Shared service worker logic (hand-authored JS)
├── sw-resources.js            # App-specific service-worker resource extensions
├── tsconfig.json              # tsc config for src/components/entries
├── tsconfig.tests.json        # type-check-only config for tests
├── components/                # Web Components (Custom Elements)
│   ├── ConfirmationModal.ts
│   └── UpdateNotification.ts
├── src/                       # Core utilities
│   ├── DataStore.ts           # Singleton data store (localStorage)
│   ├── ServiceWorkerManager.ts # Service worker lifecycle
│   ├── domUtils.ts            # DOM helper functions (h() function)
│   ├── uuid.ts                # Thin wrapper over crypto.randomUUID()
│   └── globals.d.ts           # Ambient types for window-scoped state + custom events
├── scripts/
│   └── copy-assets.mjs        # Copies static files into dist/
├── tests/                     # node --test suites (TypeScript)
│   ├── register.mjs           # Registers the test module-resolution hook
│   └── browserSpecifierHooks.mjs # Maps browser `/src/*.js` imports to `.ts`
├── images/                    # SVG/PNG assets
├── fonts/                     # Optional font assets
├── icons/                     # PWA icons (referenced from manifest.json)
├── favicon.svg                # Browser favicon (scalable)
├── favicon.ico                # Legacy favicon
├── favicon-96x96.png          # 96×96 favicon
└── apple-touch-icon.png       # 180×180 iOS home-screen icon
```

(`dist/` is git-ignored; created by `pnpm build` or `pnpm dev`.)

## Running the shared roller

### Local development

1. Create an empty MySQL database. Apply [server/schema.sql](server/schema.sql) once using a user with permission to create tables. For example, run `mysql --host=127.0.0.1 --user=YOUR_SETUP_USER --password dicegoblinz < server/schema.sql`.
2. Copy [server/dicegoblinz-db.example.php](server/dicegoblinz-db.example.php) to `dicegoblinz-db.php` in the repo root and set the DSN, user, and password. Use a database user with `SELECT`, `INSERT`, and `UPDATE` on the app database. The config file is ignored by Git. Use `DICE_DB_CONFIG` to select another private config by absolute path.
3. Run `pnpm dev`, or `pnpm build` followed by `pnpm serve`. The browser connects to `http://127.0.0.1:8020` by default. Set `HOST` and `PORT` to change the browser address, or `DICE_PHP_PORT` to change the dev PHP port from 8085.

To verify persistence, create a room with a roll, restart the PHP process, and reopen the invite to check the roll history. The regular `pnpm test` covers the frontend without a running API. If another app has a service worker registered on port 8020, use a fresh preview origin such as `PORT=8087 pnpm dev`.

## Credits

Template created by [Rylee Corradini](https://www.facerix.com/about).
