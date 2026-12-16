'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { authMessage } from '@/lib/member/auth-errors';
import { safeNext } from '@/lib/member/next';
import { errorOf, memberApi } from '@/lib/member/api';
import { supabaseServer } from '@/lib/supabase/server';
import { api } from '@/lib/api';

export interface FormState {
  error?: string;
  ok?: string;
}

const text = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function signInAction(_: FormState, formData: FormData): Promise<FormState> {
  const email = text(formData, 'email').toLowerCase();
  const password = String(formData.get('password') ?? '');
  if (!EMAIL.test(email) || !password) return { error: 'Enter your email address and password.' };
  const supabase = await supabaseServer();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: authMessage(error, 'sign-in') };
  redirect(safeNext(text(formData, 'next')));
}

export async function signUpAction(_: FormState, formData: FormData): Promise<FormState> {
  const fullName = text(formData, 'fullName');
  const email = text(formData, 'email').toLowerCase();
  const password = String(formData.get('password') ?? '');
  if (fullName.length < 2) return { error: 'Enter your full name.' };
  if (!EMAIL.test(email)) return { error: 'Enter a valid email address.' };
  if (password.length < 8) return { error: 'Choose a password of at least 8 characters.' };
  if (formData.get('terms') !== 'on') {
    return { error: 'Accept the terms of service and privacy notice to continue.' };
  }
  // Record the version of the terms the member saw, as the app does (DRAFT versions until the owner publishes).
  const [terms, privacy] = await Promise.all([api.legal('TERMS'), api.legal('PRIVACY')]).catch(
    () => [null, null] as const,
  );
  const supabase = await supabaseServer();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        terms_version: terms?.data.version ?? 'unknown',
        privacy_version: privacy?.data.version ?? 'unknown',
      },
    },
  });
  if (error) return { error: authMessage(error, 'sign-up') };
  // With confirmation on, an existing address comes back as an obfuscated user with no identities.
  if (data.user && data.user.identities?.length === 0) {
    return { error: 'That email already has an Atarah account. Sign in instead.' };
  }
  redirect(`/join/verify?email=${encodeURIComponent(email)}`);
}

export async function verifyAction(_: FormState, formData: FormData): Promise<FormState> {
  const email = text(formData, 'email').toLowerCase();
  const token = text(formData, 'code').replace(/\s/g, '');
  if (!EMAIL.test(email) || !/^\d{6}$/.test(token)) return { error: 'Enter the 6-digit code from your email.' };
  const supabase = await supabaseServer();
  const { error } = await supabase.auth.verifyOtp({ email, token, type: 'signup' });
  if (error) return { error: authMessage(error, 'verify') };
  redirect('/account');
}

export async function resendAction(_: FormState, formData: FormData): Promise<FormState> {
  const email = text(formData, 'email').toLowerCase();
  if (!EMAIL.test(email)) return { error: 'Enter a valid email address.' };
  const supabase = await supabaseServer();
  const { error } = await supabase.auth.resend({ type: 'signup', email });
  if (error) return { error: authMessage(error, 'verify') };
  return { ok: 'We sent a new code. It can take a minute to arrive.' };
}

export async function signOutAction(): Promise<void> {
  const supabase = await supabaseServer();
  await supabase.auth.signOut();
  redirect('/');
}

// ---- member data (every call goes through the NestJS API with the member's token) ----------------------------

function failed(error: unknown, response: Response): FormState {
  if (response.status === 401) redirect('/sign-in?next=/account');
  return { error: errorOf(error, response).message };
}

export async function updateProfileAction(_: FormState, formData: FormData): Promise<FormState> {
  const links: Array<{ label: string; url: string }> = [];
  for (let i = 0; i < 8; i++) {
    const label = text(formData, `linkLabel${i}`);
    const url = text(formData, `linkUrl${i}`);
    if (label || url) links.push({ label, url });
  }
  const { error, response } = await memberApi().PATCH('/api/v1/me/profile', {
    body: {
      displayName: text(formData, 'displayName'),
      headline: text(formData, 'headline'),
      bio: text(formData, 'bio'),
      openToCommissions: formData.get('openToCommissions') === 'on',
      links,
    },
  });
  if (error) return failed(error, response);
  revalidatePath('/account');
  return { ok: 'Profile saved.' };
}

const VISIBILITIES = ['PUBLIC', 'MEMBERS', 'PRIVATE'] as const;
const SECTIONS = ['BIO', 'LOCATION', 'PORTFOLIO', 'SKILLS', 'EXPERIENCE', 'SERVICES', 'LINKS', 'CONTACT'] as const;

export async function setVisibilityAction(_: FormState, formData: FormData): Promise<FormState> {
  const section = SECTIONS.find((s) => s === text(formData, 'section'));
  const visibility = VISIBILITIES.find((v) => v === text(formData, 'visibility'));
  if (!section || !visibility) return { error: 'Choose who can see this section.' };
  const { error, response } = await memberApi().PATCH('/api/v1/me/passport/visibility', {
    body: { section, visibility },
  });
  if (error) return failed(error, response);
  revalidatePath('/account');
  return { ok: 'Visibility updated.' };
}

const SAVED_KINDS = ['ARTICLE', 'POST', 'LEARNING', 'CREATIVE', 'OPPORTUNITY', 'LISTING', 'MENTOR'] as const;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function unsaveAction(formData: FormData): Promise<void> {
  const type = SAVED_KINDS.find((k) => k === text(formData, 'type'));
  const id = text(formData, 'id');
  if (!type || !UUID.test(id)) return;
  const { error, response } = await memberApi().DELETE('/api/v1/me/saved/{type}/{id}', {
    params: { path: { type, id } },
  });
  if (error && response.status === 401) redirect('/sign-in?next=/account/saved');
  revalidatePath('/account/saved');
}

const CATEGORIES = ['OPPORTUNITIES', 'MENTORSHIP', 'COMMUNITY', 'LEARNING', 'PROFILE', 'MARKETPLACE', 'SYSTEM'] as const;

export async function savePreferencesAction(_: FormState, formData: FormData): Promise<FormState> {
  const preferences = CATEGORIES.map((category) => ({
    category,
    pushEnabled: formData.get(`push_${category}`) === 'on',
    emailEnabled: formData.get(`email_${category}`) === 'on',
  }));
  const { error, response } = await memberApi().PUT('/api/v1/notifications/preferences', {
    body: { preferences },
  });
  if (error) return failed(error, response);
  revalidatePath('/account/notifications');
  return { ok: 'Notification settings saved.' };
}
