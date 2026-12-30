# landstrip.github.io

Build the site with Node.js 24, npm and `mandoc`. This example uses the
manual and shield from a native Landstrip checkout at `$HOME/src/landstrip`:

```sh
npm ci --ignore-scripts
LANDSTRIP_VERSION=0.28.0 \
  LANDSTRIP_MANPAGE="$HOME/src/landstrip/man/man1/landstrip.1" \
  LANDSTRIP_SHIELD="$HOME/src/landstrip/artwork/landstrip-shield.png" \
  npm run build
```

Open `dist/index.html` in a browser. All three inputs are required:

- `LANDSTRIP_VERSION` sets the release number and tag used in documentation
  links. Use the same release as the manual and shield.
- `LANDSTRIP_MANPAGE` is the absolute path to the man page rendered as
  `dist/landstrip.1.html`. Eleventy watches this file in watch mode.
- `LANDSTRIP_SHIELD` is the absolute path to the shield image copied to
  `dist/landstrip-shield.png`.

Set `MANDOC` to override the path to `mandoc`.

The build checks local links, fragment identifiers and asset references in the
generated HTML. A broken reference fails the build before publication. External
links are not fetched.

## Fonts and artwork

The site serves IBM Plex Sans and IBM Plex Mono from `src/fonts/`. The Latin-1
WOFF2 files come from [IBM Plex at `2e90fe366fdc`][plex]; the upstream `OFL.txt`
accompanies them in the published site. No font CDN is needed.

See [ARTWORK.md](ARTWORK.md) for image credits and licenses.

[plex]:
  https://github.com/IBM/plex/tree/2e90fe366fdc27c12682db13e5aa20ded3d90908

## Output

The source tree contains Eleventy templates. The generated site lives in
`dist/`. The Git history also retains the earlier Pages deployments.
