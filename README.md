# AFTER CLOSING | 闭店之后

> **Preserved as a textbook example of AI Slop (AI 垃圾堆反面教材 / 耻辱柱归档).**
>
> Built hastily in a single pass on `web-fps-engine@0.3.0` (WebGPU + TSL) from a multi-chapter shopping mall horror prompt.
> Kept verbatim as a reminder of classic AI game-dev failure modes:
> - Chasing checklist breadth ("all 8 chapters!") with bare-minimum box/cone placeholder geometry instead of crafting genuine spatial quality, art direction, and level design;
> - Verifying only "0 console errors + FPS" while initially shipping broken `WASD` movement (`Input.move(out)` `{x, y}` vs `{forward, right}` mismatch) without real gameplay assertions.

## Technical Notes
- Engine: `web-fps-engine@0.3.0` (WebGPU-first + TSL, automatic WebGL2 fallback)
- Output: single-file offline HTML (`dist/After Closing.html`)
- Build: `npm ci && npx wfe build`
