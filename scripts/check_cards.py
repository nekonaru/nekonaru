#!/usr/bin/env python3
"""Validate the generated profile cards against the README and the card system rules."""

import glob
import os
import re
import sys
import xml.etree.ElementTree as ET

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)

failures = []
notes = []


def fail(message):
    failures.append(message)


def read(path):
    with open(path, encoding="utf-8") as handle:
        return handle.read()


def check(condition, message):
    if not condition:
        fail(message)
    return condition


# 1. Every SVG parses and the root looks like a card.
desktop_files = sorted(glob.glob(os.path.join("profile", "cards", "*", "*.svg")))
mobile_files = sorted(glob.glob(os.path.join("profile", "cards", "mobile", "*", "*.svg")))
card_files = desktop_files + mobile_files
by_theme = {}
for path in desktop_files:
    theme = os.path.basename(os.path.dirname(path))
    name = os.path.basename(path)[:-4]
    by_theme.setdefault(theme, set()).add(name)
for path in card_files:
    try:
        tree = ET.parse(path)
    except ET.ParseError as error:
        fail(f"{path}: not well-formed XML ({error})")
        continue
    root = tree.getroot()
    tag = root.tag.split("}")[-1]
    check(tag == "svg", f"{path}: root element is {tag}, not svg")
    for attr in ("width", "height", "viewBox", "aria-label"):
        check(root.get(attr), f"{path}: missing {attr}")
    check(root.find("{http://www.w3.org/2000/svg}title") is not None, f"{path}: missing <title>")

check(len(card_files) > 0, "no card SVG files found")
notes.append(f"cards: {len(desktop_files)} desktop + {len(mobile_files)} mobile SVG")

# 2. Light and dark sets are identical.
if set(by_theme) == {"light", "dark"}:
    check(by_theme["light"] == by_theme["dark"], f"light/dark card sets differ: {sorted(by_theme['light'] ^ by_theme['dark'])}")
else:
    fail(f"expected light and dark card folders, found {sorted(by_theme)}")

# 3. README references exactly the rendered set, and every picture is complete.
readme = read("README.md")
refs = [(theme, name) for theme, name in re.findall(r"(?:\./profile/cards|https://raw\.githubusercontent\.com/[^/\s]+/[^/\s]+/output/profile/cards)/(light|dark)/([A-Za-z0-9_.-]+)\.svg", readme)]
referenced = {name for theme, name in refs if theme == "light"}
rendered = by_theme.get("light", set())
check(rendered - referenced == set(), f"rendered but not referenced in README: {sorted(rendered - referenced)}")
check(referenced - rendered == set(), f"referenced in README but not rendered: {sorted(referenced - rendered)}")
for block in re.findall(r"<picture>(.*?)</picture>", readme, re.S):
    light = re.search(r"cards/light/([A-Za-z0-9_.-]+)\.svg", block)
    dark = re.search(r"cards/dark/([A-Za-z0-9_.-]+)\.svg", block)
    check(light and dark, "picture block missing a light or dark source")
    if light and dark:
        check(light.group(1) == dark.group(1), f"picture themes mismatch: {light.group(1)} vs {dark.group(1)}")
    check('alt="' in block and 'alt=""' not in block, f"picture for {light.group(1) if light else '?'} missing alt text")

# 3b. Mobile variants mirror the desktop set and the README sources.
mobile_by_theme = {}
for path in mobile_files:
    theme = os.path.basename(os.path.dirname(path))
    name = os.path.basename(path)[:-4]
    mobile_by_theme.setdefault(theme, set()).add(name)
if mobile_files:
    check(set(mobile_by_theme) == {"light", "dark"}, f"mobile themes: {sorted(mobile_by_theme)}")
    check(mobile_by_theme.get("light") == mobile_by_theme.get("dark"), "mobile light/dark card sets differ")
    check(mobile_by_theme.get("light", set()) <= rendered, f"mobile cards without a desktop counterpart: {sorted(mobile_by_theme.get('light', set()) - rendered)}")
    mobile_light = set(re.findall(r"profile/cards/mobile/light/([A-Za-z0-9_.-]+)\.svg", readme))
    mobile_dark = set(re.findall(r"profile/cards/mobile/dark/([A-Za-z0-9_.-]+)\.svg", readme))
    check(mobile_light == mobile_dark, f"mobile sources mismatch: {sorted(mobile_light ^ mobile_dark)}")
    check(mobile_light == mobile_by_theme.get("light", set()), f"mobile README refs differ: {sorted(mobile_light ^ mobile_by_theme.get('light', set()))}")

