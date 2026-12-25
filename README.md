<a href="https://0xc1ph3rx.vercel.app">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset=".github/readme/banner-still.webp">
    <img src=".github/readme/banner.webp" width="100%" alt="0xC1ph3rX in heavy black letters on red, next to an anime figure with white hair and one glowing yellow eye. A beam of light runs over the name and shows the bytes that every letter is made of.">
  </picture>
</a>

<p>
  <a href="https://0xc1ph3rx.vercel.app"><img src=".github/readme/button-site.webp" height="44" alt="Open the site"></a>
  <a href="https://www.linkedin.com/in/0xc1ph3r/"><img src=".github/readme/button-linkedin.webp" height="44" alt="LinkedIn"></a>
  <a href="https://github.com/xxxxxxxxxx8"><img src=".github/readme/button-github.webp" height="44" alt="GitHub"></a>
  <a href="https://app.intigriti.com/profile/0xc1ph3rx"><img src=".github/readme/button-intigriti.webp" height="44" alt="Intigriti"></a>
</p>

# My bug bounty portfolio

Write-ups with a lab, a proof and a control. CVE research, CTF solves, and programs I wrote to see how things work underneath. This repository is the whole site: the pages, the labs behind the write-ups, and the dashboard I publish from.

<table>
  <tr>
    <td align="center" width="33%"><b>1st</b><br>in Morocco on <a href="https://ctftime.org/team/368396">CTFtime</a> 2025, with M4SEC</td>
    <td align="center" width="33%"><b>1st</b><br>NullHut CTF 2025</td>
    <td align="center" width="33%"><b>4th</b><br>RSTCON 2025, of 446 teams</td>
  </tr>
  <tr>
    <td align="center"><b>6th</b><br>FortID CTF 2025, of 553 teams</td>
    <td align="center"><b>42</b><br>common core, finished</td>
    <td align="center"><b>ALX</b><br>software engineering, finished</td>
  </tr>
</table>

## Look inside

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="https://0xc1ph3rx.vercel.app/cve"><img src=".github/readme/cve.webp" alt="The CVE research page with a list of write-ups"></a>
      <h3>CVE research</h3>
      Public bugs taken apart in a lab: the broken line, the smallest proof, and a control that shows the test is honest.
    </td>
    <td width="50%" valign="top">
      <a href="https://0xc1ph3rx.vercel.app/ctf"><img src=".github/readme/ctf.webp" alt="The CTF page with the places of my team"></a>
      <h3>CTF</h3>
      Solves with every step, and the places of my team, M4SEC.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <a href="https://0xc1ph3rx.vercel.app/projects#42"><img src=".github/readme/42.webp" alt="The 42 common core as seven circles, with a list of the projects beside it"></a>
      <h3>The 42 common core</h3>
      Seven circles, from Libft to ft_transcendence. Point at a dot to see what it is, click it to read how it works.
    </td>
    <td valign="top">
      <a href="https://0xc1ph3rx.vercel.app/projects/language-model"><img src=".github/readme/language-model.webp" alt="The language model page, showing which words the model looks at while it reads"></a>
      <h3>A language model you can watch</h3>
      A small model of the GPT kind, written in NumPy and trained on 200,000 real CVE descriptions. It runs in your browser and shows how it makes every choice.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <a href="https://0xc1ph3rx.vercel.app/projects/bug-classifier"><img src=".github/readme/bug-classifier.webp" alt="The bug classifier page, with a CVE description coloured word by word"></a>
      <h3>A bug classifier</h3>
      It reads a CVE description, names the bug class, and colours the words that decided it. It got 88% of 2026 right, a year it never saw.
    </td>
    <td valign="top">
      <a href="https://0xc1ph3rx.vercel.app/projects/contract-bug-lab"><img src=".github/readme/contract-lab.webp" alt="The smart contract lab page"></a>
      <h3>A smart contract lab</h3>
      Eleven smart contracts with bugs that have cost people money. Each one is robbed in a test, and the same attack fails against its fixed version.
    </td>
  </tr>
</table>

## How it works

```mermaid
flowchart TB
  dash["Dashboard"] --> words{"A hidden word in it?"}
  words -- "yes, look again" --> dash
  words -- "no" --> db[("Postgres")]
  files["Files in content/"] -- "whenever one changes" --> db
  shot["Screenshot"] -- "decoded and written again" --> db
  db --> pages["Cached pages"]
  dash -. "publishing clears the cache" .-> pages
  pages --> you["You"]
```

