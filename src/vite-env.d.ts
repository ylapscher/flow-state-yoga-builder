/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Neon database URL without credentials, e.g. https://ep-x.us-east-2.aws.neon.tech/neondb */
  readonly VITE_NEON_DATABASE_URL?: string;
}
