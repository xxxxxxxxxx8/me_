import Link from 'next/link';
import { signOutAction } from '@/app/admin/actions';
import { requireAdmin } from '@/lib/auth';
import { overview } from '@/lib/data';
import { PanelNav } from '@/components/admin/panel-nav';

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const { unread, drafts } = await overview();
  return (
    <>
      <a className="skip" href="#main">Skip to the content</a>
      <header className="side">
        <Link className="side-name" href="/admin">Dashboard</Link>
        <PanelNav unread={unread} drafts={drafts} />
        <div className="side-foot">
          <Link href="/" target="_blank">Open the site</Link>
          <form action={signOutAction}><button className="btn is-quiet is-small">Sign out</button></form>
        </div>
      </header>
      <main id="main" className="panel-main" tabIndex={-1}>{children}</main>
    </>
  );
}