Next.js, React, TypeScript and Postgres, on Vercel. The Markdown reader, the search and the dashboard are part of the site, not services from somewhere else. Without a database the site still works, but only for reading.

## Built like a target

A hacker's site gets attacked first, so this one expects it.

| The attack | What stands in its way |
| --- | --- |
| Guessing the password | scrypt with N = 65536, five tries in 15 minutes, and an authenticator code that works only once, if you turn it on |
| Stealing a session | The cookie is `__Host-`, `HttpOnly`, `Secure` and `SameSite=Strict`. The database knows only its hash, and a new password ends every session |
| Script in a text | Write-ups never turn into raw HTML. The content policy starts at `default-src 'none'`, and scripts need a nonce that is new for every answer |
| Hidden data in a picture | Every upload is decoded and written again, so the place and the camera are gone |
| Reading a draft | Drafts and their pictures open only for the owner. Everybody else gets a 404 |
| A private name in a public text | The dashboard and `npm run opsec` both look for it before anything goes out |
| Filling the inbox | Four messages an hour from one address |

## Run it

You need Node.js 22 or newer. There is no database to install: the site makes a small one in `.data/`.

```sh
npm install
npm run admin:password   # choose a password. Only its hash is saved, in .env.local
npm run dev              # http://localhost:3000, and the dashboard is at /admin
```

<details>
<summary><b>Put it on Vercel</b></summary>

1. Import the repository at <https://vercel.com/new> and deploy. Nothing needs to change. The site works now, but only for reading.
2. Open **Storage** in the project and create a **Neon** Postgres database in **Frankfurt**. The pages are made there too (see `vercel.json`), and a short way between the two keeps the site quick. Connect it for **Production** only. This adds `DATABASE_URL`.
3. Run `npm run admin:password` on your computer. Say yes to the authenticator code: this sign-in page is open to the whole internet.
4. Add these under **Settings > Environment Variables**, for **Production**:

   | Name | Value |
   | --- | --- |
   | `ADMIN_PASSWORD_HASH` | printed by the command |
   | `ADMIN_TOTP_SECRET` | printed by the command if you said yes. Add the same secret to your authenticator app |
   | `SITE_URL` | the public address of the site |

5. Deploy again and sign in at `/admin`.

The first visit creates the tables and copies in `content/`. Later changes to those files reach the site with the next deployment, but a text that was edited in the dashboard keeps the dashboard's version.

</details>

<details>
<summary><b>Use the dashboard</b></summary>

- **New write-up**: pick a shelf and start from its headings. Paste or drop screenshots straight into the text.
- **Achievements, team results and profile links** are under Settings.
- **Hidden words**, also under Settings, are names that must never go public. A text that contains one cannot be published until you look at it and tick a box.
- **Hack The Box** appears in the menu with the first published machine. Publish retired machines only.
- **Another hero picture**: upload it under Images, then choose it in Settings. A cut-out with a transparent background looks best.
- **Forgot the password, or lost a device?** Run `npm run admin:password` again, replace the values in Vercel and deploy again. That ends every open session.
- **Backup**: Settings has a download with everything, drafts included.

</details>

<details>
<summary><b>Before a push</b></summary>

```sh
npm run check   # types, lint, tests, and the search for private words
```

The search reads its words from `.opsec-terms`. It looks through the files, the build and the commits. Three things stay on your own computer because git ignores them: that list, notes to yourself in `content/notes.json`, and texts that end in `.draft.md`.

</details>

## Where things are

| Folder | What is in it |
| --- | --- |
| [`content/`](content) | Write-ups, projects and settings, as Markdown and JSON |
| [`labs/`](labs) | The labs behind the write-ups. `labs/run.sh` starts one in a locked container |
| [`src/app/(site)/`](<src/app/(site)>) | Public pages |
| [`src/app/admin/`](src/app/admin) | The dashboard |
| [`src/components/`](src/components) | `hero-bytes.ts` is the opening on the front page, `hero-name.ts` the light on the name, `core-graph.tsx` the 42 map |
| [`src/demos/`](src/demos) | The language model, the search, the classifier and the blockchain behind the demos |
| [`src/lib/`](src/lib) | Database, sign-in, Markdown and the search for private words |
| [`tests/`](tests) | Tests for sign-in, the database, Markdown, the content and the demos |

The figure is fan art of Gabimaru from *Hell's Paradise* by Yuji Kaku. Ask the artist before you use it for anything commercial.
