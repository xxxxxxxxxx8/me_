# Asks DVWA for session IDs at every level and tries to say the next one before it comes.
# python3 weak_id.py
import re
import time
from hashlib import md5
from dvwa import Session

known = {md5(str(n).encode()).hexdigest(): n for n in range(100_000)}       # the hashes of the first 100,000 numbers


def next_id(me):
    me.post("/vulnerabilities/weak_id/")
    return me.cookies["dvwaSession"]


def guess(last):
    if last in known:                                    # a hash that stands for a small number
        return md5(str(known[last] + 1).encode()).hexdigest()
    if re.fullmatch(r"\d{10}", last):                    # ten digits: seconds since 1970
        return str(int(time.time()))
    if last.isdigit():
        return str(int(last) + 1)


for level in "low", "medium", "high", "impossible":
    me = Session(level)
    seen = [next_id(me)]
    for _ in range(3):
        time.sleep(1.2)
        mine, real = guess(seen[-1]), next_id(me)
        seen.append(real)
        print(f"{level:11}{real[:12] + ('…' if len(real) > 12 else ''):15}", f"I said {mine[:12]}{'…' if len(mine) > 12 else ''}" if mine else "I had no idea",
              "and was right" if mine == real else "")
