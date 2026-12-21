# Shamir share curves

An interactive picture of Shamir secret sharing for any k of n, at
<https://sss-visualizer.noii.cat>. Collect shares from their owners and see
which curves still fit: a fan of candidates below the threshold, one curve at
it. A second view shows the same sharing modulo 97, which is what an
implementation computes.

Plain HTML, CSS and two ES modules in `public/`, with no build step:

- `app.js` holds the mathematics and draws the chart.
- `minis.js` draws the share owners: the mini from the Sans Self logo, with
  coat and hair colours picked from a seed.

To look at it locally, serve `public/` over HTTP (modules do not load from
`file://`):

```sh
python3 -m http.server --directory public
```

`./deploy.sh` publishes it. The gateway that serves it is `platform/sites` in
Sans-Self/Infrastructure.

## Licence

The code is under the MIT licence (`LICENSE`). The pixel art is not: the mini
in `public/minis.js` and the files in `public/art/` are Sans Self's own
drawings and stay all rights reserved. Departure Mono and Atkinson Hyperlegible
Next are under the OFL; their licences sit next to the fonts.
