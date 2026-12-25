---json
{
  "slug": "irc-server",
  "name": "IRC server",
  "group": "systems",
  "summary": "A chat server that looks after many people from a single thread, and never blocks.",
  "stack": ["C++98", "TCP sockets", "IRC"],
  "url": "",
  "status": "published",
  "sort": 31
}
---
```text title="From a real session, shortened"
bob      JOI
bob      N #lab
server   :bob!bob@127.0.0.1 JOIN #lab
server   :ircserv 353 bob = #lab :@sana bob
bob      KICK #lab sana
server   :ircserv 482 bob #lab :You're not channel operator
```

TCP gives you a stream of bytes, not messages. Bob's command arrived in two halves, so every client has a buffer of its own, and a command runs only once the full line is there.

- No socket ever blocks, and one `poll()` call drives everything: accept, read and write.
- Channels have operators, topics, invites, keys and a member limit.
- Join it with irssi, or type the protocol by hand with `nc`.

![One server and two people who chat over it. On the left, mira uses irssi. On the right, tom types every protocol line by hand in nc. One command is misspelled, and only tom gets the answer: Unknown command.](/shots/projects/irc-server.webp#1390x763 "One server, two clients: irssi on the left, nc on the right.")

Both see the same talk. The program on the left hides the protocol, the one on the right shows it as it is.

Made with two other people.
