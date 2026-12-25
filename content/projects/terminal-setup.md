---json
{
  "slug": "terminal-setup",
  "name": "My terminal setup",
  "group": "systems",
  "summary": "The editor I write code in, with its own start screen, keys close to the hands, and a few settings that turned out to do nothing.",
  "stack": ["Neovim", "Lua", "kitty", "Zsh"],
  "url": "",
  "status": "published",
  "sort": 39
}
---
![The start screen of the editor. A large skull made of letters, with the name C1ph3r in it, and a menu below: find file, new file, find text, recent files.](/shots/projects/terminal-setup.webp#1022x1126 "The start screen, in a fresh container.")

I write code in Neovim, an editor that runs inside the terminal. The editor and the terminal colours both started as public setups by other people. The colours are still a plain copy. Most of the editor has changed since.

![The editor with a C file open. The project's files are listed on the left, the code is on the right.](/shots/projects/terminal-setup-code.webp#1142x689 "Files on the left. The numbers count from the line I am on, so I can jump by them.")

## Escape is too far away

In this kind of editor you keep switching between typing and giving commands. The way back is the Escape key, in the far corner. Here it is `jk`:

```text title="keymaps.lua and settings.lua"
vim.keymap.set("i", "jk", "<Esc>", { desc = "Escape" })
vim.opt.timeoutlen = 300
```

Hardly any word has these two letters in a row. The price is a short pause: after every `j` the editor waits to see if a `k` follows. The second line keeps that wait at 0.3 seconds.

## Settings that do nothing

An editor with more than 40 plugins gets old. With the plugin versions of today, two of my settings have no effect:

- `callbacks` should format a file before it is saved.
- `handlers` should start the programs that find mistakes while I type.

Both plugins dropped these options at some point. Nothing complains, because an unknown option is ignored.

My cheat sheet has the same problem. I typed it by hand, and it says that Space and `g` search all files. The real key is Space, twice.

## What it teaches

A config says what I wanted. Only the running program knows what I got. That is just as true for a server.
