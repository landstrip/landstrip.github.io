# landstrip.github.io

Eleventy builds the site and renders the Landstrip manual. Install Node.js 24,
npm and `mandoc`. This example uses a checkout at `$HOME/src/landstrip`:

```sh
npm ci --ignore-scripts
LANDSTRIP_VERSION=0.28.0 \
  LANDSTRIP_MANPAGE="$HOME/src/landstrip/man/man1/landstrip.1" \
  LANDSTRIP_SHIELD="$HOME/src/landstrip/artwork/landstrip-shield.png" \
  npm run build
```

Set all three inputs to match the same Landstrip release:

- `LANDSTRIP_VERSION` sets the release number and tag in documentation links.
- `LANDSTRIP_MANPAGE` is the absolute path to the man page rendered as
  `dist/landstrip.1.html`. Eleventy watches this file in watch mode.
- `LANDSTRIP_SHIELD` is the absolute path to the shield image copied to
  `dist/landstrip-shield.png`.

Set `MANDOC` to override the path to `mandoc`.

## Output

Open `dist/index.html` in a browser. Broken local links, fragments or asset
references fail the build. Eleventy does not fetch external links.

## Publish

In **Settings > Pages**, set **Source** to **GitHub Actions** and make the
site public. In **Settings > Environments > github-pages**, allow release
tags (for example, add a tag rule for `*.*.*`). A branch rule for `main`
does not allow deployments from tags.

Orgwide supplies `VERSION=X.Y.Z` and an absolute `ASSETS` directory. To stage
an archive yourself after the build above:

```sh
export VERSION=0.28.0 ASSETS="$PWD/.git/releases/0.28.0"
mkdir -p "$ASSETS"
tar --format=ustar -czf "$ASSETS/site-$VERSION.tar.gz" -C dist .
make publish-check
```

`ASSETS` defaults to `.git/releases/$VERSION`. The read-only check needs no
release tag. It checks the archive, public Pages configuration (GitHub
Actions), and any existing release asset. Use `GH` to override `gh`.

Run `make publish` only after the signed site tag is on GitHub. Its message
must include `landstrip.github.io: <full HEAD SHA>` and the output of
`shasum -a 256 site-$VERSION.tar.gz` run in `ASSETS`. `make publish` checks
the tag signature locally and on GitHub, then uploads the archive to a draft
release. The tagged workflow verifies and deploys that archive without
rebuilding. The version must match the latest native release.

Use a `gh` version that returns the dispatched run URL and credentials that
support `gh run watch`. After the workflow succeeds, `make publish` fetches
`/` and `/landstrip.1.html` from `https://landstrip.github.io` without caching
or following redirects. Each request has a 10-second timeout. The responses
must match `index.html` and `landstrip.1.html` in the archive verified against
the signed tag, byte for byte. The publisher retries for about 11 minutes
while the CDN updates. If verification times out, the release stays in draft.

Only after both pages match does the publisher recheck the tag and draft
archive and make the release public. Retry with the same archive. If the
matching release is already public, the publisher skips deployment and live
checks, even for an older tag.

## Fonts and artwork

The site serves IBM Plex Sans and IBM Plex Mono from `src/fonts/`. The Latin-1
WOFF2 files come from [IBM Plex at `2e90fe366fdc`][plex]; the upstream `OFL.txt`
accompanies them in the published site. No font CDN is needed.

See [ARTWORK.md](ARTWORK.md) for image credits and licenses.

[plex]:
  https://github.com/IBM/plex/tree/2e90fe366fdc27c12682db13e5aa20ded3d90908
