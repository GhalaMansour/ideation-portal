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
s = re.sub(r'(href="style\.css)(\?v=\d+)?"', r'\1?v=%s"' % v, s)
for f in ("config.js", "lang.js", "engine.js", "app.js"):
    s = re.sub(r'(src="%s)(\?v=\d+)?"' % re.escape(f), r'\1?v=%s"' % v, s)
io.open(p, "w", encoding="utf-8").write(s)
print(("stamped v" + v) if s != before else "no asset links found")
