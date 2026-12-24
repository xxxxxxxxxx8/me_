'use server';
import { z } from 'zod';
import { dbMode, getDb } from '@/lib/db';
import { allow, clientIp } from '@/lib/throttle';

export type ContactState = { ok?: true; error?: string; body?: string; replyTo?: string };

const Message = z.object({
  body: z.string().trim().min(10, 'Write a little more, at least ten characters.').max(5000, 'Keep it under 5,000 characters.'),
  replyTo: z.string().trim().max(200, 'That address is too long.'),
});

export async function sendMessage(_: ContactState, form: FormData): Promise<ContactState> {
  const given = { body: String(form.get('body') ?? ''), replyTo: String(form.get('replyTo') ?? '') };
  // Real visitors never see this field. Bots fill it, and get a polite nothing.
  if (form.get('website')) return { ok: true };
  const parsed = Message.safeParse(given);
  if (!parsed.success) return { ...given, error: parsed.error.issues[0]!.message };
  if (dbMode === 'readonly') return { ...given, error: 'The form is switched off right now. Use one of the links on this page instead.' };
  const gate = await allow('contact', await clientIp(), 4, 3600);
  if (!gate.ok) return { ...given, error: `That is a lot of messages. Try again in ${Math.ceil(gate.wait / 60)} minutes.` };
  await (await getDb()).q('insert into messages (reply_to, body) values ($1, $2)', [parsed.data.replyTo, parsed.data.body]);
  return { ok: true };
}
