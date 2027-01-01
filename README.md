# advfab.org

Source for advfab.org

The pages share one light design system with the Public Edge and Among Clusters
sites (`styles.css`, `boot.js`, `site.js`) and load the shared header and
footer from `shell/` (see below); `_headers` also allows the contact card in
the CSP. `fabric.js` draws the home-page evidence fabric from
`wiki/data/cluster-snapshot.json`.

## Public AdvFab snapshot

`/wiki/` is a read-only public projection of the evidence surfaces used by the
Advanced Fabric Headlamp plugin. `wiki/data/cluster-snapshot.json` contains only
aggregates, timestamps, booleans, counts, and domain-separated SHA-256
fingerprints. Raw Kubernetes objects and infrastructure identifiers must never
be added to this repository.

Identifiers use `SHA-256("advfab.org/public-v1\\0" + identifier)` truncated to
12 hexadecimal characters. Low-entropy identifiers that could be guessed must
be omitted instead of hashed. Refreshes must use the reviewed platform read API,
perform projection in memory, and inspect the resulting diff before commit.

## Live Wiki and community pages

`scripts/build-live.mjs` copies these static pages into `_site/` and adds pages
generated from [advanced-fabrics-core](https://github.com/pillars-infra/advanced-fabrics-core)
at build time:

| Path | Source |
| --- | --- |
| `/handbook/` | the core repository's [GitHub Wiki](https://github.com/pillars-infra/advanced-fabrics-core/wiki), one crawlable page per Wiki page (`/wiki/` stays the evidence snapshot) |
| `/community/` | Live public GitHub Discussions, commits, issues, organization projects and releases |
| `/sitemap.xml`, `/robots.txt`, `/CNAME`, `/live.json` | generated for `advfab.org` |

GitHub Pages deploys `_site/` from the `pages` workflow on every push to `main`,
every three hours, on `workflow_dispatch` and on `repository_dispatch`. Pull
requests run the same build and checks without deploying. Markdown is rendered
with raw HTML escaped, and the build fails if generated pages contain private
addresses or key material, so the last good deployment stays live.

## Header and footer

`shell/` holds the header, the footer and the product icons of the Pillars sites. They are
built files and are served from this domain, so the page needs no other host for them. Do
not edit them here. The source and the build are in
[brand-assets](https://github.com/biziops/brand-assets#header-and-footer-for-sites-of-other-brands):

```sh
node scripts/build-site-shell.mjs shells/pillars.json ../advanced-fabrics-website/shell
```

`node scripts/check-shell.mjs _site` checks that they are unchanged and that no page takes
its header, footer, icons or links from elsewhere. The site build adds their version to
every address, so browsers pick up a new one at once.

## Domain

`advfab.org`, `www.advfab.org` are proxied CNAMEs in Cloudflare that reach
GitHub Pages. The Pages custom domain and the workflow build source are declared
in `re8ch/service-backend` `operations/github-presence/presence.yaml`.

Local build: `node --test scripts/test-live.mjs && node scripts/build-live.mjs`.
