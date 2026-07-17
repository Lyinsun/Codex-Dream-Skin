---
name: codex-dream-skin-starlight-sidecar
description: Install, configure, verify, stop, or uninstall the optional Starlight Sidecar component extension for Codex Dream Skin Studio on macOS.
compatibility: macOS, Codex Dream Skin Studio 1.2.0+, official Codex/ChatGPT Desktop Codex workspace
---

# Starlight Sidecar

Use this skill only for the optional component-layer extension in this directory. Core Dream Skin theme operations remain governed by `macos/SKILL.md`.

## Workflow

1. Confirm that Codex Dream Skin Studio 1.2.0 or newer is installed and its verified loopback CDP endpoint is active.
2. Run `scripts/status.sh` before changing an existing sidecar installation.
3. Install the bundled abstract demo with `scripts/install.sh`, or use `scripts/install.sh --image "/absolute/local/image"` for personal artwork.
4. Run `scripts/verify.sh` after installation or startup.
5. Use `scripts/stop.sh` for reversible deactivation and `scripts/uninstall.sh` for removal.

If the Dream Skin CDP endpoint is unavailable, do not restart Codex automatically. Follow the core Dream Skin workflow and request explicit restart permission when required.

## Commands

| Intent | Command |
| --- | --- |
| Install demo | `./scripts/install.sh` |
| Install personal art | `./scripts/install.sh --image "/absolute/image.png"` |
| Install without start | `./scripts/install.sh --no-start` |
| Inspect | `./scripts/status.sh` |
| Start | `./scripts/start.sh` |
| Verify | `./scripts/verify.sh` |
| Stop | `./scripts/stop.sh` |
| Uninstall | `./scripts/uninstall.sh` |
| Validate source package | `node tests/validate.mjs .` |

## Guardrails

- Never modify the official application, `app.asar`, code signature, preferences, credentials, provider settings, or the Dream Skin engine.
- Never connect outside `127.0.0.1` or inject a renderer other than the manifest's exact `app://-/index.html` target.
- Never infer permission to restart or force-stop Codex.
- Preserve native navigation, suggestion cards, project controls, task content, composer behavior, focus, and keyboard shortcuts.
- Keep user-supplied artwork local. Do not commit character, celebrity, customer, or unlicensed third-party images.
- Stop and uninstall only through the bundled lifecycle scripts so cleanup can revoke the Blob URL and remove the exact LaunchAgent.

## Customization

UI strings live in the manifest's `ui` object. Keep values short and free of markup. The renderer sanitizes control characters and writes text through `textContent`.
