---json
{
  "repo": "training",
  "slug": "cmdchallenge",
  "title": "Somebody deleted /bin, and the shell still worked",
  "summary": "59 small command line tasks. The best five take place on a computer where ls, cat and ps are gone, and bash has to manage alone.",
  "tags": ["linux", "bash", "command-line"],
  "facts": [
    { "label": "Platform", "value": "Command Challenge" },
    { "label": "Challenges", "value": "All 59, with Twelve Days of Shell and Oops I deleted my bin/ dir" },
    { "label": "Author", "value": "jarv" },
    { "label": "Solved", "value": "Offline, with the files from the public repository" },
    { "label": "Tools", "value": "bash, grep, find, awk, Podman" }
  ],
  "clearance": "public",
  "status": "published",
  "publishedOn": "2026-12-24"
}
---
## ls: command not found

[Command Challenge](https://cmdchallenge.com/) gives you a folder and a question, and you answer with a single command. Its edition ["Oops I deleted my bin/ dir"](https://oops.cmdchallenge.com/) starts after an accident. Every program in `/bin` has been deleted, and the process that did it is still running.

So `ls` is gone, because `ls` is a program like any other, a file in `/bin`. The same goes for `cat`, `ps`, `grep` and even `sleep`. What is left is bash itself and the commands that are built into it. In my copy there were 61 of them.

## What bash can do alone

| I want to | Normally | With bash only |
| --- | --- | --- |
| see where I am | `pwd` | `pwd`, it is built in |
| list the files | `ls` | `echo *` |
| read a file | `cat notes.txt` | `echo "$(<notes.txt)"` |
| list the processes | `ps` | a loop over `/proc` |
| stop one | `kill 2` | `kill 2`, also built in |

`echo *` works because the shell replaces the star with the file names before `echo` even starts. `echo` just prints what it is given.

![A terminal. ls answers command not found. echo with a star lists two text files, read shows the first line of one of them. A loop over /proc finds process 2, called oops-this-will-delete-bin-dirs. After kill 2 only process 1 is left.](/shots/training/no-bin.webp#1221x415 "Finding and stopping the culprit without a single program from /bin.")

Linux shows every running process as a folder in `/proc`, with its number as the name. The file `cmdline` in it says how the process was started. There is also a shorter one, `comm`, but it ends after 15 characters. Here it only said `oops-this-will-`.

This isn't only a game. Some container images leave these programs out on purpose, to be small and to give an intruder less to work with. If bash is still there, so is all of the above.

## Twelve days of shell

The [Christmas edition](https://12days.cmdchallenge.com/) has twelve tasks in the style of the song. Two of them have a small trap.

Day five wants five lines that start with "the". `grep '^the '` finds none, because the poem writes them with a capital letter. `grep -i` doesn't care about that.

Day nine wants the names of nine reindeer. They are files, spread over folders with names like `Santa's Village`. The space and the quote in there break many scripts. `find` can print the bare names itself, and the shell never has to touch them:

```bash
find . -type f -printf '%f\n'
```

## The checker that asks twice

One task has a file with numbers and wants the sum, which is 42. What stops me from answering `echo 42`?

The site compares the output. If it is right, it adds a number to the file and runs the same command again. Now `echo 42` is wrong, and only a command that really adds the numbers survives.

My own checker does the same. It runs all tasks offline:

```console
$ ./run.sh /tmp/lab
54 of 54 tasks solved, 9 of them again after the files had changed
…
6 of 6 right
```

The last line is for the computer without `/bin`: five tasks, and one of them checked again after a new file appeared. There the checker had to be written in bash alone as well, down to waiting a moment without `sleep`.

Then I gave it 15 wrong answers, to see whether it can say no. It refused all of them. One of them looks perfectly fine. The task is to count the different prime numbers in a file, and without `sort -u` the answer is 15 instead of 12, because some of them are in there twice.

## What it teaches

Know what belongs to the shell and what is a program. `type ls` and `type echo` tell you.

And one right answer doesn't prove that a command is right. Change the data and run it again.

The tasks are public, in the [repository of the site](https://github.com/jarv/cmdchallenge).
