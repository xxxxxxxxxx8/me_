---json
{
  "repo": "training",
  "slug": "dvwa-blind-sql-injection",
  "title": "128 questions for a hash, 7 for a weak password",
  "summary": "The page only says that a user exists or is missing. That is enough to read a password hash one bit at a time, and a weak password goes much faster.",
  "tags": ["web", "sqli", "python"],
  "facts": [
    { "label": "Platform", "value": "DVWA" },
    { "label": "Challenge", "value": "SQL Injection (Blind), all four levels" },
    { "label": "Weakness", "value": "CWE-89, SQL injection" },
    { "label": "Tested on", "value": "MariaDB 10.11 and PHP 8.6, in containers" },
    { "label": "Tools", "value": "Python, curl" }
  ],
  "clearance": "public",
  "status": "published",
  "publishedOn": "2026-12-24"
}
---
## A page with two answers

I type a user ID, and the page says "User ID exists in the database" or "User ID is MISSING from the database". No name, no error, no row. My text still reaches the query, I just never see a result. That is why this kind of SQL injection is called blind.

Two different answers are all I need:

```http title="The low level (shortened)"
GET /vulnerabilities/sqli_blind/?id=1%27+AND+1%3D1--+-&Submit=Submit HTTP/1.1

HTTP/1.1 200 OK
<pre>User ID exists in the database.</pre>

GET /vulnerabilities/sqli_blind/?id=1%27+AND+1%3D2--+-&Submit=Submit HTTP/1.1

HTTP/1.1 404 Not Found
<pre>User ID is MISSING from the database.</pre>
```

`1=1` is always true and `1=2` never is. The page tells them apart, so it will answer any question I put in their place.

## Halving

```sql title="One question: is the first digit of the admin's hash higher than 7?"
1' AND CONV(SUBSTRING((SELECT password FROM users WHERE user=0x61646d696e),1,1),16,10)>7-- -
```

`0x61646d696e` is the word admin, written without quotes. That way the same question also works at the medium level, which puts a backslash before every quote.

A digit of the hash is one of sixteen, 0 to f. Every answer throws away half of them, so four questions find it:

```python title="blind.py, the part that matters"
for at in range(1, 33):
    low, high = 0, 15
    while low < high:
        middle = (low + high) // 2
        if true(f"CONV(SUBSTRING({cell(user)},{at},1),16,10)>{middle}"):
            low = middle + 1
        else:
            high = middle
    digest += f"{low:x}"
```

32 digits make 128 requests. Fewer isn't possible this way. The hash is 128 bits long, and a yes or a no is one bit.

## Unless the password is weak

Then I don't ask for the hash. I ask for the password. I wrote a list of 64 common ones, let the database hash the first half, and asked whether the admin's hash is among them. Six answers leave one word, and a seventh confirms it.

![A terminal. The script blind.py reads the admin's hash in 128 requests at low, medium and high, in 0.5, 0.9 and 29.6 seconds. At impossible it says that 1=1 and 1=2 get the same answer. With a word list it finds four of five passwords in seven requests each.](/shots/training/dvwa-blind-sqli.webp#1078x502 "Four of five users had a password from my list. I cut everything secret after the first characters.")

It works because MD5 is fast and has no salt: the database hashed 32 words in an instant, and one word gives the same hash for every user. A salt, a random text mixed into each password first, makes every user's hash different. A slow hash makes every guess cost time. `password_hash` does both.

## What changes from level to level

| Level | The ID travels in | What is new |
| --- | --- | --- |
| Low | The address | Nothing is checked |
| Medium | The form | Quotes are escaped, but the query has none. The status is always `200`, so I read the words |
| High | A cookie | `LIMIT 1`, and a wait now and then |
| Impossible | The address | A number check and a prepared query |

The wait is this:

```php title="high.php, only when the user is missing"
// Might sleep a random amount
if( rand( 0, 5 ) == 3 ) {
	sleep( rand( 2, 4 ) );
}
```

Some tools read the answer from the clock: they tell the database to wait when something is true. A random pause ruins that. My script reads the words on the page, so the pauses only cost time, 29.6 seconds instead of 0.5.

## Why the last level holds

`is_numeric` stops `1' AND 1=1-- -`, because that isn't a number, and the query is prepared before the value arrives. So `1=1` and `1=2` both come back as `404`. With no difference between them there is nothing to ask. That is also my control: the same script gives up there on its own.

## What it teaches

- A page doesn't have to show data to leak it. Two different answers are a leak.
- Pauses and noise make an attack slower. They don't close the hole.
- Store passwords with `password_hash`. It adds the salt itself and is slow on purpose, so a stolen hash is worth less.

The source is on [GitHub](https://github.com/digininja/DVWA/tree/master/vulnerabilities/sqli_blind/source).
