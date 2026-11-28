# RBLX Scout

Reliable Roblox username availability checker.

## Install

```bash
pip install -r requirements.txt
```

## Usage

### Check specific names
```bash
python scout.py coolname rareuser xoxo
```

### Generate & check short names
```bash
python scout.py -g 30 -l 4      # 30 random 4-letter names
python scout.py -g 20 -l 3      # 20 random 3-letter names
python scout.py -g 25 -l 5      # 25 random 5-letter names
```

### Aesthetic names
```bash
python scout.py -a 20
```

### Roblox_ style names
```bash
python scout.py -r 20
```

### From a file
```bash
python scout.py -f names.txt -o available.txt
```

## Notes

- Results come straight from Roblox’s official API
- Available names are saved to `available.txt` by default
- Keep the delay (default 0.6s) so you don’t get rate-limited
