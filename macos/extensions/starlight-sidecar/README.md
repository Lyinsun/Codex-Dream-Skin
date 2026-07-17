# Starlight Sidecar

Starlight Sidecar is an optional, removable component layer for Codex Dream Skin Studio on macOS. It keeps the native Codex sidebar, suggestion cards, project picker, task content, and composer interactive while adding a configurable brand layer, home hero, card treatment, and preloaded wallpaper.

The extension uses the verified Dream Skin loopback CDP endpoint. It does not modify the official application, `app.asar`, code signature, account, model, provider, API key, or the core Dream Skin engine.

## Requirements

- macOS
- Codex Dream Skin Studio 1.2.0 or newer, already installed and running
- The official Codex/ChatGPT Desktop Codex workspace

## Package structure

```text
extension.json                 Manifest, capabilities, UI copy, and asset paths
assets/starlight-wallpaper.jpg Original deterministic abstract demo artwork
src/                           Component CSS and idempotent renderer integration
runtime/loader.mjs             Event-driven loopback CDP sidecar
scripts/                       Install, start, verify, stop, and uninstall lifecycle
tests/validate.mjs             Offline protocol and safety validation
SKILL.md                       Agent workflow for this extension
```

## Install

Use the bundled abstract wallpaper:

```bash
./scripts/install.sh
```

Use a personal local image without adding it to Git:

```bash
./scripts/install.sh --image "/absolute/path/to/your-image.png"
```

The custom image is converted locally to a 1440 px JPEG and copied only into:

```text
~/Library/Application Support/CodexDreamSkinExtensions/starlight-sidecar/
```

The source image is never uploaded. Keep third-party or character artwork local unless you have explicit redistribution rights.

To install files without starting the sidecar:

```bash
./scripts/install.sh --no-start
```

## Configure UI copy

Edit the `ui` object in `extension.json` before installation. Renderer text is length-limited, control characters are removed, and values are assigned with `textContent` rather than interpreted as HTML.

## Lifecycle

```bash
# Inspect installation and live verification
./scripts/status.sh

# Start an installed extension
./scripts/start.sh

# Verify the current Codex renderer
./scripts/verify.sh

# Stop and remove renderer state without uninstalling files
./scripts/stop.sh

# Remove the LaunchAgent and installed extension state
./scripts/uninstall.sh
```

Stopping or uninstalling removes the extension style, DOM nodes, root classes, observers, timers, preloaded Blob URL, runtime state, and its own user LaunchAgent. The active base Dream Skin theme is left unchanged.

## Performance model

- A compact runtime image is decoded once and kept behind a stable Blob URL.
- `Target.setDiscoverTargets` wakes the loader for new renderers; low-frequency polling is only a fallback.
- SPA route updates are coalesced into an animation frame.
- DOM writes are idempotent, and known Dream Skin color-probe mutations are ignored.

## Develop and package

```bash
node tests/validate.mjs .
./package.sh
```

The package script excludes screenshots and development artifacts from the ZIP.
It writes `release/starlight-sidecar-v<version>.zip`; the release directory is
ignored by Git.

## Security boundary

- Exact renderer target: `app://-/index.html`
- CDP transport: `127.0.0.1` only
- No remote requests or telemetry
- No official app, signature, preference, credential, or core-engine mutation
- No implicit Codex restart

Version: 0.1.0
