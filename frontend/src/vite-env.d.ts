// The VITE_ variables that reach the browser (docs/style/frontend-style.md §11).
// None holds a secret. Each is read at build time: set it in .env for
// `docker compose` (compose.override.yaml, compose.prod.yaml) or in the shell.
interface ImportMetaEnv {
  /** FR-101: the data controller the Privacy page names; empty or unset: neutral wording. */
  readonly VITE_PRIVACY_CONTROLLER?: string;
  /** FR-101: how to reach the data controller, e.g. an email address. */
  readonly VITE_PRIVACY_CONTACT?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
