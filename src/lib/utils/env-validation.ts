type EnvVar = {
  key: string;
  required: boolean;
  description: string;
};

const CLIENT_ENV_VARS: EnvVar[] = [
  { key: 'NEXT_PUBLIC_FIREBASE_API_KEY', required: true, description: 'Firebase API Key' },
  { key: 'NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN', required: true, description: 'Firebase Auth Domain' },
  { key: 'NEXT_PUBLIC_FIREBASE_PROJECT_ID', required: true, description: 'Firebase Project ID' },
  { key: 'NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET', required: true, description: 'Firebase Storage Bucket' },
  { key: 'NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID', required: true, description: 'Firebase Messaging Sender ID' },
  { key: 'NEXT_PUBLIC_FIREBASE_APP_ID', required: true, description: 'Firebase App ID' },
];

const SERVER_ENV_VARS: EnvVar[] = [
  { key: 'FIREBASE_ADMIN_PROJECT_ID', required: true, description: 'Firebase Admin Project ID' },
  { key: 'FIREBASE_ADMIN_CLIENT_EMAIL', required: true, description: 'Firebase Admin Client Email' },
  { key: 'FIREBASE_ADMIN_PRIVATE_KEY', required: true, description: 'Firebase Admin Private Key' },
  { key: 'GITHUB_CLIENT_ID', required: true, description: 'GitHub OAuth Client ID' },
  { key: 'GITHUB_CLIENT_SECRET', required: true, description: 'GitHub OAuth Client Secret' },
  { key: 'PIXELLAB_API_KEY', required: false, description: 'PixelLab API Key (optional if using MCP)' },
  { key: 'ANTHROPIC_API_KEY', required: false, description: 'Anthropic API Key for narrative generation' },
];

export function validateClientEnv(): { valid: boolean; missing: string[] } {
  const missing = CLIENT_ENV_VARS
    .filter(v => v.required && !process.env[v.key])
    .map(v => `${v.key} (${v.description})`);
  return { valid: missing.length === 0, missing };
}

export function validateServerEnv(): { valid: boolean; missing: string[] } {
  const missing = SERVER_ENV_VARS
    .filter(v => v.required && !process.env[v.key])
    .map(v => `${v.key} (${v.description})`);
  return { valid: missing.length === 0, missing };
}

export function validateAllEnv(): void {
  const client = validateClientEnv();
  const server = validateServerEnv();
  const allMissing = [...client.missing, ...server.missing];

  if (allMissing.length > 0) {
    console.warn(
      `[Dev-Verse City] Missing environment variables:\n${allMissing.map(m => `  - ${m}`).join('\n')}\n` +
      `Copy .env.example to .env.local and fill in the values.`
    );
  }
}
