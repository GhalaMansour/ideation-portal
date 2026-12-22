#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Stamp index.html's asset links with the commit count.

A browser that has loaded this site before will keep serving the
old app.js from its cache, so a deploy appears to do nothing. That
is not a theoretical problem: it happened twice while testing
changes on the live site, and it would hit anybody we send the link
to. A version in the query string makes each deploy a new URL.

Run it before committing a change to a script or the stylesheet.
"""
import io, re, subprocess, sys, pathlib

here = pathlib.Path(__file__).parent
v = subprocess.check_output(["git", "rev-list", "--count", "HEAD"], cwd=here).decode().strip()
v = str(int(v) + 1)                      # this commit is not made yet
p = here / "index.html"
s = io.open(p, encoding="utf-8").read()
before = s
# Every local script and stylesheet the page links, found in the page
# itself. The list used to be written out here by hand, and four
# assets added later - live-chat.js among them - were simply left
# behind at v=2 while the rest moved on, so a visitor who had opened
# the trial once kept the old conversation UI no matter what shipped.
# A list maintained by hand is a list that forgets.
pattern = re.compile(r'(?P<attr>src|href)="(?P<file>[^"?:]+\.(?:js|css))(?:\?v=\d+)?"')
seen = []
def stamp(m):
    seen.append(m.group("file"))
    return '%s="%s?v=%s"' % (m.group("attr"), m.group("file"), v)
s = pattern.sub(stamp, s)
io.open(p, "w", encoding="utf-8").write(s)
if s == before:
    sys.exit("nothing stamped - check index.html's asset links")
print("stamped v%s on %d assets: %s" % (v, len(seen), ", ".join(seen)))
