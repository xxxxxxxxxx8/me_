import type { Metadata } from 'next';
import { newPost } from '../../../actions';
import { requireAdmin } from '@/lib/auth';
import { REPO_KEYS, REPOS } from '@/lib/repos';

export const metadata: Metadata = { title: 'New write-up' };

export default async function NewPost() {
  await requireAdmin();
  return (
    <>
      <div className="head"><h1>What did you break?</h1></div>
      <form action={newPost}>
        <ul className="choose">
          {REPO_KEYS.map((r) => <li key={r}><button name="repo" value={r}><b>{REPOS[r].name}</b><span>{REPOS[r].intro}</span></button></li>)}
        </ul>
      </form>
    </>
  );
}
