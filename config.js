/* ============================================================
   Where the conversation happens.

   One endpoint, every visitor, no code. Whoever opens the link
   talks to the model - that is the whole point of handing
   somebody a link.

   This was briefly split in two, a free public door and a gated
   trial door, to keep a shared code off the public link. The
   code is gone, so the reason for the split is gone with it: a
   second door would only serve the weaker rules-based flow to
   people who came for the real thing.

   What that leaves: every turn is paid out of a personal Claude
   balance, with nothing between the link and that balance. The
   cap belongs on the account, not in this file.

   No API key goes here, or anywhere else in this repository. It
   lives only in the worker's secrets.
   ============================================================ */
window.DEMO_CONFIG = {
  /* Served by the worker itself? Talk to this origin, so the audit
     copy and any preview each use their own deployment. Anywhere
     else - the GitHub Pages site, localhost - talk to the live one. */
  aiEndpoint: /\.workers\.dev$/.test(window.location.hostname)
    ? window.location.origin
    : 'https://jca-ideation-live.ghalamansour.workers.dev'
};
