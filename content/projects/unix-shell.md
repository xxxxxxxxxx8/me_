---json
{
  "slug": "unix-shell",
  "name": "Unix shell",
  "group": "systems",
  "summary": "Reads a line, works out what you meant and starts the programs, the way bash does.",
  "stack": ["C", "readline"],
  "url": "",
  "status": "published",
  "sort": 30
}
---
![A session in the shell. It counts lines through two pipes, fills in a variable, reads a heredoc and reports a command it can't find.](/shots/projects/shell.webp#1640x948 "Pipes, quotes, variables, a heredoc and an honest exit code.")

| Step | What happens |
| --- | --- |
| Lexer | The line is cut into words and symbols |
| Parser | An open quote or a lonely pipe is caught here, and the rest becomes a tree |
| Heredoc | Text for `<<` is read before anything runs |
| Expand | Variables get their values and the quotes come off |
| Execute | The tree is walked, pipes are connected and programs start |

The quoting rules in the fourth step are the ones a [command injection](/bounty/command-injection-export) plays with. Made with one other person.
