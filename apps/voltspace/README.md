Volt Space 3D sky
=================

The 3D sky page of https://voltspace.space/sky/, a Bangla astronomy site.
It runs this engine unchanged (built from this fork) and draws its own labels
over the sky, because the engine's text renderer does not shape Bangla.

- `sky.html`: a copy of the live page. It is AGPL-3.0, like the engine.
- `sky-scene.js`, `sky-scene-haor.js`: the rooftop and the haor that the page lays
  over the engine's ground, lit by the engine's Sun and Moon. AGPL-3.0 too.
- `sky-wait.js`, `wait.js`: the loading view, the real bright stars, Moon, Sun and
  planets drawn while the engine downloads. AGPL-3.0 too.
- `sky-common.js`, `sky-compass.js`, `sat-media.js`, `bd1-draw.js`, `share.js`, `theme.js`,
  `site.css`: the site's own helpers and styling that the page loads. AGPL-3.0 too.
- The engine's own labels are turned off; the page projects each object with
  `convertFrame(..., 'VIEW', ...)` and the stereographic formula of
  `src/projections/proj_stereographic.c`, then draws text on a 2D canvas.
- Sky data: the small set in `apps/test-skydata` (stars, deep-sky objects,
  Milky Way, Sun and Moon, western sky culture), served from voltspace.space.

Build
-----

    docker run --rm --platform linux/amd64 -v "$PWD:/app" -w /app emscripten/emsdk:1.39.17 \
      bash -c "pip3 install -q 'scons<4.6' && source /emsdk/emsdk_env.sh && make js-es6"

The output, `build/stellarium-web-engine.js` and `.wasm`, is copied to the
site's `assets/sky3d/`.
