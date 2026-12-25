---json
{
  "repo": "training",
  "slug": "csaw-input-as-code",
  "title": "Two programs that ran whatever I typed",
  "summary": "One asks for a password and runs the answer as Python. The other asks for a number and jumps to it. Neither needed an exploit, only an honest answer.",
  "tags": ["pwn", "code-injection", "python", "c"],
  "facts": [
    { "label": "Platform", "value": "CSAW CTF 2023, qualification round" },
    { "label": "Challenges", "value": "my_first_pwnie, target_practice" },
    { "label": "Author", "value": "ElykDeer" },
    { "label": "Solved", "value": "After the event, from the public archive" },
    { "label": "Weakness", "value": "CWE-95 and CWE-822, input that is used as code" },
    { "label": "Tools", "value": "nm, objdump, Python" }
  ],
  "clearance": "public",
  "status": "published",
  "publishedOn": "2026-12-24"
}
---
## A password prompt that calculates

```python title="my_first_pwnie.py"
try:
  response = eval(input("What's the password? "))
  print(f"You entered `{response}`")
  if response == "password":
    print("Yay! Correct! Congrats!")
    quit()
except:
  pass

print("Nay, that's not it.")
```

`input` returns what I typed, as a text. `eval` takes a text and runs it as Python. So I don't answer the question, I write the next line of the program.

The smallest proof is a calculation. I type `6*7`, and it says: You entered `42`.

## From 42 to the flag

The task was to read `/flag.txt` on the server. The program can open files, so I ask it to:

![A terminal. At the password prompt I type open('/flag.txt').read(), and the program prints the content of the file. nm shows cat_flag at 400717. I give this number to target_practice, and it prints the file too.](/shots/training/csaw-input-as-code.webp#1000x357 "Both programs print the flag file. It is a file of my own, because the event's servers are gone.")

There is a second mistake in there. The right answer is `"password"`, with the quotes, because only then is it a text for Python. I tried it, and the program said "Yay! Correct! Congrats!" and right after that "Nay, that's not it." `quit()` ends a program by raising an exception, and the bare `except` catches every exception, this one too.

## The same idea in C

```c title="target_practice.c"
uintptr_t address;

printf("Aim carefully.... ");
scanf("%lx", &address);

void (*target)(void) = (void(*)(void))address;

target();
```

This one reads a hexadecimal number, treats it as the place of a function in memory, and calls it. In Python I typed the code itself. Here I type where the code is.

The players only had the compiled file, but that says the same. After `scanf`, the number goes into a register, and then comes `call rax`: go wherever this register points.

`nm` lists the functions of a program. One is called `cat_flag`, it is at `400717`, and nothing calls it. I aim there, and it prints the file.

The program was compiled with a stack protector, the check that stops a classic overflow. It never notices anything, because I didn't break anything. The jump is a feature.

## How to fix it

Input has to stay data. In Python, that means leaving out `eval`:

```python
response = input("What's the password? ")
```

Now my line comes back as a text: You entered `open('/flag.txt').read()`.

In C, let people choose from a list, and keep the addresses for yourself:

```c title="My version"
void (*const targets[])(void) = { hello, version };

if (scanf("%lu", &choice) != 1 || choice >= sizeof targets / sizeof *targets) {
    puts("No such target.");
    return 1;
}
targets[choice]();
```

`1` still works, and `400717` gets "No such target."

## What it teaches

Every input deserves one question: does it stay data, or does something run it? `eval` is the easy case, because one search through the code finds it. Building an SQL query or a shell command out of text is the same mistake, only harder to see.

The files are in the [CSAW CTF 2023 archive](https://github.com/osirislab/CSAW-CTF-2023-Quals), under `pwn`.
