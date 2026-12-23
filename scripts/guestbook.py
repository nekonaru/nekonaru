"""Collect open guestbook issues into profile/guestbook.json.

Standard library only. Runs from the Guestbook workflow, or locally:
GITHUB_TOKEN=... python scripts/guestbook.py
"""
import json
import os
import re
import urllib.request

REPO = os.environ.get("GITHUB_REPOSITORY", "nekonaru/nekonaru")
TOKEN = os.environ.get("GH_TOKEN") or os.environ.get("GITHUB_TOKEN")
OUT = "profile/guestbook.json"
PREFIX = "[guestbook]"
MAX_ENTRIES = 6
MAX_LEN = 140


def api(url):
    headers = {"Accept": "application/vnd.github+json", "User-Agent": "profile-guestbook"}
    if TOKEN:
        headers["Authorization"] = f"Bearer {TOKEN}"
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=20) as response:
        return json.load(response)


def clean(text):
    text = text or ""
    text = text.replace("\u2014", "-").replace("\u2013", "-").replace("\u2028", " ").replace("\u2029", " ")
    text = "".join(
        " " if ord(ch) < 32 or 0x7F <= ord(ch) <= 0x9F or 0xD800 <= ord(ch) <= 0xDFFF or ord(ch) in (0xFFFE, 0xFFFF) else ch
        for ch in text
    )
    text = re.sub(r"<[^>]+>", " ", text)
    text = re.sub(r"!?\[([^\]]*)\]\([^)]*\)", r"\1", text)
    text = re.sub(r"https?://\S+", "", text)
    text = re.sub(r"[`*_>#~|]+", "", text)
    text = " ".join(text.split())
    return text[:MAX_LEN]


def main():
    entries = []
    url = f"https://api.github.com/repos/{REPO}/issues?state=open&per_page=100&sort=created&direction=desc"
    for issue in api(url):
        if issue.get("pull_request"):
            continue
        if not issue.get("title", "").lower().startswith(PREFIX):
            continue
        labels = {label.get("name", "").lower() for label in issue.get("labels", [])}
        if "approved" not in labels:
            continue
        message = clean(issue.get("body"))
        if not message:
            continue
        entries.append({
            "author": issue["user"]["login"],
            "message": message,
            "date": issue["created_at"][:10],
            "number": issue["number"],
        })
    entries = entries[:MAX_ENTRIES]
    previous = None
    try:
        with open(OUT, encoding="utf-8") as handle:
            previous = json.load(handle)
    except (OSError, ValueError):
        pass
    if previous == {"entries": entries}:
        print("No guestbook changes")
        return
    with open(OUT, "w", encoding="utf-8", newline="") as handle:
        json.dump({"entries": entries}, handle, indent=2, ensure_ascii=False)
        handle.write("\n")
    print(f"Wrote {len(entries)} guestbook entries")


if __name__ == "__main__":
    main()
