#!/usr/bin/env python3
"""
RBLX Scout — Roblox Username Availability Checker
Focused on finding rare / short usernames.

Uses the official Roblox endpoint:
POST https://auth.roblox.com/v1/usernames/validate
"""

import argparse
import asyncio
import json
import random
import string
import sys
import time
from datetime import datetime
from pathlib import Path
from typing import List, Optional

try:
    import aiohttp
except ImportError:
    print("Missing dependency. Run: pip install aiohttp")
    sys.exit(1)


# ─────────────────────────────────────────
# Config
# ─────────────────────────────────────────

VALIDATE_URL = "https://auth.roblox.com/v1/usernames/validate"
USERS_URL = "https://users.roblox.com/v1/usernames/users"

# Conservative rate limiting (Roblox is sensitive)
REQUEST_DELAY = 0.35          # seconds between requests
MAX_CONCURRENT = 3            # how many parallel requests
TIMEOUT = 12

# Birthday used for the validate call (must be 13+)
DEFAULT_BIRTHDAY = "2005-06-15T00:00:00.000Z"


# ─────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────

def is_valid_format(username: str) -> tuple[bool, str]:
    """Basic client-side validation matching Roblox rules."""
    if not (3 <= len(username) <= 20):
        return False, "length must be 3-20"
    if not all(c.isalnum() or c == "_" for c in username):
        return False, "only letters, numbers and one underscore allowed"
    if username.startswith("_") or username.endswith("_"):
        return False, "cannot start or end with underscore"
    if username.count("_") > 1:
        return False, "at most one underscore allowed"
    return True, "ok"


async def check_username(
    session: aiohttp.ClientSession,
    username: str,
    semaphore: asyncio.Semaphore,
) -> dict:
    """
    Check a single username against Roblox.
    Returns a result dict with status.
    """
    username = username.strip()
    result = {
        "username": username,
        "available": False,
        "status": "error",
        "message": "",
        "code": None,
        "checked_at": datetime.utcnow().isoformat() + "Z",
    }

    valid, reason = is_valid_format(username)
    if not valid:
        result["status"] = "invalid"
        result["message"] = reason
        return result

    payload = {
        "username": username,
        "birthday": DEFAULT_BIRTHDAY,
        "context": "Signup",
    }

    headers = {
        "Content-Type": "application/json",
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 (KHTML, like Gecko) "
            "Chrome/120.0.0.0 Safari/537.36"
        ),
        "Origin": "https://www.roblox.com",
        "Referer": "https://www.roblox.com/",
    }

    async with semaphore:
        try:
            async with session.post(
                VALIDATE_URL,
                json=payload,
                headers=headers,
                timeout=aiohttp.ClientTimeout(total=TIMEOUT),
            ) as resp:
                data = await resp.json()
                code = data.get("code")
                message = data.get("message", "")

                result["code"] = code
                result["message"] = message

                if code == 0:
                    result["available"] = True
                    result["status"] = "available"
                elif code == 1:
                    result["status"] = "taken"
                elif code == 2:
                    result["status"] = "inappropriate"
                else:
                    result["status"] = "invalid"

        except asyncio.TimeoutError:
            result["message"] = "timeout"
        except Exception as e:
            result["message"] = str(e)

        await asyncio.sleep(REQUEST_DELAY)

    return result


# ─────────────────────────────────────────
# Generators for rare usernames
# ─────────────────────────────────────────

def generate_short(count: int = 50, length: int = 4) -> List[str]:
    """Generate random short letter+number usernames."""
    names = set()
    alphabet = string.ascii_lowercase
    while len(names) < count:
        # Prefer more letters than numbers for "rarer" feel
        if random.random() < 0.7:
            name = "".join(random.choices(alphabet, k=length))
        else:
            name = "".join(random.choices(alphabet + string.digits, k=length))
        names.add(name)
    return list(names)


def generate_aesthetic(count: int = 40) -> List[str]:
    """Simple aesthetic / soft patterns popular for rare names."""
    prefixes = ["xo", "luv", "soft", "baby", "angel", "moon", "star", "cry", "sad", "lov"]
    suffixes = ["ie", "y", "x", "z", "yy", "xo", "uwu", "qt", "bb"]
    middles = ["", "x", "_", ""]

    names = set()
    while len(names) < count:
        p = random.choice(prefixes)
        s = random.choice(suffixes)
        m = random.choice(middles)
        name = f"{p}{m}{s}"
        if 3 <= len(name) <= 12:
            names.add(name)
    return list(names)


