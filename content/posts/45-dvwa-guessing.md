---json
{
  "repo": "training",
  "slug": "dvwa-guessing-passwords-and-sessions",
  "title": "Three guesses allowed, 64 got through",
  "summary": "A pause after a wrong password slows down one guess, not ten at once. The lock on DVWA's last level counts too late. And three kinds of session ID that I could calculate.",
  "tags": ["web", "brute-force", "race-condition", "sessions", "php"],
  "facts": [
    { "label": "Platform", "value": "DVWA" },
    { "label": "Challenges", "value": "Brute Force and Weak Session IDs, all four levels" },
    { "label": "Weakness", "value": "CWE-307, no working limit for guesses, and CWE-340, predictable IDs" },
    { "label": "Tools", "value": "Python" }
  ],
  "clearance": "public",
  "status": "published",
  "publishedOn": "2026-12-24"
}
---
## One guess after another

Guessing a password until it fits is called brute force. I wrote a list of 64 passwords that people like to use, and a script that tries them on the login page of DVWA, for the user pablo. Their password is number 46 on my list.

![A terminal with eight commands. brute.py low finds let… after 46 tries and 0 seconds. medium needs 90 seconds with one guess at a time and 10 seconds with ten at once. high needs 74 and 9 seconds. impossible finds nothing after 64 tries and 195 seconds. After reset.py, impossible with 64 at once finds let… after 4 seconds.](/shots/training/dvwa-brute-force.webp#896x560 "The word list and the script are mine. The password is cut after three letters.")

| Level | After a wrong guess the page | One at a time | Ten at once |
| --- | --- | --- | --- |
| Low | does nothing | 46 tries, less than a second | |
| Medium | sleeps for 2 seconds | 46 tries, 90 seconds | 48 tries, 10 seconds |
| High | sleeps for 0 to 3 seconds, and wants a token | 46 tries, 74 seconds | 47 tries, 9 seconds |
| Impossible | sleeps for 2 to 4 seconds, and locks the account after 3 wrong guesses | nothing | nothing |

The pause slows down one connection, and nobody has to use only one. My script signs in ten times and guesses with all ten. PHP works on one request per session at a time, so ten requests with the same cookie would only stand in line.

The token at the high level is no help here. It is made against [requests from other websites](/training/dvwa-csrf). Every answer brings the next token with it, and my script copies it.

## The lock that counts too late

The lock is the right idea, and one guess after another it works: after three wrong passwords, even the right one is refused. But look at the order of the steps:

```php title="impossible.php, shortened"
$data = $db->prepare( 'SELECT failed_login, last_login FROM users WHERE user = (:user) LIMIT 1;' );
…
if( ( $data->rowCount() == 1 ) && ( $row[ 'failed_login' ] >= $total_failed_login ) )  {
…
	sleep( rand( 2, 4 ) );
…
	$data = $db->prepare( 'UPDATE users SET failed_login = (failed_login + 1) WHERE user = (:user) LIMIT 1;' );
```

It reads the counter, compares the password, sleeps, and only then it counts. For at least two seconds the counter still says 0. So I sent all 64 words at the same moment. The right one passed the check before the first wrong one was counted. This kind of mistake is called a race condition: the result depends on who is faster. With ten at once it didn't work, because the first ten had locked the account before the right word came.

The fix is to count first and to compare only when that worked:

```sql title="Three tickets, handed out by the database"
UPDATE users SET failed_login = failed_login + 1, last_login = now()
WHERE user = (:user) AND ( failed_login < 3 OR last_login < now() - INTERVAL 15 MINUTE );
```

The database changes a row for one request at a time, so exactly three requests find a row to change. I put this into the page and sent the 64 words again, three times. Nothing got through, and the counter stopped at 3.

## Numbers that only look random

After the login, the browser holds a session ID, a value that stands for the password from then on. If I can calculate yours, I don't need your password. DVWA has a page that makes a new one for practice on every click. I let a script say the next one before it came:

```console
$ python3 weak_id.py
low        2               I said 2 and was right
low        3               I said 3 and was right
low        4               I said 4 and was right
medium     1798159966      I said 1798159966 and was right
medium     1798159967      I said 1798159967 and was right
medium     1798159968      I said 1798159968 and was right
high       c81e728d9d4c…   I said c81e728d9d4c… and was right
high       eccbc87e4b5c…   I said eccbc87e4b5c… and was right
high       a87ff679a2f3…   I said a87ff679a2f3… and was right
impossible 1a7f6b2fcca3…   I had no idea
impossible 5caeba84341b…   I had no idea
impossible 93121f91e271…   I had no idea
```

- **Low** counts: 1, 2, 3.
- **Medium** is the time in seconds. If I know in which minute you signed in, that leaves 60 possible IDs.
- **High** looks random, but it is the MD5 hash of 1, 2, 3. A hash turns a text into a fixed code, and the same text always gives the same code. My script calculates the hashes of the first 100,000 numbers and looks up the one it got.
- **Impossible** takes 20 bytes from the random generator of the system. There is nothing to look up.

## What it teaches

- Limit the guesses for each account, and count before you compare.
- Test a limit with many requests at the same moment, not only with one after another.
- Long and strange is not the same as random. Ask where a value comes from.

The source is on GitHub: [brute force](https://github.com/digininja/DVWA/tree/master/vulnerabilities/brute/source) and [session IDs](https://github.com/digininja/DVWA/tree/master/vulnerabilities/weak_id/source).
