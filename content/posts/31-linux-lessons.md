---json
{
  "repo": "training",
  "slug": "linux-lessons",
  "title": "The backup job ran my line as root, and nine other Linux lessons",
  "summary": "Ten small things about files, rights and secrets that are easy to get wrong. Each one takes a single command to see.",
  "tags": ["linux", "bash", "permissions"],
  "facts": [
    { "label": "Platform", "value": "My own practice files" },
    { "label": "Runs in", "value": "A container with Debian 13" },
    { "label": "Weakness", "value": "CWE-732, a file that too many people may change" },
    { "label": "Tools", "value": "bash, cron, find, git" }
  ],
  "clearance": "public",
  "status": "published",
  "publishedOn": "2026-12-24"
}
---
Linux does what its manual says, and that can still surprise you. Here are ten small examples. I set all of them up myself in a small container, so every file and every password in them is my own.

## 1. A scheduled job runs whatever is in its file

cron starts programs at fixed times. This job belongs to root and runs every minute:

![A terminal. The user guest looks at a cron job that runs /opt/backup.sh as root every minute. The file may be changed by everyone. After adding one line and waiting 60 seconds, the result says uid 0, root.](/shots/training/linux-cron.webp#1000x357 "One added line, one minute of waiting, and my command has run as root.")

The job is root's, but everybody may change the file it runs. So everybody is root, a minute later.

The repair is one command, `chmod 755 /opt/backup.sh`. The question to ask about every scheduled job is who else can write to the file, and to the folder around it.

## 2. The s means "with the owner's rights"

```console
$ ls -l /usr/local/bin/id-of-root
-rwsr-xr-x 1 root root 51656 Dec 25 00:33 /usr/local/bin/id-of-root
$ id-of-root
uid=1000(guest) gid=1000(guest) euid=0(root) groups=1000(guest)
```

This is a copy of `id`, the command that tells you who you are. The `s` (setuid) makes a program run with the rights of its owner, whoever starts it. `passwd` needs that to change a file that belongs to root. If such a program can also start other programs, it gives root away. A text viewer can be enough, as in [the manual page that had a shell in it](/training/moar).

## 3. find knows more than names

`find / -perm -4000 2>/dev/null` lists all programs with that `s`. In my container it found ten.

The end of the line matters as well. Errors have their own channel, number 2, and `2>/dev/null` throws it away. Without it, 17 lines of "Permission denied" stood between my ten results.

## 4. A file name can be an option

I made a file called `-l`.

```console
$ ls
-l  notes.txt
$ ls *
-rw-r--r-- 1 guest guest 3 Dec 25 00:34 notes.txt
```

The shell puts the file names in the place of `*`, and `ls` can't tell a name from an option. Now think of `rm *` and a file called `-rf`. `ls -- *` or `ls ./*` avoids the mix-up.

## 5. The ending is not the type

```console
$ file *
notes.txt: gzip compressed data, from Unix, original size modulo 2^32 7
photo.jpg: ASCII text
```

`file` looks at the content and ignores the name. An upload form that only checks the ending makes exactly the mistake that `file` avoids.

## 6. uniq only looks at its neighbour

My list had six lines and three colours. `uniq` gave me all six back. It compares each line only with the one before it, and no equal ones stood next to each other. With `sort colours.txt | uniq -c` the count is right.

There was no error message. The answer was simply wrong, and it looked fine.

## 7. Git doesn't forget

I saved a made-up password in a project and took it out again in the next version.

```console
$ cat config.ini
password = ""
$ git log -p | grep tulip
-password = "tulip-42"
+password = "tulip-42"
```

The version that removes a password points right at it. Everybody with a copy of the project has it, so the only real repair is a new password.

## 8. ssh refuses a careless key

If other people can read your private key, `ssh` won't use it: `Permissions 0644 for 'key' are too open.` After `chmod 600 key` it works. Few programs protect you from yourself like this.

## 9. Four digits are 10,000 tries

That sounds like a lot. A little PIN checker that I wrote in bash, which is slow, needed about a second for all of them. Without a limit on wrong guesses, a PIN is a short wait.

## 10. A dot in front only hides the name

`ls` leaves out every name that starts with a dot, and `ls -A` shows them. The dot is a habit, not a lock.

## What it teaches

None of this is a hole in Linux. Every command did what its manual says. The surprise was always in the small gap between what I expected and what is written there. That gap is also a good place to look when you test a server: a script that root runs, a file that anyone may change, a name that is taken for an option.
