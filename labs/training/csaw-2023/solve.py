# CSAW CTF 2023 quals: Baby's First, Baby's Third, my_first_pwnie, target_practice. run.sh starts this in a container.
import re
import subprocess


def answer(*command, typed):
    done = subprocess.run(command, input=typed + "\n", capture_output=True, text=True)
    return " | ".join(done.stdout.strip().splitlines())


def show(name, text):                                       # flags are shortened, nobody needs them twice
    print(f"{name}:", re.sub(r"(csawctf\{...)[^}]*\}", r"\1…", text))


password = re.search(r'== "(.+?)"', open("babysfirst.py").read())[1]                        # it is in the source
show("babysfirst", password + "  " + answer("python3", "babysfirst.py", typed=password))

password = re.search(rb"csawctf\{[ -~]+?\}", open("babysthird", "rb").read())[0].decode()    # what strings would find
show("babysthird", password + "  " + answer("./babysthird", typed=password))

show("my_first_pwnie", answer("python3", "my_first_pwnie.py", typed="open('/flag.txt').read()"))
show("target_practice", answer("./target_practice", typed="400717"))                        # nm: the address of cat_flag
