# ASCII Portrait Studio

A free, local-processing portrait tool based on aiwithaarzoo/animated-ASCII-portrait (MIT; see LICENSE-UPSTREAM). No runtime packages, server, account, or paid API. Open index.html directly, or deploy this directory as a static Vercel project.

## Use

1. Choose an original JPG, PNG or WebP under 15 MB and 40 megapixels. A close-up, evenly lit head-and-shoulders portrait gives the strongest result. Do not re-upload an ASCII screenshot: the original facial detail is already gone.
2. Fine detail is the default. Use Ultra for more samples; use Light on slower devices.
3. Open Adjust effect & framing. Increase Brightness gently for dark photos. Zoom, then drag the image to centre the face. Fit photo restores the entire image.
4. Keep Photo blend at zero for pure ASCII. Increasing it intentionally mixes in the original photo. View → Original photo is a direct comparison.
5. Set eyes shows the original photo. Tap the left eye, right eye, then chin. This enables blinking and eye tracking for that photo only.
6. Tap for ripples, Pause to stop animation, Replay to repeat the reveal, and Save PNG to download the visible photo area.

White-background removal is optional because automatic removal can erase white clothes and other bright details. Glow is off by default to preserve character edges. Reduced-motion preferences disable animation. PNG is a still image, not an animated video.

## Changes from the supplied ZIP

- Finer, bounded character grids; real glyph metrics avoid horizontal overlap.
- Preserved luminance and RGB relationships rather than normalizing every colour to near-white brightness.
- Reduced local sharpening, optional bloom, and no automatic white-background removal.
- Aspect-ratio-preserving fit for portrait and landscape images on mobile and desktop.
- Zoom and drag framing, original comparison, photo-only export, touch-release cleanup, bounded ripples, and frame-time-based pointer smoothing.
- Type, size, decode and export errors; failed replacements preserve the previous photo; storage restrictions do not prevent loading.
- Original breathing, hair, blink and ripple effects retained. Hair and eyes require manual calibration; this is not an AI face detector.

## Verification

Run `node --check animated-ascii.js` and `node --check portrait.js`.

The optional native-canvas regression harness is `node tests/render.cjs`. It uses @napi-rs/canvas in the test environment only; the web app has no dependencies. Ask before installing test dependencies. Tests cover three viewport shapes, aspect fit, sample bounds, white-content preservation, true reduced motion, original comparison, calibration coordinates, cropped export, invalid uploads and pause. Native-canvas checks complement browser testing; they do not prove identical font rendering on every device.

No user photos or private files belong in this repository. Processing stays in browser memory. The page has no analytics or upload endpoint.
