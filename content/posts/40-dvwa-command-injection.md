---json
{
  "repo": "training",
  "slug": "dvwa-command-injection",
  "title": "The character each filter forgot",
  "summary": "One ping form at four levels. Every list of forbidden characters had a hole, and the version that holds has no list at all.",
  "tags": ["web", "command-injection", "php"],
  "facts": [
    { "label": "Platform", "value": "DVWA" },
    { "label": "Challenge", "value": "Command Injection, all four levels" },
    { "label": "Weakness", "value": "CWE-78, OS command injection" },
    { "label": "Tools", "value": "curl, Python" }
  ],
  "clearance": "public",
  "status": "published",
  "publishedOn": "2026-12-24"
}
---
## The form

DVWA is a website made to be attacked on your own computer. One of its pages asks for an address and pings it. The page exists four times: with no filter, a weak filter, a better filter, and done right.

All four versions end with the same line:

```php title="The line that never changes"
$cmd = shell_exec( 'ping  -c 4 ' . $target );
```

`shell_exec` gives the text to a shell, the program that reads what you type in a terminal. A shell knows many ways to put two commands on one line. A filter has to know all of them, and I need only one.

## What each level removes

| Level | Removes | Forgets |
| --- | --- | --- |
| Low | Nothing | Everything. A semicolon is enough |
| Medium | `&&` and `;` | A single `&`, the pipe, a line break |
| High | Two pipes, `&`, `;`, `-`, `$`, round brackets, backticks, and one more | See below |
| Impossible | Nothing. It checks the address instead | |

The "one more" is the interesting part of the high level:

```php title="high.php, one line of the list"
'| ' => '',
```

There is a space after the pipe. The filter removes a pipe only when a space follows it, and a shell doesn't need that space.

```http title="The high level, with a pipe and no space (shortened)"
POST /vulnerabilities/exec/ HTTP/1.1
Host: 127.0.0.1:5480
Cookie: security=high; PHPSESSID=…
Content-Type: application/x-www-form-urlencoded

ip=127.0.0.1+%7Cid&Submit=Submit

HTTP/1.1 200 OK
Content-Type: text/html;charset=utf-8

…
<pre>uid=33(www-data) gid=33(www-data) groups=33(www-data)
</pre>
```

![The ping page of DVWA at the high level. The address field holds 127.0.0.1, a space, and a pipe followed directly by id. Below it the page prints uid=33(www-data).](/shots/training/dvwa-command-injection-high.webp#1124x290 "The high level runs my command. The ping output is gone, because the pipe sent it to id, and id ignores it.")

## Removing text can build the text

I sent eight endings to all four levels with a small script:

![A terminal with a table. The rows are eight ways to add the command id, the columns are the levels low, medium, high and impossible. The pipe without a space and the line break ran at low, medium and high. The impossible level refused all eight.](/shots/training/dvwa-command-injection-levels.webp#844x386 "The last column is the control: the same eight requests, all answered with 'You have entered an invalid IP'.")

Two rows look odd. `&;& id` fails with no filter and works at the medium level. `|- id` fails at low and medium, and works at high.

The filters go through their list once, from top to bottom. At the medium level, `&;&` has no `&&` in it, so the first step finds nothing. The second step takes out the semicolon, and what is left is `&&`. At the high level the dash protects the pipe in the same way, and then the filter removes the dash for me.

## Why the last level holds

```php title="impossible.php, shortened"
$octet = explode( ".", $target );

if( ( is_numeric( $octet[0] ) ) && … && ( sizeof( $octet ) == 4 ) ) {
```

This version doesn't ask which characters are bad. It asks what an address looks like: four numbers with dots between them.

It isn't perfect. `999.999.999.999` gets through, and so does a line break after a number, because PHP 8 still calls that numeric. I sent `1`, a line break and `.0.0.1`, and the server's log said:

```console
sh: 2: .0.0.1: not found
```

So a line break did reach the shell, even here. But whatever follows it must be made of numbers too, and I found no command like that.

## How to fix it

```php
if( !filter_var( $target, FILTER_VALIDATE_IP ) ) exit( 'Not an address' );
$cmd = shell_exec( 'ping -c 4 ' . escapeshellarg( $target ) );
```

PHP already knows what an address is. I ran these two lines with everything on this page, and they also refuse the line break and `999.999.999.999`. `escapeshellarg` puts the value in quotes, so the shell sees one word, even if somebody changes the check one day.

## What it teaches

A list of forbidden characters must be complete. A description of what is allowed only has to be right, and it is much shorter.

The source is on [GitHub](https://github.com/digininja/DVWA/tree/master/vulnerabilities/exec/source).
