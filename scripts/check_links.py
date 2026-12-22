"""Check README references: local asset paths must exist, external links must not be dead.

Standard library only. Run by GitHub Actions, or locally: python scripts/check_links.py
"""
import os
import re
import sys
import urllib.error
import urllib.request

README = "README.md"
TIMEOUT = 20
UA = "profile-link-checker"

HTML_ANCHOR = re.compile(r'<a[^>]*?href="([^"]+)"')
HTML_IMAGE = re.compile(r'<img[^>]*?src="([^"]+)"')
HTML_SRCSET = re.compile(r'<source[^>]*?srcset="([^"]+)"')
MD_LINK = re.compile(r"(?<!!)\[[^\]]*\]\(([^)\s]+)\)")
MD_IMAGE = re.compile(r"!\[[^\]]*\]\(([^)\s]+)\)")


def candidates(text):
    urls = set()
    for pattern in (HTML_ANCHOR, HTML_IMAGE, MD_LINK, MD_IMAGE):
        urls.update(pattern.findall(text))
    for srcset in HTML_SRCSET.findall(text):
        for entry in srcset.split(","):
            url = entry.strip().split(" ")[0]
            if url:
                urls.add(url)
    return sorted(urls)


def check(url):
    headers = {"User-Agent": UA, "Accept": "image/*,*/*"}
    req = urllib.request.Request(url, headers=headers, method="HEAD")
    try:
        with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
            return resp.status
    except urllib.error.HTTPError as e:
        if e.code in (405, 501):
            req = urllib.request.Request(url, headers=headers, method="GET")
            try:
                with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
                    return resp.status
            except urllib.error.HTTPError as e2:
                return e2.code
            except Exception:
                return 0
        return e.code
    except Exception:
        return 0


def main():
    with open(README, encoding="utf-8") as f:
        refs = candidates(f.read())
    print(f"Checking {len(refs)} references in {README}")
    failures = []
    warnings = []
    checked = 0
    for ref in refs:
        if ref.startswith("mailto:"):
            print(f"SKIP {ref}")
            continue
        if ref.startswith(("http://", "https://")):
            status = check(ref)
            checked += 1
            if status in (404, 410):
                print(f"FAIL [{status}] {ref}")
                failures.append((ref, status))
            elif status == 0 or status >= 400:
                print(f"WARN [{status}] {ref}")
                warnings.append((ref, status))
            else:
                print(f"OK   [{status}] {ref}")
            continue
        path = ref.split("?")[0].split("#")[0]
        if os.path.exists(path):
            print(f"OK   [file] {ref}")
        else:
            print(f"FAIL [missing] {ref}")
            failures.append((ref, "missing"))
    if warnings:
        print(f"\n{len(warnings)} reference(s) could not be confirmed, treated as warning:")
        for ref, status in warnings:
            print(f"  [{status}] {ref}")
    if failures:
        print(f"\n{len(failures)} reference(s) failing:")
        for ref, status in failures:
            print(f"  [{status}] {ref}")
        return 1
    print(f"\nAll references OK ({checked} external checked, {len(warnings)} warning).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
