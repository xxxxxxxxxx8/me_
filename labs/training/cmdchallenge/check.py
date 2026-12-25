# Checks answers.txt the way cmdchallenge.com does. run.sh starts this in a container, because some of the tasks delete files.
# After a right answer the files are changed and the same command runs again, so an answer that is only typed in fails.
import json, os, random, re, shutil, subprocess, sys
from pathlib import Path

SOURCE, HOME = Path("/lab/source/cmdchallenge/var/challenges"), Path("/var/challenges")
tasks = {t["slug"]: t for t in json.load(open("/lab/tasks.json"))}
answers = dict(line.rstrip("\n").split("\t", 1) for line in open("/lab/answers.txt") if not line.startswith("#"))


def run(command, folder):
    done = subprocess.run(["bash", "-c", command], cwd=folder, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=20)
    return done.stdout.decode()


def same(output, wanted, rule):
    lines = output.strip().split("\n")
    if rule.get("re_sub"):
        lines = [re.sub(rule["re_sub"][0], rule["re_sub"][1], line) for line in lines]
    return lines == wanted if rule.get("order", True) else sorted(lines) == sorted(wanted)


def add(name, line=None):
    with open(name, "a") as f:
        f.write("" if line is None else line + "\n")


def change(slug, wanted):
    """Changes the files and returns the new right answer, or None if the original leaves this task alone."""
    n, first = random.randint(10, 19), wanted[0]
    names = [f"rand-{i}" for i in range(n)]
    if slug in ("count_files", "list_files"):
        for name in names: add(name)
        return [str(int(first) + n)] if slug == "count_files" else wanted + names
    if slug == "search_for_files_containing_string":
        for name in names: add(name, "500")
        return wanted + names
    if slug == "count_string_in_line":
        for _ in names: add("access.log", "GET")
        return [str(int(first) + n)]
    if slug == "find_tabs_in_a_file":
        for _ in names: add("file-with-tabs.txt", "\t")
        return [str(int(first) + n)]
    if slug == "sum_all_numbers":
        add("sum-me.txt", str(n))
        return [str(int(first) + n)]
    if slug == "find_primes":
        primes = [p for p in range(2, 200) if all(p % d for d in range(2, p))][:n]
        for p in primes: add("random-numbers.txt", str(p))
        return [str(int(first) + n)]
    if slug == "dirs_containing_files_with_extension":
        for i in range(n): os.makedirs(f"a/b/c/{i}"); add(f"a/b/c/{i}/some-file.tf")
        return wanted + [f"a/b/c/{i}" for i in range(n)]
    if slug == "nested_dirs":
        Path(".../  /. .the flag.txt").write_text(f"{n}\n")
        return [str(n)]


def files():
    return sorted(str(p) for p in Path(".").rglob("*") if not p.is_dir())


def after(slug):
    """Tasks that change files have no output. Here the folder is the answer."""
    one, two = Path("take-the-command-challenge"), Path("tmp/files/take-the-command-challenge")
    return {
        "create_file": lambda: one.is_file() and one.read_text() == "",
        "create_directory": lambda: two.parent.is_dir(),
        "copy_file": lambda: one.is_file() and two.is_file() and not two.is_symlink(),
        "move_file": lambda: not one.exists() and two.is_file(),
        "create_symlink": lambda: one.is_symlink() and one.resolve() == two.absolute(),
        "delete_files": lambda: os.listdir(".") == [],
        "remove_files_with_a_dash": lambda: files() == ["secret.txt"],
        "remove_files_with_extension": lambda: len(files()) == 4 and not any(f.endswith(".doc") for f in files()),
        "remove_files_without_extension": lambda: len(files()) == 4 and all(f.endswith((".txt", ".exe")) for f in files()),
        "remove_extensions_from_files": lambda: len(files()) == before and not any(Path(f).suffix for f in files()),
        "replace_text_in_files": lambda: "challenges are difficult" in Path("not-a-text-file").read_text()
        and not any("challenges are difficult" in Path(f).read_text() for f in files() if f.endswith(".txt")),
        "12days_8": lambda: os.listdir("Elves") == [] and len(files()) == 8 and all(f.startswith("Workshop/") for f in files()),
    }[slug]()


solved = twice = 0
todo = [slug for slug in answers if not slug.startswith("oops_")]
for slug in todo:
    task, command = tasks[slug], answers[slug]
    rule = task.get("expected_output") or {}
    folder = HOME / (task.get("dir") or slug)
    shutil.rmtree(folder, ignore_errors=True)
    shutil.copytree(SOURCE / folder.name, folder, ignore=shutil.ignore_patterns(".gitkeep"))
    os.chdir(folder)
    before = len(files())
    output = run(command, folder)
    good = same(output, rule["lines"], rule) if rule.get("lines") else after(slug)
    new = change(slug, rule["lines"]) if good and rule.get("lines") else None
    if new:
        output = run(command, folder)
        good = same(output, new, rule)
        twice += good
    solved += good
    if not good or "-v" in sys.argv:
        print("right" if good else "WRONG", slug, "|", command, "|", output.strip()[:200] if not good else "")
print(f"{solved} of {len(todo)} tasks solved, {twice} of them again after the files had changed")
