# OptiSketch

Sketch optical setups, trace idealized beams and export publication figures.

## Run locally

Use Node.js 22 or newer. Run `npm ci` and `npm run dev`, then open the local
URL printed by Vite. Editing, examples and export work without an API key.

## Use your own OpenAI key

Open **AI settings**, enter your OpenAI project API key, and select **Use key**.
Use **Generate** to sketch a new bench or **Edit with AI** to preview a change.
The default browser model is `gpt-5-mini`. You can enter another model with
Responses API and Structured Outputs support.

In this mode, the app sends AI requests directly to OpenAI from your browser.
OpenAI bills your project. The app keeps the key in memory for the current tab.
Choose **Remove key** to clear it immediately. Only enter your key on an
OptiSketch instance you trust, served over HTTPS or localhost.

## Optional local server configuration

1. Create a file named `.env.local` in the project root using `.env.example` as a template.
2. Set `OPENAI_API_KEY` to an OpenAI project key. Optionally set `OPENAI_MODEL`
   to a Responses API model with Structured Outputs. The default is `gpt-6-luna`.
3. Restart the server. Choose **Generate** and describe a setup. For example,
   try “A 532 nm laser reflected upward by a mirror into a detector.”

Generation sends the description to OpenAI and incurs API usage charges.
The local server validates the response and returns editable components.
Check generated geometry and optical assumptions before using a figure.

The local generation route runs under `npm run dev` and `npm run preview`
(after `npm run build`). For a static deployment, publish `dist` over HTTPS. Visitors can use their
own key through **AI settings**. To offer a shared server key, mount the handler
in `services/generationRoute.ts`
at `/api/generate` behind authentication and usage limits. Keep the key on
the server. Never prefix it with `VITE_`.

## Editing with AI

Choose **Edit with AI** on an existing bench and describe a change. For example,
open **Reflection DHM · SLM** and ask “Insert an ND filter halfway between M1
and M2 in the reference arm.” Compare **Original** and **Proposed**, then
refine the draft, discard it or apply it. One undo restores the entire prior setup.

Selecting components first turns on **Only edit selection**. Uncheck it for
additions or changes to other components, including rerouting incoming links.
Locked components remain protected. Selection limits the edits, not the context
sent to OpenAI. Each preview or refinement sends the current diagram and request
without component notes and uses the same server configuration as generation.
Review the paths and labels before applying.

## Sketching and figure export

OptiSketch opens with an editable Mach–Zehnder example. Choose **New** for
a blank bench. Search the component library, click to add near the center,
or drag onto the bench. Select a row in Setup to inspect an optic. Use the
panel buttons to show the library and inspector on small screens. The bottom
zoom controls include Fit setup. Save with Cmd/Ctrl+S, deselect with Escape,
and remove unlocked selections with Delete or Backspace.

Choose **Examples** to edit a Mach–Zehnder interferometer, polarization
analysis bench, fiber coupler, dichroic combiner or Gaussian telescope. Save
editable projects as JSON. Existing coordinates are interpreted as millimetres.

![Mach–Zehnder example exported at 85 mm](docs/mach-zehnder.svg)

Choose **Export** to preview the full apparatus. The crop ignores the current
zoom and selection. Label positions are automatic. Check crowded diagrams in
the preview and adjust label size or edit the SVG text in a vector editor.

- **Print** uses 85 or 180 mm as convenient presets. Check your journal's width
  and minimum text size. SVG stores physical width. PNG uses the pixel count
  required at 300 or 600 ppi when placed at that width, independent of file metadata.
- **Slides** produces a 1920 px wide figure with the apparatus aspect ratio.
  Transparent output uses dark lettering suitable for light slides.

Run `npm test` to check example paths, cropping and label bounds.

## Editing

- Drag on empty space to select components by their centers. Shift-drag on empty space
  adds to the selection. Escape cancels the box. Shift-click toggles an optic or group.
  Two selected centers show their distance.
- Shift-drag an optic or label to constrain movement to one axis. Release Shift to move freely.
  Arrow keys nudge selected components 1 mm, or 10 mm with Shift. Cmd/Ctrl+A selects
  everything and Cmd/Ctrl+D duplicates the selection, including internal beam connections.
- Select multiple components to align a row or column in the inspector. Click a selected
  optic to make it the alignment anchor. With three or more independent items, **Space X**
  and **Space Y** distribute centers evenly between the two extremes.
- Group preserves a selection for later moves. Lock prevents edits, movement and deletion.
  Position changes translate the selection. Rotation and optical controls affect the active optic.
- Use Cmd/Ctrl+Z and Cmd/Ctrl+Shift+Z outside inputs for undo and redo.
- Grid pitch is a view setting. Dragging snaps to 5 mm and nearby axes.
  Hold Ctrl while dragging for grid pitch or Alt/Option for 1 mm without alignment.
  The coordinates describe centers. Symbols do not define physical mount footprints.
- Drag a component label independently. Reset label position restores automatic placement.
  Add an annotation arrow from the sidebar, then edit its length, rotation and label.
- In Export, enable Monochrome for patterned paths and Beam legend for the key.
  The first four channels have distinct patterns. Exactly coincident forward segments
  are slightly separated in the figure so both channels remain visible.

![Monochrome combiner](docs/dichroic.svg)

## Optical model

Set wavelength and display color independently on each laser. Dichroics use
an ideal cutoff, transmitting wavelengths at or above it in long-pass mode.
Filter transmission is independent of wavelength. Use Show polarization for
linear or elliptical indicators on longer segments. Polarizers and quarter-
or half-wave plates act on normalized Stokes vectors in a local transverse
frame. Set the axis separately from the component's table orientation.

Enable Gaussian envelope on a laser to see its 1/e² intensity radius.
The waist starts at the exit. Signed focal lengths control ideal thin lenses.
The envelope uses free-space propagation along the traced path between lenses.

![Gaussian telescope](docs/telescope.svg)

These are schematic approximations. The tracer omits interference, diffraction
at apertures, coating phase shifts, lens aberrations, material effects on the
Gaussian envelope and fiber coupling efficiency. The tracer drops relative powers below 1e-10
and limits each trace to 600 segments. Inspect crowded labels
and very wide envelopes in preview before publication.

## Reflection darkfield DHM

Open **Examples → Reflection DHM · SLM**. This figure uses the editable layout
from a [live GPT-6.2 Sol generation](docs/reflection-dhm/generated.json)
with [this prompt](docs/reflection-dhm/prompt.txt).

![Reflection darkfield DHM](docs/reflection-dhm/figure.svg)

**Suggested caption.** Reflection-mode darkfield digital holographic microscope.
BS1 splits illumination and reference light. A reflective spatial light
modulator (SLM) directs illumination through BS2 and the microscope objective
(MO) to the specimen. BS2 routes the collected return through relay lenses
L1 and L2 with a darkfield stop (DF) in their common focal plane. Mirrors M1
and M2 steer the reference to BS3, which combines both fields at the camera.
Arrows indicate propagation. Shared paths are offset for clarity. Colors
denote path roles and the drawing is schematic.

For a publication schematic, the generator can return explicit connections.
Drag components to reroute the drawing. Select any component to change its
**Outgoing beams** or connect it to another optic. The editor keeps these
links when labels change. Connections describe the intended path regardless
of angle or attenuation. Standard benches without links still trace rays.
The built-in **Darkfield DHM** example shows the transmission variant.

The [SVG](docs/reflection-dhm/figure.svg) uses 180 mm width with editable
labels. The [PNG](docs/reflection-dhm/figure.png) is sized for 300 ppi at
that width. Use **Export** for other sizes or monochrome output.
