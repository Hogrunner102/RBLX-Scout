# RBLX Scout

Simple, fast Roblox username availability checker focused on finding **rare / short** usernames.

Uses Roblox’s official validation endpoint (`auth.roblox.com/v1/usernames/validate`).

## Features

- Check single or multiple usernames
- Bulk check from a text file
- Generate + check short random names (3–6 chars)
- Generate aesthetic-style names
- Rate-limited so you don’t get blocked
- Saves available names to a file
- Clear colored output

## Installation

```bash
pip install -r requirements.txt
```

## Usage

### Check specific usernames
```bash
python scout.py coolname rareuser xoxo
```

### Generate and check short rare names
```bash
# 50 random 4-letter names
python scout.py -g 50 -l 4

# 30 random 3-letter names (very rare if available)
python scout.py -g 30 -l 3
```

### Aesthetic style names
```bash
python scout.py -a 40
```

### From a file
```bash
python scout.py -f names.txt -o available.txt
```

### Options
| Flag | Description |
|------|-------------|
| `-g N` | Generate N short random usernames |
| `-l N` | Length of generated names (default 4) |
| `-a N` | Generate N aesthetic-style names |
| `-f file` | Load usernames from file |
| `-o file` | Where to save available names (default `available.txt`) |
| `--no-save` | Don’t write results to disk |

## Notes

- Roblox usernames must be 3–20 characters, only letters/numbers + at most one underscore (not at start/end).
- Changing a username costs 1,000 Robux, so always double-check on the Roblox website before buying.
- The tool is intentionally rate-limited. Don’t remove the delays if you want it to keep working.

## Disclaimer

This tool is for educational / personal use. Respect Roblox’s Terms of Service and rate limits. Do not use it for spam or harassment.
