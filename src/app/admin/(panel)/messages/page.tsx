import type { Metadata } from 'next';
import { messageAction } from '../../actions';
import { requireAdmin } from '@/lib/auth';
import { adminMessages } from '@/lib/data';

export const metadata: Metadata = { title: 'Messages' };

export default async function Messages() {
  await requireAdmin();
  const messages = await adminMessages();
  return (
    <>
      <div className="head"><h1>Messages</h1></div>
      <p className="hint">Sent through the contact form by people you may not know. Links are shown as plain text on purpose.</p>
      {messages.length ? (
        <ul className="letters">
          {messages.map((m) => (
            <li key={m.id} className={m.readAt ? '' : 'is-new'}>
              <p className="letter-meta">{m.readAt ? '' : <b>New. </b>}{m.createdAt.slice(0, 10)} {m.createdAt.slice(11, 16)} UTC{m.replyTo ? <>, reply to <b>{m.replyTo}</b></> : ', no reply address'}</p>
              <p className="letter-body">{m.body}</p>
              <form action={messageAction} className="btns">
                <input type="hidden" name="id" value={m.id} />
                <button className="btn is-quiet is-small" name="do" value={m.readAt ? 'unread' : 'read'}>{m.readAt ? 'Mark as unread' : 'Mark as read'}</button>
                <button className="btn is-quiet is-small is-danger" name="do" value="delete">Delete</button>
              </form>
            </li>
          ))}
        </ul>
      ) : <p className="nothing">No messages yet.</p>}
    </>
  );
}
