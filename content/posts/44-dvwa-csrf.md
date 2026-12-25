---json
{
  "repo": "training",
  "slug": "dvwa-csrf",
  "title": "The link that changed my password, and the image that couldn't",
  "summary": "One click on a page about cats changed the admin password in DVWA. A hidden picture with the same address did nothing. The difference is a note on the cookie.",
  "tags": ["web", "csrf", "cookies", "php"],
  "facts": [
    { "label": "Platform", "value": "DVWA" },
    { "label": "Challenge", "value": "CSRF, all four levels" },
    { "label": "Weakness", "value": "CWE-352, cross-site request forgery" },
    { "label": "Tested on", "value": "Chromium 150 and Firefox ESR 140" },
    { "label": "Tools", "value": "Python, two browsers" }
  ],
  "clearance": "public",
  "status": "published",
  "publishedOn": "2026-12-24"
}
---
## A page about cats

I am signed in to DVWA. I open another website and click on its link. Now my DVWA password is `link`.

![Three browser windows under each other. The first is evil.localhost:5490/link, a page called Cat pictures with the link Show me the pictures. The second is dvwa.localhost:5480/vulnerabilities/csrf/?password_new=link and says Password Changed. The third is dvwa.localhost:5480/login.php with an empty login form.](/shots/training/dvwa-csrf-link.webp#1440x1172 "My page, the result of one click at the low level, and the same click at the impossible level.")

The whole attack is the address behind that link:

```http
GET /vulnerabilities/csrf/?password_new=link&password_conf=link&Change=Change HTTP/1.1
Host: dvwa.localhost:5480
Referer: http://evil.localhost:5490/
Cookie: PHPSESSID=…; security=low
```

My page never knew the old password and can't read anything in DVWA. The browser added the cookie by itself, and the cookie is all the server asks for. This is CSRF, cross-site request forgery: another website lets my browser send a request that I never wanted.

## Five ways to send it

The textbook example is a hidden picture with that address, because then nobody has to click. I built a small website that tries it in different ways, signed in to DVWA at the low level, and opened every page in two browsers:

| My page | Chromium 150 | Firefox 140 |
| --- | --- | --- |
| Hidden picture | Nothing | Nothing |
| Hidden frame | Nothing | Nothing |
| Form that sends itself, 2 seconds after I signed in | Changed | Changed |
| The same form after 2 minutes | Nothing | Changed |
| Link that I click | Changed | Changed |

Chromium says why in its developer tools:

![The network view in Chromium's developer tools. The request csrf/?password_new=ima… is selected, and a note hangs over its cookies: This cookie didn't specify a SameSite attribute when it was stored and was defaulted to SameSite=Lax, and was blocked because the request was made from a different site and was not initiated by a top-level navigation.](/shots/training/dvwa-csrf-samesite.webp#1320x390 "The request for the hidden picture. The browser kept both cookies back.")

SameSite is a note on a cookie. It tells the browser when to send the cookie with a request that another website started. `Strict` means never. `Lax` means only when I really go there, for example with a link. DVWA leaves the note out at its first three levels, and then every browser decides for itself:

- **Chromium** treats the cookie as `Lax`. There is one exception: in its first two minutes, a cookie still travels with a form.
- **Firefox** has no such rule. It stopped the picture and the frame for another reason: a website inside another website gets its own, empty box of cookies. When I switched those boxes off, both changed the password.

## What each level adds

**Medium** looks at the Referer, the header that says which page the visitor came from.

```php title="medium.php"
if( stripos( $_SERVER[ 'HTTP_REFERER' ] ,$_SERVER[ 'SERVER_NAME' ]) !== false ) {
```

The name of the server only has to be somewhere in it. My link on `evil.localhost` was refused. The same link on `dvwa.localhost.evil.localhost` worked, and I choose the names below my own domain.

**High** puts a token into the form, a random value that has to come back with the request. My website can't read it, and the link stopped working. But a script inside DVWA can read everything. So I sent the visitor to the page with the [reflected XSS](/training/dvwa-xss-three-kinds) first. There my script loaded the form, took the token, and answered `Password Changed`.

**Impossible** makes the cookie `Strict`. My link arrived without it and ended at the login page, in both browsers. The form also asks for the current password. With the right token but without that password I got this:

```html
<pre>Passwords did not match or current password incorrect.</pre>
```

That question is the only part that still helps when a script already runs in the page.

## How to fix it

- Never change anything with a GET request, so a link can't do it.
- Put a token into every form. Most frameworks do that for you.
- Write `SameSite=Lax` or `Strict` on the session cookie yourself, and don't leave it to the browser. PHP 8.6 already sets `Lax` on its own. DVWA switches that off on purpose.
- Ask for the current password before you accept a new one.

## What it teaches

- The hidden picture is an old example. The link still works today.
- Test this with real browsers. With curl all five ways look the same, because curl sends the cookie whenever I tell it to.

The source is on [GitHub](https://github.com/digininja/DVWA/tree/master/vulnerabilities/csrf/source).
