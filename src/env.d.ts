/// <reference types="astro/client" />

declare const __BUILD_DEPLOY_CONTEXT__: string;

interface ImportMetaEnv {
  readonly BLOBS_REGION?: string;
  readonly BLOBS_ENV_SCOPE?: string;
  readonly SITE_URL?: string;
  readonly ADMIN_EMAIL?: string;
  readonly ADMIN_PASSWORD_HASH?: string;
  readonly ENABLED_CHARIOW_CURRENCIES?: string;
  readonly CHARIOW_ALLOWED_DOMAINS?: string;
  readonly NETLIFY_PURGE_TOKEN?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare namespace App {
  interface Locals {
    adminSession: {
      email: string;
      csrfToken: string;
    } | null;
    sessionToken: string | null;
  }
}
