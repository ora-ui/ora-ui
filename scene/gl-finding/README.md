# Finding: the landing scene in WebGL (#418)

**Recommendation: combine.** Keep the plate as the first paint, let the WebGL scene take over from it, and drop the sprites. Don't ship it until it has run on a real phone. If that test goes badly, keep today's page.

- **The picture holds up.** WebGL is as close to the Cycles render as today's plate is, in both themes.
- **It costs the same or less to download**, and nothing at all when the theme changes.
- **It is slower to come alive.** On the throttled phone profile the full picture shows at the same moment, but controls react visibly after about 7.3 s, against 3.9 s today.
- **Not known:** GPU time, heat and battery on a phone. Everything here ran on a desktop RTX 2060 SUPER.

Try it at `/lab/landing-gl`, beside `/lab/landing`.

## How it looks

Today's page is on the left, WebGL on the right. The crops are 1:1 at 2x: controls, dashed grid, hatching, logo, checkboxes, brick.

|                | Light                    | Dark                    |
| -------------- | ------------------------ | ----------------------- |
| 1440×900, 1x   | [view](1x-light.webp)    | [view](1x-dark.webp)    |
| 1440×900, 2x   | [view](2x-light.webp)    | [view](2x-dark.webp)    |
| Phone, 412×823 | [view](phone-light.webp) | [view](phone-dark.webp) |
| Crops          | [view](crops-light.webp) | [view](crops-dark.webp) |

Mean difference per colour channel, out of 255, at 1440×900:

|                             | Light | Dark |
| --------------------------- | ----- | ---- |
| WebGL against Cycles        | 0.69  | 1.12 |
| Today's page against Cycles | 0.82  | 1.05 |
| WebGL against today's page  | 0.93  | 1.26 |

Where WebGL is still visibly off:

- **Toy bricks, light theme.** The studs cast no shadow on the brick, so the white brick looks almost smooth and the blue one too pale.
- **Input fields.** The sheen at their left end is up to about 13/255 too dark.

## The trouble spots from the issue

- **Moving parts against baked shadows.** Solved. Only the fixed pieces' shadows are baked. The shader works out the shadow of each moving piece from its outline.
- **Thin dashes and hatching.** Solved. MSAA alone isn't enough, so the shader calculates how much of each pixel a stroke covers. The lines are as clean as the plate's.
- **Edges.** MSAA alone leaves the tilted edges and the thin lit rims stair-stepped. The canvas is drawn at up to twice the screen's density, capped at 3x and 12 million pixels, and scaled down. Touch devices skip this.
- **Depth of field.** Drop it. Turning it off in Cycles changes the image by 0.004/255 on average and 6/255 at most.
- **AgX.** three's `AgXToneMapping` doesn't match Blender's "Medium High Contrast": the dark floor comes out at 30/34/40 instead of 18/21/25. A 20 KB lookup table exported from Blender's own colour config fixes it.
- **Overlay.** The invisible Ora controls sit within 0.1 px of where they are today. Hover, press, focus, checkboxes and the switch all work.

## What it costs

Bytes over the wire on a first visit:

|                    | Today, light | WebGL, light | Today, dark | WebGL, dark |
| ------------------ | ------------ | ------------ | ----------- | ----------- |
| Art                | 575 KB       | 245 KB       | 870 KB      | 300 KB      |
| JS                 | 404 KB       | 727 KB       | 404 KB      | 727 KB      |
| Everything         | 1,077 KB     | 1,076 KB     | 1,371 KB    | 1,130 KB    |
| First theme change | 870 KB       | 0            | 575 KB      | 0           |

WebGL's art is the plate (124 KB light, 179 KB dark) plus 121 KB that serves both themes: 81 KB of geometry, 19 KB of baked light and the 20 KB lookup table. The extra JS is three and React Three Fiber.

Time on the throttled phone profile (150 ms RTT, 1.6 Mbps, 4x slower CPU, cold cache):

|                                                | Today  | WebGL  |
| ---------------------------------------------- | ------ | ------ |
| Full scene on screen (filmstrip, light, 1 run) | 3.14 s | 3.15 s |
| Controls react visibly, light (median of 5)    | 3.9 s  | 7.3 s  |
| Controls react visibly, dark (median of 5)     | 4.1 s  | 7.4 s  |

For today's page the last two rows are its LCP, which is a late sprite and not the plate. For WebGL they are its first frame. Don't compare the two pages' LCP or FCP directly: Chrome doesn't count a full-page image as LCP, and WebGL's early FCP (1.1 s) comes before the picture is on screen.

Links work before WebGL is live, but hover, press and switch states don't show. Part of the wait can be avoided: the 3D code is only requested once the page has hydrated, the geometry after that, and the textures after the geometry. Preloading them would overlap those steps. I haven't tried it.

The theme changes in a single frame, so nothing fades. Frames while the switch slides and the theme changes, six times over:

|                                              | Today                   | WebGL                       |
| -------------------------------------------- | ----------------------- | --------------------------- |
| Desktop, 2x: frames over 20 ms               | 0 of 258                | 0 of 258                    |
| Phone size, 4x slower CPU: frames over 20 ms | 7 of 239 (worst 133 ms) | 1 of 257 (33 ms)            |
| GPU time per frame, desktop 2x               | not measured            | 6.1 ms median, 8.9 ms worst |

The scene is 11 draw calls and 38,000 triangles. It draws only when something changes: none in 2 s of idling, so it shouldn't drain a battery at rest.

## Before shipping

1. Run `/lab/landing-gl` on a real mid-range phone. Check that hovers and the switch stay smooth and the page doesn't heat up. This decides between shipping and keeping today's page.
2. Preload the 3D code and its files, then measure again.
3. Decide what visitors without WebGL get. Dropping the sprites leaves them a still plate with working links and no visible states. The page also needs to handle a lost WebGL context.
4. Fix the brick studs.
5. Render today's sprites again if they stay: the logo tile's ragged bottom edge came from the Blender mesh, which is now fixed, but the plate still shows it.

## Run it again

```sh
BLENDER="python D:/webdev/home/scripts/blender.py" scene/gl.sh   # bake and export, about 5 minutes
cd apps/www
export NEXT_DIST_DIR=.next-e2e NEXT_PUBLIC_ORA_E2E=1
pnpm build && pnpm exec next start -p 3419
# in another terminal, from the repo root
node scene/gl-compare.mjs 3419 1x,2x,phone light,dark
node scene/gl-measure.mjs load 3419 5
node scene/gl-measure.mjs frames 3419
```

The bake used Blender 5.3, and only `three` and `@react-three/fiber` were needed, not drei. The filmstrip, GPU timing and theme-change bytes came from throwaway scripts that aren't in the repo.
