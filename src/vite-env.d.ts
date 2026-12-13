/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** OAuth Client ID of the site, set at build time (GitHub Actions variable GOOGLE_CLIENT_ID). Public by design, not a secret. */
  readonly VITE_GOOGLE_CLIENT_ID?: string;
}

/** package.json version, injected by Vite at build time. */
declare const __APP_VERSION__: string;
