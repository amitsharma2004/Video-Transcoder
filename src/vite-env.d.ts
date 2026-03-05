/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Cognito User Pool ID  e.g. us-east-1_XXXXXXXXX */
  readonly VITE_COGNITO_USER_POOL_ID: string;
  /** Cognito App Client ID */
  readonly VITE_COGNITO_CLIENT_ID: string;
  /** API Gateway base URL (no trailing slash) */
  readonly VITE_API_GATEWAY_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
