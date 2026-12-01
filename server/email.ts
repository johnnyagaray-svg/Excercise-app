import nodemailer, { type Transporter } from 'nodemailer';

export type ResetPasswordPayload = {
  user: {
    email: string;
    name?: string | null;
  };
  url: string;
  token: string;
};

export type SendResetPassword = (data: ResetPasswordPayload) => Promise<void>;

export type VerificationEmailPayload = {
  user: {
    email: string;
    name?: string | null;
  };
  url: string;
  token: string;
};

export type SendVerificationEmail = (data: VerificationEmailPayload) => Promise<void>;

export function isSmtpConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(env.SMTP_HOST?.trim() && env.EMAIL_FROM?.trim());
}

function createSmtpTransporter(env: NodeJS.ProcessEnv = process.env): {
  transporter: Transporter;
  from: string;
} | null {
  const host = env.SMTP_HOST?.trim();
  const from = env.EMAIL_FROM?.trim();
  if (!host || !from) return null;

  const rawPort = env.SMTP_PORT?.trim();
  const port = rawPort ? Number(rawPort) : 587;
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error(`Invalid SMTP_PORT value: ${rawPort}`);
  }

  const secureEnv = env.SMTP_SECURE?.trim().toLowerCase();
  const secure = secureEnv === 'true' ? true : secureEnv === 'false' ? false : port === 465;

  const user = env.SMTP_USER?.trim();
  const pass = env.SMTP_PASS;

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: user && pass ? { user, pass } : undefined
  });

  return { transporter, from };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Builds the password reset email sender using SMTP when configured, or safe logging fallback otherwise.
 */
export function createResetPasswordSender(): SendResetPassword {
  const isProd = process.env.NODE_ENV === 'production';
  const smtp = createSmtpTransporter();

  if (smtp) {
    return async ({ user: recipient, url }) => {
      const greetingName = recipient.name?.trim() || 'there';
      const safeName = escapeHtml(greetingName);
      const safeUrl = escapeHtml(url);

      await smtp.transporter.sendMail({
        from: smtp.from,
        to: recipient.email,
        subject: 'Reset your Muscle House Pro password',
        text: [
          `Hi ${greetingName},`,
          '',
          'We received a request to reset your Muscle House Pro password.',
          `Use this link within 30 minutes to choose a new password: ${url}`,
          '',
          'If you did not request this, you can safely ignore this email.'
        ].join('\n'),
        html: [
          `<p>Hi ${safeName},</p>`,
          '<p>We received a request to reset your Muscle House Pro password.</p>',
          `<p><a href="${safeUrl}">Reset your password</a> (expires in 30 minutes).</p>`,
          '<p>If you did not request this, you can safely ignore this email.</p>'
        ].join('\n')
      });
    };
  }

  return async ({ user: recipient, url }) => {
    if (isProd) {
      console.error('[email] SMTP is not configured; cannot deliver password reset email');
      return;
    }
    console.info(`[dev-email] Password reset link for ${recipient.email}: ${url}`);
  };
}

/**
 * Builds the account verification email sender using SMTP when configured, or safe logging fallback otherwise.
 */
export function createVerificationEmailSender(): SendVerificationEmail {
  const isProd = process.env.NODE_ENV === 'production';
  const smtp = createSmtpTransporter();

  if (smtp) {
    return async ({ user: recipient, url }) => {
      const greetingName = recipient.name?.trim() || 'there';
      const safeName = escapeHtml(greetingName);
      const safeUrl = escapeHtml(url);

      await smtp.transporter.sendMail({
        from: smtp.from,
        to: recipient.email,
        subject: 'Verify your Muscle House Pro email',
        text: [
          `Hi ${greetingName},`,
          '',
          'Welcome to Muscle House Pro! Please verify your email address to activate your account:',
          url,
          '',
          'This link expires in 24 hours. If you did not create an account, you can safely ignore this email.'
        ].join('\n'),
        html: [
          `<p>Hi ${safeName},</p>`,
          '<p>Welcome to <strong>Muscle House Pro</strong>! Please verify your email address to activate your account.</p>',
          `<p><a href="${safeUrl}">Verify my email</a> (expires in 24 hours).</p>`,
          '<p>If you did not create an account, you can safely ignore this email.</p>'
        ].join('\n')
      });
    };
  }

  return async ({ user: recipient, url }) => {
    if (isProd) {
      console.error('[email] SMTP is not configured; cannot deliver verification email');
      return;
    }
    console.info(`[dev-email] Email verification link for ${recipient.email}: ${url}`);
  };
}