def generate_from_wordlist(wordlist: List[str], count: int = 30) -> List[str]:
    """Combine short words or add numbers."""
    names = set()
    short_words = [w for w in wordlist if 3 <= len(w) <= 6]
    while len(names) < count and short_words:
        base = random.choice(short_words)
        if random.random() < 0.4:
            name = base
        else:
            name = f"{base}{random.randint(1, 99)}"
        if 3 <= len(name) <= 12:
            names.add(name)
    return list(names)


# ─────────────────────────────────────────
# Main logic
# ─────────────────────────────────────────

async def run_checks(usernames: List[str], output_file: Optional[Path] = None) -> List[dict]:
    usernames = list(dict.fromkeys(u.strip() for u in usernames if u.strip()))  # unique + clean
    if not usernames:
        print("No usernames to check.")
        return []

    print(f"\nChecking {len(usernames)} username(s)...\n")
    semaphore = asyncio.Semaphore(MAX_CONCURRENT)
    results = []

    async with aiohttp.ClientSession() as session:
        tasks = [check_username(session, u, semaphore) for u in usernames]
        for i, coro in enumerate(asyncio.as_completed(tasks), 1):
            res = await coro
            results.append(res)

            # Pretty print
            status = res["status"]
            if status == "available":
                color = "\033[92m"  # green
                symbol = "\u2713 AVAILABLE"
            elif status == "taken":
                color = "\033[91m"  # red
                symbol = "\u2717 taken"
            elif status == "inappropriate":
                color = "\033[93m"
                symbol = "\u26a0 filtered"
            else:
                color = "\033[90m"
                symbol = f"\u00b7 {status}"

            print(f"{color}{symbol:<14}\033[0m  {res['username']:<20}  {res.get('message', '')}")

            if i % 10 == 0:
                print(f"   … {i}/{len(usernames)}")

    # Summary
    available = [r for r in results if r["available"]]
    print(f"\n{'\u2500'*50}")
    print(f"Done.  Available: {len(available)} / {len(results)}")

    if available:
        print("\nAvailable usernames:")
        for r in available:
            print(f"  \u2192 {r['username']}")

        if output_file:
            output_file.parent.mkdir(parents=True, exist_ok=True)
            with open(output_file, "a", encoding="utf-8") as f:
                for r in available:
                    f.write(f"{r['username']}\n")
            print(f"\nSaved available names \u2192 {output_file}")

    return results


def load_wordlist(path: Path) -> List[str]:
    if not path.exists():
        return []
    with open(path, encoding="utf-8") as f:
        return [line.strip() for line in f if line.strip() and not line.startswith("#")]


def main():
    parser = argparse.ArgumentParser(
        description="RBLX Scout \u2014 Find available Roblox usernames (especially rare/short ones)"
    )
    parser.add_argument("usernames", nargs="*", help="Usernames to check")
    parser.add_argument("-f", "--file", type=Path, help="File containing usernames (one per line)")
    parser.add_argument("-g", "--generate", type=int, metavar="N", help="Generate N short random names and check them")
    parser.add_argument("-l", "--length", type=int, default=4, help="Length for generated names (default 4)")
    parser.add_argument("-a", "--aesthetic", type=int, metavar="N", help="Generate N aesthetic-style names")
    parser.add_argument("-o", "--output", type=Path, default=Path("available.txt"), help="File to append available names")
    parser.add_argument("--no-save", action="store_true", help="Do not save results to file")

    args = parser.parse_args()

    usernames: List[str] = []

    if args.usernames:
        usernames.extend(args.usernames)

    if args.file:
        usernames.extend(load_wordlist(args.file))

    if args.generate:
        print(f"Generating {args.generate} short names (length {args.length})...")
        usernames.extend(generate_short(args.generate, args.length))

    if args.aesthetic:
        print(f"Generating {args.aesthetic} aesthetic-style names...")
        usernames.extend(generate_aesthetic(args.aesthetic))

    if not usernames:
        parser.print_help()
        print("\nExamples:")
        print("  python scout.py coolname rare_user")
        print("  python scout.py -g 50 -l 4")
        print("  python scout.py -a 30")
        print("  python scout.py -f mylist.txt -o found.txt")
        sys.exit(0)

    output = None if args.no_save else args.output
    asyncio.run(run_checks(usernames, output))


if __name__ == "__main__":
    main()
