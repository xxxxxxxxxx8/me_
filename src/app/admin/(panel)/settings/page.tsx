import type { Metadata } from 'next';
import { HiddenWords, SettingsEditor } from '@/components/admin/settings-editor';
import { codeIsRequired, requireAdmin } from '@/lib/auth';
import { adminMedia, adminSettings, hiddenWords } from '@/lib/data';

export const metadata: Metadata = { title: 'Settings' };

export default async function SettingsPage() {
  await requireAdmin();
  const [settings, images, words] = await Promise.all([adminSettings(), adminMedia(), hiddenWords()]);
  return (
    <>
      <div className="head"><h1>Settings</h1></div>
      <HiddenWords words={words} />
      <SettingsEditor settings={settings} images={images} />
      <section className="panel">
        <h2>Safety</h2>
        <p>You stay signed in on this device for 30 days, or until you sign out. A new password ends every session, on every device. {codeIsRequired() ? 'Sign-in asks for a code from your authenticator app.' : 'Sign-in only asks for a password. Set ADMIN_TOTP_SECRET to ask for a code as well.'}</p>
        <div className="btns">
          <a className="btn is-quiet" href="/admin/backup.json" download>Download a backup</a>
        </div>
        <p className="hint">The backup holds write-ups, drafts with your private notes, projects and settings. Keep it off public places.</p>
      </section>
    </>
  );
}
