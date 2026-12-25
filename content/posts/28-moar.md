---json
{
  "repo": "training",
  "slug": "moar",
  "title": "The manual page had a shell in it",
  "summary": "A network service that shows one manual page and nothing else. The program that scrolls the text also runs commands, if you ask it to.",
  "tags": ["pwn", "shell-escape", "linux"],
  "facts": [
    { "label": "Platform", "value": "Google CTF 2018, Beginner's Quest" },
    { "label": "Challenge", "value": "Moar" },
    { "label": "Solved", "value": "After the event, from the public archive" },
    { "label": "Weakness", "value": "CWE-749, a dangerous function that visitors can reach" },
    { "label": "Tools", "value": "socat" }
  ],
  "clearance": "public",
  "status": "published",
  "publishedOn": "2026-12-24"
}
---
## The whole server is one line

You connect, and you get a manual page. There is no question and no input field, only text to scroll through. This is all of it:

```bash title="moar.sh"
socat \
  TCP-LISTEN:1337,bind=0.0.0.0,reuseaddr,fork \
  EXEC:"/usr/bin/man socat",pty,stderr,setsid,sigint,sane
```

`socat` connects two things with each other. Here it starts `man socat` for everybody who comes in on port 1337. The program behind it only shows text. What could I do with that?

## man doesn't show the page itself

`man` prepares the text and hands it to a pager, a program that shows long texts one screen at a time. On most Linux systems that is `less`.

`less` can do more than scroll. `/` searches, `h` shows the help, and `!` runs a command in a shell. That is useful when you sit at your own computer. Here `less` runs on the server.

![A terminal with the manual page of socat. At the bottom I typed an exclamation mark, id, and ls. The answer is uid 1000, moar, and a file called disable_dmz.sh.](/shots/training/moar-pager.webp#1078x734 "I typed !id; ls into the manual page. The user moar and the file are on the server's side.")

The script in that folder has the flag in it, and `!cat disable_dmz.sh` prints it.

Nothing is broken here. I didn't guess a password or overflow anything. A helper does exactly what its own manual says, only for the wrong person.

## This happens outside of games

Many programs have such a door: `vim`, `more`, and everything that shows its output through `less`. It becomes a problem as soon as the program runs with more rights than the person in front of it, over the network or through `sudo`.

systemd had this problem until version 247. If somebody was allowed to run only `systemctl status` as root, a long output opened in `less`, and that `less` was root too. It is [CVE-2023-26604](https://nvd.nist.gov/vuln/detail/CVE-2023-26604). A long list of programs with such doors is on [GTFOBins](https://gtfobins.org/).

So when a restricted tool suddenly shows a `:` or `(END)` at the bottom of the screen, `!id` is worth a try, on a system you may test.

## How to fix it

`less` has a safe mode for this. It switches off `!`, and also the editor and opening other files:

```bash
EXEC:"/usr/bin/env LESSSECURE=1 /usr/bin/man socat",pty,…
```

Or leave the pager out with `man -P /bin/cat socat`. I tried both with the same service, and `!id` did nothing any more.

A second wall is worth having as well. Such a service should run as a user who owns nothing, on a machine without secrets. Then a door that everybody forgot leads into an empty room.

## What it teaches

It isn't enough to know what a program shows. The better question is what else it can start.

I rebuilt the service in a container with the line above. The files are in the [Google CTF archive](https://github.com/google/google-ctf/tree/main/2018/beginners/pwn-moar).
