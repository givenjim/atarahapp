/** Maps what Supabase Auth says to wording a member can act on. Never reveals whether an account exists. */
interface AuthLikeError {
  code?: string;
  status?: number;
  message?: string;
}

const RATE_LIMITED = 'Too many attempts. Wait a few minutes and try again.';

export function authMessage(error: AuthLikeError, step: 'sign-in' | 'sign-up' | 'verify'): string {
  switch (error.code) {
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
    case 'over_sms_send_rate_limit':
      return RATE_LIMITED;
    case 'email_not_confirmed':
      return 'Confirm your email address first: use the code we sent you.';
    case 'weak_password':
      return 'Choose a stronger password (at least 8 characters, hard to guess).';
    case 'otp_expired':
    case 'otp_disabled':
      return 'That code has expired. Ask for a new one.';
    case 'user_banned':
      return 'This account is suspended.';
    default:
      if (error.status === 429) return RATE_LIMITED;
      if (error.status && error.status >= 500) return 'Atarah is unavailable right now. Try again shortly.';
      if (step === 'sign-in') return 'That email and password do not match an Atarah account.';
      if (step === 'verify') return 'That code is not valid. Check your email and try again.';
      return 'We could not create the account. Check your details and try again.';
  }
}
