/* ============================================================
   Demo configuration.

   aiEndpoint: the URL of the screening worker (see ai-worker/).
   Left empty, the demo uses its built-in rules — deterministic,
   offline, free, and safe to show anywhere. Paste a worker URL
   and the same demo screens with a real model instead, falling
   back to the rules automatically if the worker is unreachable.

   Kept empty on purpose. A production endpoint must be owned by
   JCA, not by an individual: the key, the account and the bill.

   To try it before that exists, run the worker on your own
   machine and point this at it — see ai-worker/README.md:

       window.DEMO_CONFIG = { aiEndpoint: "http://127.0.0.1:8787" };

   No API key goes in this file, or anywhere else in this
   repository. The key lives only in the worker's secrets.
   ============================================================ */
window.DEMO_CONFIG = {
  aiEndpoint: window.location.hostname === 'audit-jca-ideation-live.ghalamansour.workers.dev'
    ? window.location.origin : 'https://jca-ideation-live.ghalamansour.workers.dev'
};
