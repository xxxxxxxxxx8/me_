import Link from 'next/link';
import { ReadsChart } from '@/components/admin/reads-chart';
import { describeAgent } from '@/lib/agent';
import { requireAdmin } from '@/lib/auth';
import { adminPosts, overview } from '@/lib/data';

const when = (iso: string) => `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`;

export default async function Overview() {
  await requireAdmin();
  const [o, posts] = await Promise.all([overview(), adminPosts()]);
  const drafts = posts.filter((p) => p.status === 'draft');
  const title = new Map(posts.map((p) => [`${p.repo}/${p.slug}`, p.title]));
  const busiest = Math.max(1, ...o.top.map((t) => t.n));
  return (
    <>
      <div className="head"><h1>Overview</h1><Link className="btn is-main" href="/admin/posts/new">New write-up</Link></div>
      <dl className="tiles">
        <div><dt>Published</dt><dd><Link href="/admin/posts?show=published">{o.published}</Link></dd></div>
        <div><dt>Drafts</dt><dd><Link href="/admin/posts?show=drafts">{o.drafts}</Link></dd></div>
        <div><dt>Unread messages</dt><dd><Link href="/admin/messages">{o.unread}</Link></dd></div>
        <div className={o.failed ? 'is-alert' : ''}><dt>Failed sign-ins today</dt><dd>{o.failed}</dd></div>
      </dl>

      {o.reads.some((r) => r.n) ? <ReadsChart data={o.reads} /> : (
        <section className="chart"><h2>Reads in the last 30 days</h2><p className="nothing">None yet. A read counts once somebody stays on a write-up for a few seconds.</p></section>
      )}

      <div className="two">
        <section>
          <h2>Most read this month</h2>
          {o.top.length ? (
            <ol className="ranks">
              {o.top.map((t) => (
                <li key={t.path}>
                  <span>{title.get(t.path) ?? t.path}</span><b>{t.n}</b>
                  <svg className="rank-bar" viewBox="0 0 100 4" preserveAspectRatio="none" aria-hidden="true"><rect width={(t.n / busiest) * 100} height="4" /></svg>
                </li>
              ))}
            </ol>
          ) : <p className="nothing">Nothing to rank yet.</p>}
        </section>
        <section>
          <h2>Drafts waiting for you</h2>
          {drafts.length ? (
            <ul className="plain">
              {drafts.slice(0, 6).map((p) => <li key={p.id}><Link href={`/admin/posts/${p.id}`}>{p.title || 'Untitled draft'}</Link>{p.notes.startsWith('DRAFT') ? <small>{p.notes.split('. ')[0]!.replace('DRAFT, p', 'P')}.</small> : null}</li>)}
            </ul>
          ) : <p className="nothing">No drafts. Everything you wrote is public.</p>}
        </section>
      </div>

      <section>
        <h2>Latest sign-ins</h2>
        <div className="scroll" tabIndex={0} role="region" aria-label="Latest sign-ins">
          <table className="grid">
            <thead><tr><th scope="col">When</th><th scope="col">Result</th><th scope="col">Browser</th><th scope="col">Address</th></tr></thead>
            <tbody>
              {o.signIns.map((s) => (
                <tr key={s.at + s.ip}><td>{when(s.at)}</td><td>{s.ok ? 'Signed in' : <b className="bad">Refused</b>}</td><td title={s.agent}>{describeAgent(s.agent)}</td><td>{s.ip}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="hint">Kept for 30 days. Not you? Run npm run admin:password and set the new hash. That ends every open session as well.</p>
      </section>
    </>
  );
}
