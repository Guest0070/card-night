# Card night relay

A small Cloudflare Worker that passes messages between the host of a table and the guests, so friends on different networks can play together. Each table is one Durable Object. Messages are passed on, not saved. The relay stores one thing per table, the host's key, and deletes it when the table closes.

Live at `wss://card-night-relay.guest0070.workers.dev`. The game reads the address from `relay` in `mp.js`.

Only pages listed in `PAGES` in `src/index.js` may connect. Add your own address there if you run a copy.

    npx wrangler dev       # run it locally
    npx wrangler deploy    # put it on your own Cloudflare account