# 4. No em dash or en dash anywhere in sources or generated text.
dash_files = [
    "README.md",
    os.path.join("profile", "render.mjs"),
    os.path.join("profile", "fetch.mjs"),
    os.path.join("profile", "config.json"),
    os.path.join("profile", "quotes.json"),
] + card_files
for path in dash_files:
    text = read(path)
    for char, label in (("\u2014", "em dash"), ("\u2013", "en dash")):
        if char in text:
            fail(f"{path}: contains {label}")

# 5. Language percentages add up to 100.0.
languages = read(os.path.join("profile", "cards", "dark", "languages.svg"))
percentages = [float(value) for value in re.findall(r'text-anchor="end">([0-9.]+)%</text>', languages)]
if not percentages:
    fail("languages.svg: no percentages found")
else:
    check(abs(sum(percentages) - 100.0) <= 0.05, f"languages.svg: percentages sum to {sum(percentages):.1f}, expected 100.0")

# 6. One animation duration everywhere, orbit and spin at 36s.
durations = set()
for path in card_files:
    durations |= set(re.findall(r"--dur:(\d+)s", read(path)))
check(durations == {"12"}, f"card durations should all be 12s, found {sorted(durations)}")
for path in card_files:
    text = read(path)
    for name, value in re.findall(r"animation:(spin|orbitSpin) (\d+)s", text):
        check(value == "36", f"{path}: {name} runs {value}s, expected 36s")
stack = read(os.path.join("profile", "cards", "dark", "stack.svg"))
periods = {}
for match in re.finditer(r"@keyframes\s+stackStrip(\d)\s*\{", stack):
    index = match.end()
    depth = 1
    start = index
    while index < len(stack) and depth:
        if stack[index] == "{":
            depth += 1
        elif stack[index] == "}":
            depth -= 1
        index += 1
    negative = re.search(r"translateX\(-(\d+)px\)", stack[start:index - 1])
    if negative:
        periods[int(match.group(1))] = int(negative.group(1))
check(bool(periods), "stack.svg: no marquee keyframes found")
rows = {}
for x, y in re.findall(r'transform="translate\((\d+), (\d+)\)"><rect width="\d+" height="\d+" rx="12"', stack):
    if int(y) < 180:
        rows.setdefault(int(y), set()).add(int(x))
check(bool(rows), "stack.svg: no marquee tiles found")
for index, y in enumerate(sorted(rows)):
    xs = sorted(rows[y])
    period = periods.get(index)
    check(period is not None, f"stack.svg: no period for marquee row {index}")
    if period is None or len(xs) < 2:
        continue
    steps = {b - a for a, b in zip(xs, xs[1:])}
    check(len(steps) == 1, f"stack.svg row {index}: uneven tile steps {sorted(steps)}")
    if len(steps) == 1:
        span = xs[-1] + steps.pop()
        check(span % period == 0, f"stack.svg row {index}: strip {span}px does not tile evenly into {period}px periods")
        check(span >= 1280 + period, f"stack.svg row {index}: strip {span}px leaves a gap for a {period}px period in a 1280px viewport")

# 7. Icon assets exist, are non-empty and are wired into the renderer.
render_source = read(os.path.join("profile", "render.mjs"))
icon_files = sorted(glob.glob(os.path.join("profile", "icons", "*")))
check(bool(icon_files), "no icon assets found")
for path in icon_files:
    name = os.path.basename(path)
    check(os.path.getsize(path) > 0, f"{path}: empty icon file")
    stem = name[:-4] if "-light" in name or "-dark" in name else name
    if "-light" in name or "-dark" in name:
        stem = re.sub(r"-(light|dark)$", "", stem)
    check(stem in render_source, f"{path}: not referenced by render.mjs")

# 8. Size budget per card.
for path in card_files:
    size = os.path.getsize(path)
    check(size <= 400 * 1024, f"{path}: {size} bytes, budget is 400 KiB")

if failures:
    print(f"Card check failed with {len(failures)} problem(s):")
    for message in failures:
        print(f"  - {message}")
    sys.exit(1)

print(f"Card check passed: {notes[0]}, {len(referenced)} referenced in README, {len(icon_files)} icon assets.")
