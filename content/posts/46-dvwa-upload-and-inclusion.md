---json
{
  "repo": "training",
  "slug": "dvwa-upload-and-inclusion",
  "title": "A cat whose five colours are a program",
  "summary": "One page in DVWA stores my picture, another one loads any file I name. Together they run my code, even after the server has drawn the picture again.",
  "tags": ["web", "file-upload", "file-inclusion", "php", "png"],
  "facts": [
    { "label": "Platform", "value": "DVWA" },
    { "label": "Challenges", "value": "File Inclusion and File Upload, all four levels" },
    { "label": "Weakness", "value": "CWE-98, the visitor picks the file for include, and CWE-434, upload of a dangerous file" },
    { "label": "Tools", "value": "Python, a browser, xxd" }
  ],
  "clearance": "public",
  "status": "published",
  "publishedOn": "2026-12-24"
}
---
## One file, opened in two ways

![Three browser windows under each other. The first shows /hackable/uploads/cat.png, a cat made of big pixels in dull green, grey, red and yellow. The second shows the same file through /vulnerabilities/fi/?page=file:///var/www/html/hackable/uploads/cat.p…, as strange signs with uid=33(www-data) gid=33(www-data) in the first line. The third has the same address and says ERROR: File not found!](/shots/training/dvwa-cat-that-runs.webp#1440x1024 "The picture, the same picture through the File Inclusion page at the high level, and once more at the impossible level.")

The first window shows a picture that I uploaded to DVWA. The second one shows the same file, opened by another page of the same site. In the noise stands `uid=33(www-data)`. This is what the program `id` prints, and it says which user is running it on the server. My picture started it.

The code is in the colours. A PNG with few colours begins with a list of them, three bytes for each one: red, green and blue. My cat has five colours, so I had fifteen letters:

```console
$ xxd -s 37 -l 19 -c 19 cat.png
00000025: 504c 5445 3c3f 3d65 7865 6328 2769 6427 293f 3e  PLTE<?=exec('id')?>
```

## Two mistakes that need each other

File Upload stores a file with my content. File Inclusion takes the name of a file from the address and loads it:

```php title="vulnerabilities/fi/index.php"
include( $file );
```

`include` doesn't just show a file. It runs all the PHP code in it, and it doesn't care about the ending of the name. Each level puts a filter in front of both pages:

| Level | Upload checks | Inclusion checks | What still worked |
| --- | --- | --- | --- |
| Low | Nothing | Nothing | `shell.php`, simply opened |
| Medium | The type that my browser claims | Deletes `../` and `http://` | `shell.php`, sent as `image/png` |
| High | The ending, and that it is a real picture | The name starts with `file` | The cat, through `file:///` |
| Impossible | Draws the picture again, new random name | One of four names | Nothing |

```php title="The inclusion filter at medium, high and impossible"
$file = str_replace( array( "../", "..\\" ), "", $file );
if( !fnmatch( "file*", $file ) && $file != "include.php" ) {
if( !in_array($file, $configFileNames) ) {
```

- `....//` beats the first one. When the `../` in the middle is deleted, the rest closes up to `../`.
- `file*` was meant for `file1.php` and `file2.php`. But PHP also understands addresses, and `file:///var/www/…` is one of them.
- The last line knows every allowed name. There is nothing to be clever about.

## What the last level does to a picture

![A terminal with the table that upload.py prints. For each level it lists four files: a program, a program sent as image/png, a cat with code in a note, and a cat with code in its colours. At impossible both programs are refused, the note is not kept, the colours are kept, and nothing ran. The last line says: The last file again, now included at the high level: uid=33(www-data).](/shots/training/dvwa-upload-levels.webp#1130x647 "Kept: my code is still in the stored file. Opened, ../, ....// and file:/// are the four ways I tried to run it.")

At the impossible level, PHP opens the picture and saves it as a new one. A note inside the file, like the ones that cameras write, is gone after that. The colours are not. The new picture needs the same five, so the list stays as it is, letter for letter.

I went back to the high level and included the file that the impossible level had stored. It ran, that is the last line in the terminal. So drawing the picture again isn't what protects this level. The ending `.png` does, because the server never runs such a file by itself, and the list of four names does.

## How to fix it

- Don't build the name for `include` from anything a visitor sends. Pick it from a fixed list.
- Switch PHP off in the upload folder. I tried `php_admin_flag engine off` in Apache: then `shell.php` shows its text and doesn't run. Including it still worked, so this comes in addition to the list.
- Draw pictures again in full colour, without a colour list. With one more line, `imagepalettetotruecolor($img);`, my fifteen letters were gone.

## What it teaches

- Two holes that look small alone can be a big one together. When I find an upload, I look for a page that reads files, and the other way round.
- A file is whatever the program that opens it takes it for.

The source is on GitHub: [File Inclusion](https://github.com/digininja/DVWA/tree/master/vulnerabilities/fi) and [File Upload](https://github.com/digininja/DVWA/tree/master/vulnerabilities/upload/source).
