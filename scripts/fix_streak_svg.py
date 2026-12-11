"""Strip fade-in CSS animation styles from the generated streak SVG.

GitHub renders README SVGs as images. CSS keyframe animations are not applied there,
so elements left at opacity: 0 never appear. Run by GitHub Actions on every streak
generation. Standard library only.

Usage: python scripts/fix_streak_svg.py profile/streak.svg
"""
import re
import sys


def fix(path):
    with open(path, encoding="utf-8") as f:
        content = f.read()
    before = content
    content = re.sub(r"style='opacity: 0; animation: fadein [^']*'", "style='opacity: 1;'", content)
    content = re.sub(r"style='animation: currstreak [^']*'", "style='font-size: 28px;'", content)
    if content == before:
        print("No animated styles found; SVG left unchanged")
    else:
        with open(path, "w", encoding="utf-8") as f:
            f.write(content)
        print("Stripped fade-in styles from", path)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python scripts/fix_streak_svg.py <path>")
    fix(sys.argv[1])
