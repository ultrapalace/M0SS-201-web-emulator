# M0SS-201 browser firmware port

The M0SS-201 web instrument uses Ultra Palace's firmware from commit
[280a3f4](https://github.com/marchingband/M0SS-201/tree/280a3f41f43b6f98f6883b1ada56b397b92c9665).
The browser runs the original C DSP, MIDI handler, preset serialization, control logic
and LED renderer. It supplies simulated GPIO, a clock and browser-local flash.
The firmware computes 256-sample blocks at 48 kHz and provides 16-bit audio samples.
The worklet uses the positive side of the balanced output as mono and resamples when
the browser uses another output rate. The physical DAC and analog stage are outside
the browser port.

Build with Python 3 and Emscripten:

```sh
sh port/build.sh
node port/verify.mjs
```

Serve `dist/` over localhost or HTTPS to use Web Audio. Web MIDI depends on the
browser. The preset menu and hardware-style ALT shortcuts access the same 30 slots.
The browser starts on the default patch and keeps saved slots in browser storage.

`port/prepare.py` substitutes browser services for the BL616 dependencies and applies
host compatibility guards for null firmware pointers and MIDI note-stack capacity.
It also makes the SG hold its sequence at 100% recall, as described in the manual.
`vendor/firmware/` contains the corresponding upstream source under GPL-3.0.

## GitHub Pages

The checked-in site is in `dist/`. Publish its contents (not the directory itself) to the root of a `gh-pages` branch with a `.nojekyll` file. In Settings → Pages, select **Deploy from a branch**, **gh-pages**, **/(root)**.
