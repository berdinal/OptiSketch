# Darkfield DHM generation check

One live request to the configured GPT-6.2 Sol model through OptiSketch at commit
`ed90552` returned [this editable project](generated.json). Use **Open** to inspect it.
It is an unmodified model response after normal app validation and ID assignment.
It is a diagnostic example, not a validated instrument design.

> Design a transmission dark-field digital holographic microscope (DHM) using a 532 nm laser and an off-axis Mach-Zehnder interferometer. Include a sample, microscope objective, a 4f relay with a central Fourier stop to reject unscattered illumination, a reference arm with intensity adjustment, recombination and a camera. Label all parts. Make both paths reach the same camera at slightly different angles. Use labeled stand-ins for missing symbols.

## What worked

The model placed a sample 25 mm in front of a nominal 25 mm objective.
The 80 mm tube lens at x = 480 puts the nominal intermediate image at 560.
The relay then has distances of 100, 100, 175 and 175 mm from that image
through L1, stop and L2 to the camera. These are consistent with the labeled
focal lengths in an ideal thin-lens layout. The app does not verify conjugacy.
The output used long explanatory labels that would need shortening for print.

## Reproducing the baseline

The table below records the original tracer at commit `ed90552`. The current
tracer preserves the weak reference, so the first row now shows the reference
and the third shows both rays. This JSON still uses a full blocker and a filter
as stand-ins. In the current app choose **Examples → Darkfield DHM** to inspect
the equivalent geometry with native components. See the [transmission figure](figure.svg)
and the [reflection schematic](../../README.md#reflection-darkfield-dhm).

## Original camera results

Run `node docs/darkfield-dhm/check.mjs` from the project root after installing
dependencies. It traces the saved JSON without calling an API or changing it.

| Fourier stop | Reference ND transmission | Camera ray endpoints (y in mm, direction in degrees) |
| --- | --- | --- |
| Present | 1% | None |
| Present | 100% | 501.134, +0.650° |
| Removed | 1% | 500.000, 0° |
| Removed | 100% | Both endpoints above |

The bypasses isolate two limitations. Removing the stop admits the direct
illumination and defeats darkfield. The two endpoints are 1.134 mm apart.
Hitting the same detector symbol does not demonstrate overlap on a physical sensor.

## Priorities identified in the original review

1. **Schematic fidelity.** Add a sample plane, a microscope objective with magnification and NA,
   a central obscuration with size and position, and a camera with active area and pixel pitch.
   Show direct and scattered paths separately. Add compact labels and separate notes.
2. **Trace diagnostics.** A unit input gives 0.5 after splitting, 0.475 after the mirror,
   and 0.00475 after the ND filter. The fixed 0.05 cutoff silently discards it.
   Separate visibility from power, retain weak paths with a bounded segment budget,
   and flag unexpected terminations. Check relay distances, beam footprints, arm lengths
   and camera sampling. The model's 1% setting is illustrative, not measured.
3. **Physical prediction.** A transparent filter cannot generate a scattered field.
   The current objective is graphical, the blocker absorbs the single central ray,
   and Gaussian envelopes do not carry a sample image. Propagate complex sample fields,
   apply the pupil and Fourier mask, combine with a coherent tilted reference and
   integrate intensity over pixels to predict fringes. Reconstruction is a separate step.

For the optical principles see the [Max Planck Institute bioimaging lab guide](https://mpl.mpg.de/fileadmin/user_upload/Sandoghdar_Division/Teaching/WS2020_21_ILS_BioImaging/Script_01.pdf#page=24)
and [ARCNL dark-field off-axis DHM, section 2](https://ir.arcnl.nl/pub/448/00352publishedVersion.pdf#page=4).
The latter illustrates a different diffraction-order geometry.
