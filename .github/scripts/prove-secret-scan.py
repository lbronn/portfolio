"""Fail unless both secret scans find a planted secret and never show it.

Runs the workflow's own commands in throwaway repositories. The clean run first
tells a finding from a wrong flag: both exit with 1.
"""
import os
import secrets
import shlex
import shutil
import string
import subprocess
import sys
import tempfile
from pathlib import Path

SCANS = [shlex.split(os.environ[name]) for name in ("BETTERLEAKS_SCAN", "GITLEAKS_SCAN")]
# Settings or ignore lists added later are tested too, so a broad entry can't hide a secret.
SCANNER_FILES = list(Path().glob(".*leaks*"))
CLEAN, FOUND = 0, 1


def git(repo: Path, *args: str) -> None:
    identity = ("-c", "user.name=proof", "-c", "user.email=proof@example.com")
    subprocess.run(["git", *identity, *args], cwd=repo, check=True)


def commit(repo: Path, message: str) -> None:
    git(repo, "add", "-A")
    git(repo, "commit", "-q", "--allow-empty", "-m", message)


def expect(repo: Path, expected: int, secret: str, history: str) -> None:
    for scan in SCANS:
        result = subprocess.run(scan, cwd=repo, check=False, capture_output=True, text=True)
        log = result.stdout + result.stderr
        if secret in log:
            sys.exit(f"::error::{scan[0]} shows the secret in its log ({history})")
        if result.returncode != expected:
            sys.exit(f"{log}\n::error::{scan[0]} exited with {result.returncode}, not {expected} ({history})")


def prove(repo: Path, *, in_merge: bool) -> None:
    # A GitHub token's shape: both tools find every one, unlike a plain random value.
    secret = "ghp_" + "".join(secrets.choice(string.ascii_letters + string.digits) for _ in range(36))
    planted = repo / "settings.py"

    for file in SCANNER_FILES:
        shutil.copy(file, repo / file)
    git(repo, "init", "-q", "-b", "main")
    commit(repo, "start")
    expect(repo, CLEAN, secret, "no secret yet")

    if in_merge:
        git(repo, "switch", "-q", "-c", "side")
        commit(repo, "side")
        git(repo, "switch", "-q", "main")
        git(repo, "merge", "-q", "--no-ff", "--no-commit", "side")
    planted.write_text(f'token = "{secret}"\n')
    commit(repo, "plant")
    planted.unlink()
    commit(repo, "remove")
    expect(repo, FOUND, secret, "secret in a merge commit" if in_merge else "secret in a commit")


for in_merge in (False, True):
    with tempfile.TemporaryDirectory() as folder:
        prove(Path(folder), in_merge=in_merge)
print("Both scans find a removed secret, in a commit and in a merge commit, and never show it.")
