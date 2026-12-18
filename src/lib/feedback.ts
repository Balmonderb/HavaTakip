import { request } from './http.ts';

export type FeedbackType = 'suggestion' | 'bug';
export type Feedback = { message: string; type: FeedbackType; version: string; date: string };

/** Google Formu: gonderim adresi ve her alanin `entry.NNN` adi. */
export type FeedbackForm = { action: string; fields: Record<keyof Feedback, string> };

const PLACEHOLDERS: Record<string, keyof Feedback> = {
  MESSAGE: 'message',
  TYPE: 'type',
  VERSION: 'version',
  DATE: 'date',
};

/**
 * Google Forms'un "Onceden doldurulmus baglanti"sindan formu cozer. Baglantida her alan
 * yer tutucuyla doldurulmus olmali: MESSAGE, TYPE, VERSION, DATE (bkz. README).
 */
export function parseFeedbackForm(prefilled: string | undefined): FeedbackForm | null {
  if (!prefilled) return null;
  try {
    const url = new URL(prefilled.trim());
    const match = url.pathname.match(/^\/forms\/d\/e\/([\w-]+)\//);
    if (url.hostname !== 'docs.google.com' || !match) return null;
    const fields: Partial<Record<keyof Feedback, string>> = {};
    url.searchParams.forEach((value, name) => {
      const field = PLACEHOLDERS[value.trim().toUpperCase()];
      if (field && name.startsWith('entry.')) fields[field] = name;
    });
    if (Object.keys(PLACEHOLDERS).some((p) => !fields[PLACEHOLDERS[p]])) return null;
    return {
      action: `https://docs.google.com/forms/d/e/${match[1]}/formResponse`,
      fields: fields as FeedbackForm['fields'],
    };
  } catch {
    return null;
  }
}

/** Formu ekranda gostermeden, arka planda gonderir. */
export async function sendFeedback(form: FeedbackForm, feedback: Feedback): Promise<void> {
  const body = (Object.keys(form.fields) as (keyof Feedback)[])
    .map((field) => `${encodeURIComponent(form.fields[field])}=${encodeURIComponent(feedback[field])}`)
    .join('&');
  const response = await request(form.action, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!response.ok) throw new Error(`Google Forms: HTTP ${response.status}`);
}

export const FEEDBACK_FORM = parseFeedbackForm(process.env.EXPO_PUBLIC_FEEDBACK_FORM_URL);
