---json
{
  "repo": "training",
  "slug": "media-db",
  "title": "Guns N' Roses crashed the music player",
  "summary": "The player removes quotes in every menu but one. A name that was saved without trouble turned into SQL when it was read back.",
  "tags": ["misc", "sqli", "python"],
  "facts": [
    { "label": "Platform", "value": "Google CTF 2018, Beginner's Quest" },
    { "label": "Challenge", "value": "Media DB" },
    { "label": "Solved", "value": "After the event, from the public archive" },
    { "label": "Weakness", "value": "CWE-89, second-order SQL injection" },
    { "label": "Tools", "value": "Python, SQLite" }
  ],
  "clearance": "public",
  "status": "published",
  "publishedOn": "2026-12-24"
}
---
## A small music database

The program has a menu: add a song, play an artist, play a song, shuffle an artist. The same database has a second table, `oauth_tokens`, with a secret in it. No menu leads there.

```python title="media-db.py, without the lines that print questions"
if choice == '1':
  artist = raw_input().replace('"', "")
  song = raw_input().replace('"', "")
  c.execute("""INSERT INTO media VALUES ("{}", "{}")""".format(artist, song))
elif choice == '2':
  artist = raw_input().replace("'", "")
  print_playlist("SELECT artist, song FROM media WHERE artist = '{}'".format(artist))
…
elif choice == '4':
  artist = random.choice(list(c.execute("SELECT DISTINCT artist FROM media")))[0]
  print_playlist("SELECT artist, song FROM media WHERE artist = '{}'".format(artist))
```

## Two right filters and a missing one

The programmer knew that quotes are dangerous. Option 1 puts the text between `"`, so it removes `"`. Option 2 puts it between `'`, so it removes `'`. Each one is fine when you look at it alone.

Option 4 removes nothing. Its artist doesn't come from the keyboard, it comes from the program's own database. That feels safe.

But option 1 let the `'` through, because it wasn't dangerous there. It was saved, and now it comes back.

## A proof without an attack

I added a band and pressed shuffle:

```console
artist name?
Guns N' Roses
song name?
Patience
…
sqlite3.OperationalError: near "Roses": syntax error
```

In option 4 the text ends after `Guns N`, and the database can't make sense of the rest. A real user could have found this bug by loving the wrong band.

## From a crash to the token

Next I add an artist whose name continues the query in a way that makes sense:

![A terminal with the menu. I add an artist called x, a quote, UNION SELECT oauth_token, 1 FROM oauth_tokens and two dashes. After option 4, the new playlist shows the song "1" by "my-own-token-1234".](/shots/training/media-db.webp#1182x879 "The shuffle plays a song by the secret token. It is a token of my own, because the event is over.")

`UNION` adds the rows of a second question to the first. The `--` turns the leftover quote into a comment. Both questions need the same number of columns, and that is why there is a `1`.

This is called a second-order SQL injection. The value goes in at one place and does its damage at another. If you only send a quote and look at the next answer, this program looks perfectly healthy.

## How to fix it

Give the database the question and the value separately. Then a quote is a letter like any other:

```python
c.execute("SELECT artist, song FROM media WHERE artist = ?", (artist,))
```

I did that in all four places and threw the filters away. They had never been harmless anyway. In the original you can save a song called "Don't Cry", but you can never play it, because option 3 removes the quote from your question and not from the saved name. In my version it plays, and the strange artist is only an artist with a strange name.

## What it teaches

The place a value comes from says nothing about what is in it. Somebody typed it once, even if it has been in your own database for years.

I ran the program in a container on Python 3, which only needed `input` instead of `raw_input`. The files are in the [Google CTF archive](https://github.com/google/google-ctf/tree/main/2018/beginners/misc-media-db).
