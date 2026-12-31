# landstrip.github.io

Build the site with Node.js 24, npm and `mandoc`. This example uses the
manual and shield from a Landstrip checkout at `$HOME/src/landstrip`:

```sh
npm ci --ignore-scripts
LANDSTRIP_VERSION=0.28.0 \
  LANDSTRIP_MANPAGE="$HOME/src/landstrip/man/man1/landstrip.1" \
  LANDSTRIP_SHIELD="$HOME/src/landstrip/artwork/landstrip-shield.png" \
  npm run build
```

The build requires all three inputs:

- `LANDSTRIP_VERSION` sets the release number and tag used in documentation
  links. Use the same release as the manual and shield.
- `LANDSTRIP_MANPAGE` is the absolute path to the man page rendered as
  `dist/landstrip.1.html`. Eleventy watches this file in watch mode.
- `LANDSTRIP_SHIELD` is the absolute path to the shield image copied to
  `dist/landstrip-shield.png`.

Set `MANDOC` to override the path to `mandoc`.

## Output

Open `dist/index.html` in a browser. Eleventy checks local links, fragments
and asset references in `dist/` and fails the build on broken references.
It does not fetch external links. Git retains past Pages deployments.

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
support `gh run watch`. Only a successful deployment makes the release
public. Retry with the same archive: a matching public release skips deployment.

## Fonts and artwork

The site serves IBM Plex Sans and IBM Plex Mono from `src/fonts/`. The Latin-1
WOFF2 files come from [IBM Plex at `2e90fe366fdc`][plex]; the upstream `OFL.txt`
accompanies them in the published site. No font CDN is needed.

See [ARTWORK.md](ARTWORK.md) for image credits and licenses.

[plex]:
  https://github.com/IBM/plex/tree/2e90fe366fdc27c12682db13e5aa20ded3d90908
