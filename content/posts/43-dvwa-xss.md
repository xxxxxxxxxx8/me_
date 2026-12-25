---json
{
  "repo": "training",
  "slug": "dvwa-xss-three-kinds",
  "title": "Three ways back into the page, and a hole in the last level",
  "summary": "Reflected, stored and DOM-based XSS differ in one thing: where my text comes back from. While checking the level called impossible, I got a script to run there too.",
  "tags": ["web", "xss", "javascript", "php"],
  "facts": [
    { "label": "Platform", "value": "DVWA" },
    { "label": "Challenge", "value": "XSS (Reflected), (Stored) and (DOM), all four levels" },
    { "label": "Weakness", "value": "CWE-79, cross-site scripting" },
    { "label": "Tested on", "value": "Chromium 150 and Firefox ESR 140" },
    { "label": "Tools", "value": "The address bar, curl" }
  ],
  "clearance": "public",
  "status": "published",
  "publishedOn": "2026-12-24"
}
---
## Three windows

XSS means that my script runs in somebody else's browser, on a page they trust. DVWA has three pages for it. The box looks the same every time, so look at the address bar instead:

![Three browser windows under each other, each with a box that says http://127.0.0.1:5480. In the first address an img tag with onerror stands in the name parameter. The second address is only /vulnerabilities/xss_s/. In the third address a script tag stands behind a hash sign.](/shots/training/dvwa-xss-three.webp#1440x1124 "Reflected, stored and DOM, all at the high level. My text is in the question, nowhere, and behind the #.")

| Kind | My text comes back from | Who runs it |
| --- | --- | --- |
| Reflected | The answer to the same request | Whoever opens my link |
| Stored | The database, on every later visit | Everybody who reads the guestbook. In the picture that is another user, who only opened the page |
| DOM | The address, read by a script in the page | Whoever opens my link |

The first two come from the server. The third one never gets there. This is what the server wrote down for the third window:

```console
"GET /vulnerabilities/xss_d/?default=English HTTP/1.1" 200 …
```

Everything behind the `#` stays in the browser.

## Filters that look for a word

The reflected page and the guestbook use the same ideas:

```php title="What happens to the name at low, medium, high and impossible"
$_GET[ 'name' ]
str_replace( '<script>', '', $_GET[ 'name' ] )
preg_replace( '/<(.*)s(.*)c(.*)r(.*)i(.*)p(.*)t/i', '', $_GET[ 'name' ] )
htmlspecialchars( $_GET[ 'name' ] )
```

- **Medium** removes `<script>` in small letters. For a browser `<SCRIPT>` is the same tag.
- **High** removes every spelling of it. But a script doesn't need that tag. `<img src=x onerror=alert(origin)>` is a picture that can't load, with a note about what to do then.
- **Impossible** looks for nothing. It turns `<` into `&lt;`, and the browser shows my text instead of obeying it: `Hello &lt;img src=x onerror=alert(origin)&gt;`.

The guestbook cleans its message field well from the medium level on. The name field only gets the filter above. The form allows ten letters for a name, but that is a rule of the form, and I can send a request without it.

## The right check in the wrong place

On the DOM page, the high level allows four languages and sends everything else away. That is a good check. But look at who reads the address:

```php title="The server, high.php"
switch ($_GET['default']) {
```

```js title="The script in the page"
var lang = document.location.href.substring(document.location.href.indexOf("default=")+8);
document.write("<option value='" + lang + "'>" + decodeURI(lang) + "</option>");
```

The server checks the parameter. The script takes everything from `default=` to the very end, with the part behind `#`. They read the same address and don't agree where the value stops.

## The last level ran my script too

At the impossible level the script no longer calls `decodeURI`. Browsers write `<` in an address as `%3C`, so my tag stays harmless text, and none of the three addresses opens a box.

One character isn't rewritten behind the `#`, though: the single quote. And `value='` waits for exactly that.

```html title="What the browser builds from ?default=#'onclick=alert(system_info.innerText)//"
<option value="#" onclick="alert(system_info.innerText)//'">…</option>
```

![A Firefox window. The address ends in default=, a hash sign, a single quote and onclick=alert(system_info.innerText). A box over the page says Username: admin, Security Level: impossible.](/shots/training/dvwa-xss-impossible-firefox.webp#1610x640 "My script reads the level from the page itself. It ran when I picked the entry in the list.")

In Firefox 140 it runs as soon as I pick that entry. Chromium 150 builds the same option, but never tells it about the click. I tried ten events there with real clicks and keys, and none of them ran.

## How to fix it

Don't glue text into HTML. Let the browser make the element:

```js
const lang = new URLSearchParams(location.search).get('default');
if (lang) document.querySelector('[name=default]').prepend(new Option(lang, lang));
```

I tried the quote and the img tag on a page with these two lines, picked the entry in Firefox, and nothing ran.

## What it teaches

- Find the place where the text comes back, and protect that place.
- Attack the control as hard as everything else. I only wanted to show that the last level refuses me.

The source is on [GitHub](https://github.com/digininja/DVWA/tree/master/vulnerabilities/xss_d).
