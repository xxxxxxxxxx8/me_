# tic-tac-no, LA CTF 2026. Run it next to the "chall" file, with any text in flag.txt.
import subprocess

moves = [(1, -22)]                                        # board[-23] is the bot's own mark
moves += [(r, c) for r in (1, 2, 3) for c in (1, 2, 3)]   # then take the first free square
text = "".join(f"{r}\n{c}\n" for r, c in moves)
print(subprocess.run(["./chall"], input=text, capture_output=True, text=True).stdout)
