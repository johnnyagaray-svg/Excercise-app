import { betterAuth } from 'better-auth';
import type { Pool } from 'pg';
import {
  isSmtpConfigured,
  type SendResetPassword,
  type SendVerificationEmail
} from './email.js';

export type SocialProviderId = 'google' | 'facebook' | 'apple';

export type EnabledSocialProviders = Record<SocialProviderId, boolean>;

export type SocialProviderConfig = {
  google?: {
    clientId: string;
    clientSecret: string;
  };
  facebook?: {
    clientId: string;
    clientSecret: string;
  };
  apple?: {
    clientId: string;
    clientSecret: string;
    appBundleIdentifier?: string;
  };
};

export type CreateAuthOptions = {
  pool: Pool;
  baseURL: string;
  secret: string;
  trustedOrigins: string[];
  sendResetPassword: SendResetPassword;
  sendVerificationEmail?: SendVerificationEmail;
  requireEmailVerification?: boolean;
  socialProviders?: SocialProviderConfig;
  onUserCreated?: (userId: string) => void | Promise<void>;
  onSessionCreated?: (userId: string) => void | Promise<void>;
};

/**
 * Resolves whether email verification should be enforced on sign-up/sign-in.
 * Explicit `REQUIRE_EMAIL_VERIFICATION` wins; otherwise it auto-enables whenever SMTP is configured.
 */
export function resolveRequireEmailVerification(
  env: NodeJS.ProcessEnv = process.env
): boolean {
  const raw = env.REQUIRE_EMAIL_VERIFICATION?.trim().toLowerCase();
  if (raw === 'true' || raw === '1') return true;
  if (raw === 'false' || raw === '0') return false;
  return isSmtpConfigured(env);
}

/**
 * Resolves configured Google, Facebook, and Apple OAuth credentials from environment variables.
 */
export function resolveSocialProvidersFromEnv(
  env: NodeJS.ProcessEnv = process.env
): { config: SocialProviderConfig; enabled: EnabledSocialProviders } {
  const config: SocialProviderConfig = {};

  const googleClientId = env.GOOGLE_CLIENT_ID?.trim();
  const googleClientSecret = env.GOOGLE_CLIENT_SECRET?.trim();
  if (googleClientId && googleClientSecret) {
    config.google = {
      clientId: googleClientId,
      clientSecret: googleClientSecret
    };
  }

  const facebookClientId = env.FACEBOOK_CLIENT_ID?.trim();
  const facebookClientSecret = env.FACEBOOK_CLIENT_SECRET?.trim();
  if (facebookClientId && facebookClientSecret) {
    config.facebook = {
      clientId: facebookClientId,
      clientSecret: facebookClientSecret
    };
  }

  const appleClientId = env.APPLE_CLIENT_ID?.trim();
  const appleClientSecret = env.APPLE_CLIENT_SECRET?.trim();
  const appleBundleId = env.APPLE_APP_BUNDLE_IDENTIFIER?.trim();
  if (appleClientId && appleClientSecret) {
    config.apple = appleBundleId
      ? {
          clientId: appleClientId,
          clientSecret: appleClientSecret,
          appBundleIdentifier: appleBundleId
        }
      : {
          clientId: appleClientId,
          clientSecret: appleClientSecret
        };
  }

  return {
    config,
    enabled: {
      google: Boolean(config.google),
      facebook: Boolean(config.facebook),
      apple: Boolean(config.apple)
    }
  };
}

async function runSafeLifecycleHook(
  hookName: string,
  callback: ((userId: string) => void | Promise<void>) | undefined,
  userId: string
): Promise<void> {
  if (!callback) return;
  try {
    await callback(userId);
  } catch (error) {
    console.error(`[auth] ${hookName} hook failed:`, error);
  }
}

/**
 * Creates a configured Better Auth instance backed by the PostgreSQL pool.
 */
export function createAuth({
  pool,
  baseURL,
  secret,
  trustedOrigins,
  sendResetPassword,
  sendVerificationEmail,
  requireEmailVerification = false,
  socialProviders,
  onUserCreated,
  onSessionCreated
}: CreateAuthOptions) {
  const hasSocialProviders = Boolean(
    socialProviders && Object.keys(socialProviders).length > 0
  );
  const resolvedTrustedOrigins = Array.from(
    new Set([
      ...trustedOrigins,
      ...(socialProviders?.apple ? ['https://appleid.apple.com'] : [])
    ])
  );
  const databaseHooks =
    onUserCreated || onSessionCreated
      ? {
          ...(onUserCreated
            ? {
                user: {
                  create: {
                    after: async (user: { id: string }) => {
                      await runSafeLifecycleHook('onUserCreated', onUserCreated, user.id);
                    }
                  }
                }
              }
            : {}),
          ...(onSessionCreated
            ? {
                session: {
                  create: {
                    after: async (session: { userId: string }) => {
                      await runSafeLifecycleHook('onSessionCreated', onSessionCreated, session.userId);
                    }
                  }
                }
              }
            : {})
        }
      : undefined;

  return betterAuth({
    database: pool,
    baseURL,
    secret,
    trustedOrigins: resolvedTrustedOrigins,
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      requireEmailVerification,
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: 1800,
      sendResetPassword: async ({ user, url, token }) => {
        await sendResetPassword({
          user: { email: user.email, name: user.name },
          url,
          token
        });
      }
    },
    ...(sendVerificationEmail
      ? {
          emailVerification: {
            sendOnSignUp: true,
            autoSignInAfterVerification: true,
            expiresIn: 60 * 60 * 24,
            sendVerificationEmail: async ({ user, url, token }) => {
              await sendVerificationEmail({
                user: { email: user.email, name: user.name },
                url,
                token
              });
            }
          }
        }
      : {}),
    ...(hasSocialProviders ? { socialProviders } : {}),
    ...(databaseHooks ? { databaseHooks } : {}),
    advanced: {
      useSecureCookies: baseURL.startsWith('https://')
    }
  });
}

export type AuthInstance = ReturnType<typeof createAuth>;
