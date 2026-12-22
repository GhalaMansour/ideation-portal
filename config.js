/* ============================================================
   Which front door is this?

   There are two, and they must not behave the same way.

   THE PUBLIC SITE (ghalamansour.github.io) stays free and open.
   aiEndpoint is empty there, so it runs on the built-in rules:
   no trial code, no sign-in, no spend. Anybody can be sent that
   link and it simply works.

   THE TRIAL (the worker's own URL) is the live conversation with
   a real model, paid for out of a personal Claude balance. It
   asks for a trial code because the worker will not answer
   without one.

   The reason they are split: a static page cannot keep a secret.
   Any token the page holds, a visitor can read. So the gate has
   to live in the worker - and a gate on the PUBLIC link would
   only mean turning away the people the public link is for,
   while a public link with NO gate would hand the balance to
   anyone who found it. Separating the doors is what lets the
   demo be open and the balance be safe at the same time.

   No API key goes in this file, or anywhere else in this
   repository. The key lives only in the worker's secrets, and
   the trial code only in the visitor's own browser.
   ============================================================ */
/* The test is "is the worker itself serving this page?", not a list
   of hostnames. The worker serves the trial assets from its own
   origin, so any *.workers.dev host is a deployment of it - the
   live one, the audit copy, any future preview - and each should
   talk to itself rather than to a name written down here. Every
   other origin, the public site and localhost included, gets the
   rules. Matching on the suffix after a dot, so a lookalike such
   as notworkers.dev cannot slip through. */
window.DEMO_CONFIG = {
  aiEndpoint: /\.workers\.dev$/.test(window.location.hostname)
    ? window.location.origin : ''
};
