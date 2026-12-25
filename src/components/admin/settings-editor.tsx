'use client';
import { useState, useTransition } from 'react';
import { saveHiddenWords, saveSettings, type SettingsDraft } from '@/app/admin/actions';
import type { Leak } from '@/lib/opsec';
import type { Media, Settings } from '@/lib/types';
import { LeakList } from './leak-list';

type Row = Record<string, string>;
type Column = { key: string; label: string; long?: boolean };

/** A list of small records you can add to, remove from and reorder. */
function Rows({ title, hint, rows, columns, add, onChange }: { title: string; hint?: string; rows: Row[]; columns: Column[]; add: string; onChange: (rows: Row[]) => void }) {
  const swap = (i: number, j: number) => {
    const next = [...rows];
    [next[i], next[j]] = [next[j]!, next[i]!];
    onChange(next);
  };
  return (
    <fieldset className="panel">
      <legend>{title}</legend>
      {hint ? <p className="hint">{hint}</p> : null}
      {rows.map((row, i) => (
        <div className="row-edit" key={i} role="group" aria-label={`${title}, entry ${i + 1}`}>
          {columns.map((c) => (
            <label className={`field${c.long ? ' is-wide' : ''}`} key={c.key}><span>{c.label}</span>
              {c.long
                ? <textarea rows={2} value={row[c.key] ?? ''} onChange={(e) => onChange(rows.map((r, n) => (n === i ? { ...r, [c.key]: e.target.value } : r)))} />
                : <input value={row[c.key] ?? ''} onChange={(e) => onChange(rows.map((r, n) => (n === i ? { ...r, [c.key]: e.target.value } : r)))} />}
            </label>
          ))}
          <div className="btns">
            <button type="button" className="btn is-quiet is-small" disabled={i === 0} onClick={() => swap(i, i - 1)}>Move up</button>
            <button type="button" className="btn is-quiet is-small" disabled={i === rows.length - 1} onClick={() => swap(i, i + 1)}>Move down</button>
            <button type="button" className="btn is-quiet is-small is-danger" onClick={() => onChange(rows.filter((_, n) => n !== i))}>Remove</button>
          </div>
        </div>
      ))}
      <button type="button" className="btn is-quiet" onClick={() => onChange([...rows, Object.fromEntries(columns.map((c) => [c.key, '']))])}>{add}</button>
    </fieldset>
  );
}

