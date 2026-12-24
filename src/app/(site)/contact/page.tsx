import type { Metadata } from 'next';
import { SmartLink } from '@/components/smart-link';
import { getSettings } from '@/lib/data';
import { dbMode } from '@/lib/db';
import { safeHref } from '@/lib/urls';
import { ContactForm } from './form';

export const metadata: Metadata = { title: 'Contact', alternates: { canonical: '/contact' } };

export default async function Contact() {
  const { links } = await getSettings();
  const usable = links.filter((l) => safeHref(l.url));
  const canStore = dbMode !== 'readonly';
  return (
    <div className="page">
      <header className="page-head">
        <h1>Contact</h1>
        <p>Want something tested, or found a mistake in a write-up? {canStore ? 'This goes straight to me. The form stores what you type here and nothing else.' : 'The form is switched off right now, so please use a link below.'}</p>
      </header>
      <div className="contact">
        {canStore ? <ContactForm /> : null}
        {usable.length ? (
          <div className="contact-links">
            <h2>Elsewhere</h2>
            <ul>{usable.map((l) => <li key={l.url}><SmartLink href={safeHref(l.url)}>{l.label}</SmartLink></li>)}</ul>
          </div>
        ) : null}
      </div>
    </div>
  );
}
