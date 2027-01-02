# Happy Town Decorating (working title)

First-person 3D party decorating game for ages 8-12. Read `BRIEF.md` before planning anything.

- Antonella is the creative director. Design changes are hers and Josh's to make. When a design choice is open, ask; don't fill it in.
- `prototype/` is the reference for look and feel. Don't edit it. When the port and the prototype disagree, the prototype is right unless `BRIEF.md` says otherwise.
- Work on one milestone at a time, in the order in `BRIEF.md`. Stop at the end of each so it can be played.
- Game code never imports Vue. Vue draws the HUD and menus and talks to the game through a small typed interface.
- Never put a Three.js object in `ref()` or `reactive()`. Use `shallowRef` or a plain variable.
- Levels, decorations and clients are data. If a new level needs an engine change, say so before making it.
- Every number that affects feel lives in one config file.
- Don't run the Playwright tests (`npm test`) unless Josh asks, not even one file and not before a commit. They are slow, and he is iterating quickly. Check changes with `npm run typecheck` instead. If a change probably breaks a test or needs a new one, say so in one line and leave running it to him.