export function SettingsEditor({ settings, images }: { settings: Settings; images: Media[] }) {
  const [s, setS] = useState({ ...settings, arsenal: settings.arsenal.map((a) => ({ group: a.group, items: a.items.join(', ') })) });
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [leaks, setLeaks] = useState<Leak[]>([]);
  const [override, setOverride] = useState(false);
  const [busy, start] = useTransition();
  const set = (patch: Partial<typeof s>) => setS((old) => ({ ...old, ...patch }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    start(async () => {
      const draft: SettingsDraft = { ...s, arsenal: s.arsenal.map((a) => ({ group: a.group, items: a.items.split(',').map((t) => t.trim()).filter(Boolean) })) };
      const result = await saveSettings(draft, override).catch(() => null);
      if (!result) return setNotice({ ok: false, text: 'Nothing was saved: the server did not answer. Try again.' });
      if (!result.ok) {
        setLeaks(result.leaks ?? []);
        if (result.error) setNotice({ ok: false, text: result.error });
        return;
      }
      setLeaks([]);
      setOverride(false);
      setNotice({ ok: true, text: 'Saved. The site is up to date.' });
    });
  };

  return (
    <form className="stack-form" onSubmit={submit}>
      <fieldset className="panel">
        <legend>Front page</legend>
        <label className="field is-short"><span>Handle</span><input value={s.handle} maxLength={24} required onChange={(e) => set({ handle: e.target.value })} /></label>
        <label className="field"><span>Lead line</span><input value={s.lead} maxLength={200} required onChange={(e) => set({ lead: e.target.value })} /></label>
        <label className="field"><span>Second line</span><textarea rows={2} value={s.sub} maxLength={400} onChange={(e) => set({ sub: e.target.value })} /></label>
        <label className="field"><span>Hero picture <small>A cut-out with a transparent background looks best. Upload it under Images first.</small></span>
          <select value={s.hero} onChange={(e) => set({ hero: e.target.value })}>
            <option value="">The built-in artwork</option>
            {images.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.width} by {m.height})</option>)}
          </select>
        </label>
      </fieldset>
      <fieldset className="panel">
        <legend>About page</legend>
        <label className="field"><span>Text <small>Markdown</small></span><textarea rows={9} value={s.about} onChange={(e) => set({ about: e.target.value })} /></label>
      </fieldset>
      <fieldset className="panel">
        <legend>CTF team</legend>
        <p className="hint">Shown at the top of the CTF page. Leave the name empty to hide it.</p>
        <div className="field-row">
          <label className="field"><span>Name</span><input value={s.team.name} maxLength={40} onChange={(e) => set({ team: { ...s.team, name: e.target.value } })} /></label>
          <label className="field"><span>Link</span><input value={s.team.url} onChange={(e) => set({ team: { ...s.team, url: e.target.value } })} /></label>
        </div>
        <label className="field"><span>Line <small>Also on the front page, next to the CTF write-ups.</small></span><input value={s.team.text} maxLength={300} onChange={(e) => set({ team: { ...s.team, text: e.target.value } })} /></label>
      </fieldset>
      <Rows title="Team results" add="Add result" rows={s.team.results} columns={[{ key: 'event', label: 'Event' }, { key: 'place', label: 'Place' }, { key: 'teams', label: 'Teams on the scoreboard' }]} onChange={(r) => set({ team: { ...s.team, results: r as typeof s.team.results } })} />
      <Rows title="Links" hint="Shown on the front page, the contact page and at the bottom of every page. A public profile can show who you are, so check it first." add="Add link" rows={s.links} columns={[{ key: 'label', label: 'Name' }, { key: 'url', label: 'Address' }]} onChange={(r) => set({ links: r as typeof s.links })} />
      <Rows title="Achievements" hint="Shown on the front page, right under the picture. Best first." add="Add achievement" rows={s.honors} columns={[{ key: 'mark', label: 'Place, like 1st' }, { key: 'title', label: 'What' }, { key: 'url', label: 'Link' }, { key: 'text', label: 'Line below', long: true }]} onChange={(r) => set({ honors: r as typeof s.honors })} />
      <Rows title="How I find a bug" add="Add step" rows={s.method} columns={[{ key: 'title', label: 'Step' }, { key: 'example', label: 'Example' }, { key: 'text', label: 'Text', long: true }]} onChange={(r) => set({ method: r as typeof s.method })} />
      <Rows title="What I look for" hint="The tag picks the write-ups shown as examples." add="Add focus" rows={s.focus} columns={[{ key: 'title', label: 'Title' }, { key: 'tag', label: 'Tag' }, { key: 'text', label: 'Text', long: true }]} onChange={(r) => set({ focus: r as typeof s.focus })} />
      <Rows title="Arsenal" hint="Tools separated by commas." add="Add group" rows={s.arsenal} columns={[{ key: 'group', label: 'Group' }, { key: 'items', label: 'Tools', long: true }]} onChange={(r) => set({ arsenal: r as typeof s.arsenal })} />
      <div aria-live="polite">{notice ? <p className={`note${notice.ok ? ' is-ok' : ' is-bad'}`}>{notice.text}</p> : null}</div>
      {leaks.length ? (
        <div className="note is-bad" role="alert">
          <b>Not saved yet. These words are on your hidden list:</b>
          <LeakList leaks={leaks} />
          <label className="tick"><input type="checkbox" checked={override} onChange={(e) => setOverride(e.target.checked)} /> I looked at each one, and they are safe to publish</label>
        </div>
      ) : null}
      <div className="btns"><button className="btn is-main" disabled={busy}>{busy ? 'Saving' : 'Save settings'}</button></div>
    </form>
  );
}

export function HiddenWords({ words }: { words: string[] }) {
  const [text, setText] = useState(words.join('\n'));
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, start] = useTransition();
  return (
    <form
      className="stack-form"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const result = await saveHiddenWords(text).catch(() => null);
          setNotice(result?.ok ? { ok: true, text: 'Saved. New text is checked against this list from now on.' } : { ok: false, text: (result && !result.ok && result.error) || 'Nothing was saved: the server did not answer. Try again.' });
        });
      }}
    >
      <fieldset className="panel">
        <legend>Hidden words</legend>
        <p className="hint">Your real name, your email, program names, target domains. Text with one of these can&rsquo;t go public until you tick a box. One per line. A space also matches a hyphen, a dot or nothing. End with * to match every word that starts that way.</p>
        <label className="field"><span className="sr-only">Hidden words</span><textarea rows={8} className="mono" spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} /></label>
        <div aria-live="polite">{notice ? <p className={`note${notice.ok ? ' is-ok' : ' is-bad'}`}>{notice.text}</p> : null}</div>
        <div className="btns"><button className="btn is-main" disabled={busy}>{busy ? 'Saving' : 'Save words'}</button></div>
      </fieldset>
    </form>
  );
}
