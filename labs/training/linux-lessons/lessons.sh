# The ten lessons. run.sh starts this in a container, as the user "guest".
mkdir ~/lab && cd ~/lab
lesson() { printf '\n%s\n' "== $*"; }

lesson 1. A scheduled job runs whatever is in its file
cat /etc/cron.d/backup; ls -l /opt/backup.sh
echo 'id > /tmp/who' >> /opt/backup.sh
for _ in $(seq 70); do [ -s /tmp/who ] && break; sleep 1; done
cat /tmp/who

lesson 2. The s means: with the rights of the owner
ls -l /usr/local/bin/id-of-root; id-of-root

lesson 3. find knows more than names, and errors have their own channel
find / -perm -4000 2>/dev/null
echo "lines with an error message: $(find / -perm -4000 2>&1 | grep -c denied)"

lesson 4. A file name can be an option
mkdir names && cd names && touch ./-l && echo hi > notes.txt
ls; ls *; echo "and with --"; ls -- *; cd ..

lesson 5. The ending is not the type
mkdir types && cd types && echo "just text" > photo.jpg && echo secret | gzip > notes.txt
file *; cd ..

lesson 6. uniq only looks at its neighbour
printf 'red\nblue\nred\ngreen\nblue\nred\n' > colours.txt
echo "uniq alone keeps $(uniq colours.txt | wc -l) lines"; sort colours.txt | uniq -c

lesson 7. Git does not forget
export GIT_AUTHOR_NAME=guest GIT_AUTHOR_EMAIL=guest@lab GIT_COMMITTER_NAME=guest GIT_COMMITTER_EMAIL=guest@lab
git init -q shop 2>/dev/null; cd shop
echo 'password = "tulip-42"' > config.ini; git add .; git commit -qm "First version"
echo 'password = ""' > config.ini; git commit -qam "Remove the password"
cat config.ini; git log -p | grep tulip; cd ..

lesson 8. ssh refuses a key that others can read
ssh-keygen -q -t ed25519 -N "" -C lab -f key
chmod 644 key; ssh-keygen -y -f key 2>&1 | grep Permissions
chmod 600 key; ssh-keygen -y -f key | cut -c1-11

lesson 9. Four digits are 10,000 tries
checker() { while read -r guess; do if [ "$guess" = 7305 ]; then echo "right: $guess"; else echo wrong; fi; done; }
time (seq -w 0 9999 | checker | grep right)

lesson 10. A dot in front only hides the name
mkdir dots && cd dots && touch .plan
echo "ls: $(ls)"; echo "ls -A: $(ls -A)"; cd ..
