# F1 Temporary Feasibility Spike

Status: isolated prototype, not production, and not a formal F1 implementation.

## Purpose
Test whether the first usable vertical slice of the proposed editor can be built before authorizing formal F1 implementation.

Two examples use the same system:
- A: editable UI rune / talisman strokes.
- B: editable hand-drawn sword-energy ribbon and highlight.

Both use the same project schema, Bézier path data, stable IDs, renderer, command dispatcher, revision handling, undo/redo and save/export path.

## Run
Requires Node.js 18 or newer.

Windows: double-click START_SPIKE.cmd.  
Other platforms: run node server.mjs.  
Open: http://127.0.0.1:4173

Core tests:
node --test tests/core.test.mjs

Optional browser interaction smoke:
- Requires Node.js 22+ (built-in WebSocket) and Chrome/Chromium.
- Start Chrome/Chromium with remote debugging enabled on port 9222 and open http://127.0.0.1:4173.
- Run node tests/browser-smoke.mjs.

## Implemented in this spike
- Bézier path source data with stable point IDs and editable anchors / handles.
- Shape, Stroke and Ribbon draw objects.
- Arc-length sampling and width-profile interpolation.
- Tapered ribbon geometry and fixed-time Reveal sampling.
- Layer order, opacity, color, glow and visibility.
- Atomic changesets, expected revision, dry-run and idempotency key.
- Undo/redo, local draft save/load, transparent PNG and 24-frame sprite-sheet PNG.
- Structured command panel demonstrating the same core used by manual UI edits.

## Explicit limitations
- Canvas2D is a temporary geometry preview harness, not the production WebGL2 renderer.
- No general Mask graph, complete UV/material stack, particle system, Spine/Cocos exporter, MCP/HTTP adapter or mobile performance claim.
- The AI panel is a structured command caller, not a connected LLM. It verifies the API boundary and handoff behavior only.
- No seamless-loop claim; the sprite sheet is a test output, not a production atlas.

## Acceptance intent
A reviewer should be able to edit a point, change an appearance property, issue a structured command against the same document, see stable IDs and revisions preserved, undo/redo, save/reload and export transparent pixels from both cases.

See VALIDATION.md for the exact tested scope and evidence boundary.
