# Optional macOS extensions

Extensions in this directory are removable sidecars layered on top of Codex Dream Skin Studio. They are not loaded by the core engine automatically.

Each extension must provide:

- a manifest with an exact loopback CDP protocol boundary;
- independent install, start, verify, stop, and uninstall scripts;
- idempotent renderer integration and complete cleanup;
- offline validation and an extension-specific `SKILL.md`;
- only original, licensed, public-domain, or locally supplied artwork.

Available extensions:

- [`starlight-sidecar/`](./starlight-sidecar/) — configurable component layer with event-driven renderer discovery and a deterministic abstract demo background.
