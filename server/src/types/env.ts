export interface EnvVariables {
  DATABASE_URL: string;
  DIRECT_URL: string;
  PORT: number;
  CLIENT_URL: string;
  GITHUB_CLIENT_ID: string;
  GITHUB_CLIENT_SECRET: string;
  GITHUB_CALLBACK_URL: string;
  GITHUB_AUTHORIZATION_URL: string | undefined;
  GITHUB_TOKEN_URL: string | undefined;
  GITHUB_USER_PROFILE_URL: string | undefined;
  SESSION_SECRET: string;
}
