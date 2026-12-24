# 0xC1ph3rX portfolio

A bug bounty portfolio with a dashboard: write-ups for bounty techniques, CVE labs, CTFs and Hack The Box, plus projects, a contact form and search. It is built with Next.js and Postgres, and made for Vercel.

## Run it on your computer

You need Node.js 22 or newer.

```sh
npm install
npm run admin:password   # choose a password. Only its hash is saved, in .env.local
npm run dev              # the site is on http://localhost:3000
```

Sign in with the link at the bottom of every page, or at `/admin`. **Sign out** is in the dashboard menu.

There is no database to install. The site makes a small one in `.data/`, which git ignores. Delete that folder while the site is stopped to start again from the files in `content/`.

## Put it on Vercel

1. Go to <https://vercel.com/new> and import this repository. Name the project after your handle, because the name becomes the public address. Change nothing else and deploy. The site already works now, but only for reading.
2. In the project, open **Storage** and create a **Neon** Postgres database in **Frankfurt**. The pages are made there too (see `vercel.json`), and a short way between the two keeps the site quick. Connect it for **Production** only. This adds `DATABASE_URL` for you.
3. On your computer, run `npm run admin:password`. Say yes to the authenticator code: this sign-in page is open to the whole internet.
4. In **Settings > Environment Variables**, add these for **Production**:

   | Name | Value |
   | --- | --- |
   | `ADMIN_PASSWORD_HASH` | printed by the command |
   | `ADMIN_TOTP_SECRET` | printed by the command if you said yes. Add the same secret to your authenticator app |
   | `SITE_URL` | your address, for example `https://your-handle.vercel.app` |

5. Open **Deployments** and redeploy the latest one. Then sign in at `/admin`.

The first visit creates the tables and copies in the starter content from `content/`. After that the dashboard is in charge, and changes in `content/` no longer reach the site.

Share only the production address. Preview addresses contain the name of your Vercel account.

## Use the dashboard

- **New write-up**: pick a shelf and start from the headings. Paste or drop screenshots straight into the text. Hidden data such as location is removed from every picture.
- **Drafts are private**, and so are their pictures. A picture becomes public only when published content uses it.
- **Hack The Box** appears in the menu once you publish your first machine. Publish retired machines only.
- **CTF team** (under Settings) is the scoreboard on the CTF page. Add a line after every event.
- **Hidden words** (under Settings) are your name, your email and program names. A text that contains one cannot go public until you look at it and tick a box.
- **Another hero picture**: upload it under Images, then choose it in Settings. A cut-out with a transparent background looks best.
- **Forgot the password, or lost a device?** Run `npm run admin:password` again, replace the values in Vercel and redeploy. That ends every open session, on every device.
- **Backup**: Settings has a download with all your content, drafts included.

## Before you push

```sh
npm run check   # types, lint, tests, and a search for your real name
```

The search reads its words from `.opsec-terms`. Git ignores that file, so copy it yourself when you move to another computer. It also warns you when the next commit would carry your real email.

## Where things are

| Folder | What is in it |
| --- | --- |
| `content/` | Starter write-ups, projects and settings |
| `labs/` | The labs behind the write-ups. `labs/run.sh` starts one in a locked container |
| `public/shots/` | Screenshots used in the write-ups and projects |
| `src/app/(site)/` | Public pages |
| `src/app/admin/` | The dashboard |
| `src/components/hero-bytes.ts` | The opening animation on the front page |
| `src/lib/` | Database, sign-in, Markdown and the hidden word check |

The hero artwork is fan art of Gabimaru from Hell's Paradise, by Yuji Kaku. It is credited in the footer. Ask the artist before you use it for anything commercial.
