'use client';

import type { Schemas } from '@atarah/api-contracts';
import { useActionState } from 'react';
import {
  savePreferencesAction,
  setVisibilityAction,
  updateProfileAction,
  type FormState,
} from '@/app/actions';

const initial: FormState = {};

function Status({ state }: { state: FormState }) {
  return (
    <div aria-live="polite">
      {state.error ? (
        <p className="error" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.ok ? <p className="success">{state.ok}</p> : null}
    </div>
  );
}

export function ProfileForm({ profile }: { profile: Schemas['OwnProfileDto'] }) {
  const [state, action, pending] = useActionState(updateProfileAction, initial);
  const links = [...profile.links, ...Array.from({ length: 8 }, () => null)].slice(0, 8);
  return (
    <form className="form" action={action}>
      <div className="field">
        <label htmlFor="displayName">Display name</label>
        <input
          id="displayName"
          name="displayName"
          type="text"
          defaultValue={profile.displayName}
          minLength={2}
          maxLength={60}
          required
        />
      </div>
      <div className="field">
        <label htmlFor="headline">Headline</label>
        <input id="headline" name="headline" type="text" defaultValue={profile.headline ?? ''} maxLength={80} />
        <span className="hint">Up to 80 characters.</span>
      </div>
      <div className="field">
        <label htmlFor="bio">Bio</label>
        <textarea id="bio" name="bio" defaultValue={profile.bio ?? ''} maxLength={160} />
        <span className="hint">Up to 160 characters.</span>
      </div>
      <div className="check">
        <input
          id="openToCommissions"
          name="openToCommissions"
          type="checkbox"
          defaultChecked={profile.openToCommissions}
        />
        <label htmlFor="openToCommissions">Open to commissions</label>
      </div>
      <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
        <legend>Links (up to 8, https only)</legend>
        {links.map((l, i) => (
          <div key={i} style={{ display: 'grid', gap: 8, gridTemplateColumns: '1fr 2fr', marginBottom: 8 }}>
            <input
              aria-label={`Link ${i + 1} label`}
              name={`linkLabel${i}`}
              type="text"
              defaultValue={l?.label ?? ''}
              placeholder="Label"
            />
            <input
              aria-label={`Link ${i + 1} address`}
              name={`linkUrl${i}`}
              type="text"
              defaultValue={l?.url ?? ''}
              placeholder="https://"
            />
          </div>
        ))}
      </fieldset>
      <Status state={state} />
      <button className="btn btn-primary" type="submit" disabled={pending}>
        {pending ? 'Saving…' : 'Save profile'}
      </button>
    </form>
  );
}

const SECTION_LABELS: Record<string, string> = {
  BIO: 'Bio',
  LOCATION: 'Location',
  PORTFOLIO: 'Portfolio',
  SKILLS: 'Skills',
  EXPERIENCE: 'Experience',
  SERVICES: 'Services',
  LINKS: 'Links',
  CONTACT: 'Contact details',
};

function VisibilityRow({ section, visibility }: { section: string; visibility: string }) {
  const [state, action, pending] = useActionState(setVisibilityAction, initial);
  const label = SECTION_LABELS[section] ?? section;
  return (
    <tr>
      <th scope="row">{label}</th>
      <td>
        <form action={action} style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <input type="hidden" name="section" value={section} />
          <label className="sr-only" htmlFor={`vis-${section}`}>
            Who can see {label}
          </label>
          <select id={`vis-${section}`} name="visibility" defaultValue={visibility} style={{ minHeight: 44 }}>
            <option value="PUBLIC">Everyone (public web)</option>
            <option value="MEMBERS">Members only</option>
            <option value="PRIVATE">Only me</option>
          </select>
          <button className="btn btn-secondary btn-small" type="submit" disabled={pending}>
            {pending ? 'Saving…' : 'Update'}
          </button>
          <span aria-live="polite" className="meta">
            {state.error ?? state.ok ?? ''}
          </span>
        </form>
      </td>
    </tr>
  );
}

export function VisibilityTable({ sections }: { sections: Schemas['SectionVisibilityDto'][] }) {
  return (
    <table className="table">
      <caption className="sr-only">Who can see each section of your public profile</caption>
      <thead>
        <tr>
          <th scope="col">Section</th>
          <th scope="col">Visible to</th>
        </tr>
      </thead>
      <tbody>
        {sections.map((s) => (
          <VisibilityRow key={s.section} section={s.section} visibility={s.visibility} />
        ))}
      </tbody>
    </table>
  );
}

const CATEGORY_LABELS: Record<string, string> = {
  OPPORTUNITIES: 'Opportunities',
  MENTORSHIP: 'Mentorship',
  COMMUNITY: 'Community',
  LEARNING: 'Learning',
  PROFILE: 'Profile and verification',
  MARKETPLACE: 'Marketplace',
  SYSTEM: 'Account and system',
};

export function PreferencesForm({ preferences }: { preferences: Schemas['PreferenceDto'][] }) {
  const [state, action, pending] = useActionState(savePreferencesAction, initial);
  return (
    <form action={action}>
      <table className="table">
        <caption className="sr-only">Notification channels per category</caption>
        <thead>
          <tr>
            <th scope="col">Category</th>
            <th scope="col">Push</th>
            <th scope="col">Email</th>
          </tr>
        </thead>
        <tbody>
          {preferences.map((p) => {
            const label = CATEGORY_LABELS[p.category] ?? p.category;
            return (
              <tr key={p.category}>
                <th scope="row">{label}</th>
                <td>
                  <input
                    type="checkbox"
                    name={`push_${p.category}`}
                    defaultChecked={p.pushEnabled}
                    aria-label={`Push notifications for ${label}`}
                    style={{ width: 22, height: 22 }}
                  />
                </td>
                <td>
                  <input
                    type="checkbox"
                    name={`email_${p.category}`}
                    defaultChecked={p.emailEnabled}
                    aria-label={`Email for ${label}`}
                    style={{ width: 22, height: 22 }}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <Status state={state} />
      <button className="btn btn-primary" type="submit" disabled={pending} style={{ marginTop: 16 }}>
        {pending ? 'Saving…' : 'Save settings'}
      </button>
    </form>
  );
}
