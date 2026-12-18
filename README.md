# OptiSketch

Draw optical setups in your browser, trace idealized beam paths, and export diagrams as SVG or PNG. Start from an example or a blank bench, then save editable setups as JSON.

**[Try the live demo](https://berdinal.github.io/OptiSketch/)**

![Mach–Zehnder interferometer exported from OptiSketch](docs/mach-zehnder.svg)

The ray tracer uses schematic approximations. Check beam paths before using a figure.

## AI tools

Open **AI settings** and enter your OpenAI API key to use **Generate** or **Edit with AI**. Requests go directly to OpenAI and use your project’s quota. Your key stays in memory until you remove it, reload, or close the tab. Manual editing and export work without a key.

## Run locally

Requires Node.js 22 or newer.

```sh
npm ci
npm run dev
```

Open the URL Vite prints. For server-side AI on localhost, copy `.env.example` to `.env.local` and set `OPENAI_API_KEY`. Run `npm test` to check the editor, ray tracing, export, and AI request handling.
