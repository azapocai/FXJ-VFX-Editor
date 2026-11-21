# FXJ-VFX F1 Temporary Spike｜Validation Report

**Experiment:** FXJ-VFX-F1-SPIKE-01  
**Status:** SPIKE_RUNNABLE / LIMITED_FEASIBILITY_CONFIRMED / NOT_PRODUCTION  
**Date:** 2026-11-21  
**Base:** develop@7174c4bbc20f871de554b640796a73babe6a63fa

## 1. Purpose and isolation

This is a disposable feasibility spike requested before formal F1 authorization. It is stored under prototype/f1-spike/ and does not modify the production editor, frozen Ribbon renderer, FXJ v3 configuration, AGENTS.md, or the active architecture contract.

It tests one narrow vertical slice across two materially different examples:
- A: UI rune / talisman strokes.
- B: hand-drawn sword-energy Ribbon and highlight.

Both examples use the same path data, object model, renderer, command dispatcher, revision store and save/export flow.

## 2. Implemented and exercised

- Editable cubic Bézier source paths with stable point IDs, anchors and in/out handles.
- Shape, Stroke and Ribbon drawing objects.
- Arc-length sampling, interpolated width profiles and tapered ribbon geometry.
- Layer ordering, visibility, opacity, color, glow and blend selection.
- Fixed-time Reveal sampling.
- Shared structured command entry for manual edits and AI-style property changes.
- Atomic changesets, expected revision, dry-run, idempotency replay/conflict checks.
- Undo/redo, browser-local draft save/load.
- Transparent single-frame PNG and 24-frame 4×6 sprite-sheet PNG.

The command panel is a structured API caller. It does not connect to an LLM and must not be represented as an implemented AI integration.

## 3. Execution environment

- InstaBox: Linux Debian 13, 4 vCPU / 8 GiB.
- Node.js 22.23.3.
- Chromium 154.0.8037.57, headless.
- Canvas2D software rendering; GPU acceleration was disabled for deterministic browser smoke execution.

This environment does not establish Windows hardware WebGL2, Cocos Creator 2.4.11, Spine 3.8 or WeChat/Douyin device compatibility.

## 4. Results

### Node contract tests

Command: node --test tests/core.test.mjs

**10 PASS / 0 FAIL**

Covered:
1. Both sample projects satisfy schema validation.
2. Bézier sampling determinism, monotonic arc-length parameter and endpoint.
3. Width-profile interpolation and tapered Ribbon geometry.
4. Dry-run performs no write and does not advance revision.
5. A multi-command transaction with a later invalid command commits nothing.
6. Stale revision rejection.
7. Undo/redo content restoration with monotonic revision.
8. Exact idempotent replay and conflicting key reuse rejection.
9. Manual point edit followed by AI-style appearance patch preserves stable ID and manual geometry.
10. JSON save/load roundtrip.

### Browser interaction smoke

Command: node tests/browser-smoke.mjs

**PASS**

Observed:
- Application booted with valid rune project and a 512×512 canvas.
- Switched to sword-slash case; three drawable objects loaded.
- Actual Chromium pointer drag moved Bézier anchor path_slash_p2 from (210,182) to (230,167).
- The subsequent structured command changed Ribbon color/glow while preserving the manually edited point and stable ID.
- Local draft save/load restored the saved appearance and revisioned project.
- Undo restored the prior property state.
- No JavaScript exceptions were observed.

### Export sample

- Transparent PNG preview produced successfully.
- 24-frame sprite sheet: 512×768, 24 frames.
- Decoded sprite-sheet pixels: 51,671 nontransparent and 341,545 transparent pixels.
- Output remains a preview sprite sheet, not a production Atlas, not a Cocos .plist, and not a seamless-loop approval.

## 5. Findings

**Feasibility confirmed for the narrow base slice.** A browser editor can represent editable paths separately from rendered objects, build a tapered Ribbon from a centerline and width profile, allow direct point manipulation, and route manual and structured commands through one revisioned document core. The two example cases share that core without case-specific renderer branches.

The prototype is sufficient to justify a focused F1-0 implementation review. It is not evidence that the full F0 capability matrix is already feasible or complete.

## 6. Not implemented / not validated

- Production WebGL2 renderer, hardware GPU identity and performance.
- General Sprite Alpha Mask / group mask semantics.
- Complete UV/material stack and distortion.
- Full animation tracks/keyframe editor; only fixed-time Reveal sampling is present.
- Particle system, physics/force fields and complex compositing.
- Real LLM, MCP, HTTP and standalone persistent CLI workspace adapters.
- Cocos Creator 2.4.11 Atlas/.plist/AnimationClip integration.
- Spine 3.8 S-A / S-B.
- Windows Edge/Chrome hardware rendering, mobile runtime and device performance.
- Formal seamless-loop evaluation.

Canvas2D is deliberately only a temporary geometry preview harness. Its output must not be used as a production renderer or performance baseline.

## 7. Decision boundary

This experiment does not modify the F1 plan, grant formal F1 implementation authorization, or approve any production asset. The next useful technical spike should isolate the highest-risk rendering contracts: Sprite Alpha Mask, group compositing order, UV sampling and output-pixel-to-stage mapping. Only after those tests should the Owner decide whether to authorize the formal F1-0 implementation.
