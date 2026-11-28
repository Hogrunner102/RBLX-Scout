#!/usr/bin/env python3
"""
RBLX Scout - Reliable Roblox username availability checker
"""

import argparse
import json
import random
import string
import time
import sys
from pathlib import Path

try:
    import requests
except ImportError:
    print("Please install requests:  pip install requests")
    sys.exit(1)

VALIDATE_URL = "https://auth.roblox.com/v1/usernames/validate"

HEADERS = {
    "Content-Type": "application/json",
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    "Accept": "application/json",
}


def check_username(username: str) -> dict:
    """Returns dict with code and message from Roblox."""
    payload = {
        "username": username,
        "birthday": "2005-06-15T00:00:00.000Z",
        "context": "Signup",
    }
    try:
        r = requests.post(VALIDATE_URL, json=payload, headers=HEADERS, timeout=10)
        data = r.json()
        return {
            "username": username,
            "code": data.get("code"),
            "message": data.get("message", ""),
        }
    except Exception as e:
        return {"username": username, "code": -1, "message": str(e)}


def is_valid_format(username: str, allow_underscore: bool = True) -> bool:
    if not (3 <= len(username) <= 20):
        return False
    if not all(c.isalnum() or c == "_" for c in username):
        return False
    if not allow_underscore and "_" in username:
        return False
    if allow_underscore:
        if username.startswith("_") or username.endswith("_"):
            return False
        if username.count("_") > 1:
            return False
    return True


def generate_short(count: int, length: int) -> list[str]:
    names = set()
    letters = string.ascii_lowercase
    while len(names) < count:
        name = "".join(random.choice(letters) for _ in range(length))
        names.add(name)
    return list(names)


def generate_aesthetic(count: int) -> list[str]:
    prefixes = ["xo", "luv", "soft", "baby", "angel", "moon", "star", "cry", "sad", "lov", "pix", "lil"]
    suffixes = ["ie", "y", "x", "z", "yy", "xo", "uwu", "qt", "bb", "ly"]
    names = set()
    while len(names) < count:
        p = random.choice(prefixes)
        s = random.choice(suffixes)
        mid = random.choice(["", "x", "_"]) if random.random() < 0.4 else ""
        name = p + mid + s
        if 3 <= len(name) <= 12 and is_valid_format(name):
            names.add(name)
    return list(names)


def generate_roblox(count: int) -> list[str]:
    names = set()
    chars = string.ascii_lowercase + string.digits
    while len(names) < count:
        length = random.randint(3, 6)
        suffix = "".join(random.choice(chars) for _ in range(length))
        name = f"Roblox_{suffix}"
        if len(name) <= 20:
            names.add(name)
    return list(names)


def main():
    parser = argparse.ArgumentParser(description="RBLX Scout - Check Roblox username availability")
    parser.add_argument("usernames", nargs="*", help="Usernames to check")
    parser.add_argument("-g", "--generate", type=int, metavar="N", help="Generate N short random names")
    parser.add_argument("-l", "--length", type=int, default=4, help="Length of generated names (default 4)")
    parser.add_argument("-a", "--aesthetic", type=int, metavar="N", help="Generate N aesthetic names")
    parser.add_argument("-r", "--roblox", type=int, metavar="N", help="Generate N Roblox_ names")
    parser.add_argument("-f", "--file", help="Load usernames from a text file")
    parser.add_argument("-o", "--output", default="available.txt", help="Save available names to this file")
    parser.add_argument("--no-save", action="store_true", help="Don't save results")
    parser.add_argument("--delay", type=float, default=0.6, help="Delay between requests (default 0.6s)")
    args = parser.parse_args()

    to_check = list(args.usernames)

    if args.file:
        path = Path(args.file)
        if path.exists():
            to_check.extend(path.read_text().split())
        else:
            print(f"File not found: {args.file}")
            return

    if args.generate:
        to_check.extend(generate_short(args.generate, args.length))
    if args.aesthetic:
        to_check.extend(generate_aesthetic(args.aesthetic))
    if args.roblox:
        to_check.extend(generate_roblox(args.roblox))

    # Clean up
    to_check = [u.strip() for u in to_check if u.strip()]
    to_check = list(dict.fromkeys(to_check))  # unique, keep order

    if not to_check:
        parser.print_help()
        return

    print(f"\nChecking {len(to_check)} username(s)...\n")

    available = []
    taken = 0
    errors = 0

    for i, name in enumerate(to_check, 1):
        if not is_valid_format(name):
            print(f"[{i}/{len(to_check)}] {name:20}  · invalid format")
            continue

        result = check_username(name)
        code = result["code"]
        msg = result["message"]

        if code == 0:
            print(f"[{i}/{len(to_check)}] {name:20}  ✓ AVAILABLE")
            available.append(name)
        elif code == 1:
            print(f"[{i}/{len(to_check)}] {name:20}  ✗ taken")
            taken += 1
        elif code == 2:
            print(f"[{i}/{len(to_check)}] {name:20}  ⚠ filtered  ({msg})")
        else:
            print(f"[{i}/{len(to_check)}] {name:20}  · error     ({msg})")
            errors += 1

        if i < len(to_check):
            time.sleep(args.delay)

    print("\n" + "─" * 40)
    print(f"Checked : {len(to_check)}")
    print(f"Available: {len(available)}")
    print(f"Taken   : {taken}")
    if errors:
        print(f"Errors  : {errors}")

    if available and not args.no_save:
        Path(args.output).write_text("\n".join(available) + "\n")
        print(f"\nSaved available names → {args.output}")

    if available:
        print("\nAvailable usernames:")
        for n in available:
            print(f"  {n}")


if __name__ == "__main__":
    main()
