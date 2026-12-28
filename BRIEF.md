# Happy Town Decorating: build brief

Handoff from the design chat, 28 December 2026. "Happy Town Decorating" is the Project's name and has not been confirmed as the game's title.

## The game

You are a party decorator. Clients call, you pick a job, you go there and decorate until the client is happy, and you get paid. Money buys things for your house, clothes, new decorations and business upgrades.

Core loop: get a call, decorate, client is happy, take the photo, get paid, spend it, get another call.

Runs in a desktop browser with keyboard and mouse.

## Decided by Antonella and Josh

- Full 3D models, seen in first person
- Point and click, with one rule: dragging looks around, clicking acts. Minecraft's controls (captured mouse, crosshair, always holding something) were tried and dropped
- Nothing is chosen until you choose it, and nothing stays chosen after you place it
- First level is the whole street, both sides: a Lunar New Year party with shops and food stands
- Clients have a few wishes on a list you can look at; everything else is free play and still counts
- The job ends with a scrapbook photo
- Characters are people, in a kodomo anime style
- Money can buy all four kinds of things listed above

## Proposed by Claude, still open to change

- Every client name, line of dialogue, price and job after the first (Theo's dog party, Ms. Okafor's library sleepover)
- The happiness formula: 17 points per wish, 8 per extra decoration up to 32, done at 100. "Lots of red lanterns" means 4.
- Showing the player's own character in the photo, since first person never shows her otherwise
- The camera feel and lighting values in `src/config.ts`

## Stack

- Vite, TypeScript (strict), Three.js with `WebGLRenderer`
- Vue 3 `<script setup>` for the HUD, phone and menus only
- Playwright for end-to-end tests: one plays a whole job, the others cover the controls

Plain Three.js, not TresJS: the scene changes every frame and is driven by game state, so a declarative layer adds indirection without removing work.

`WebGLRenderer`, not `WebGPURenderer`: the look comes from Three.js's built-in toon materials, lights and shadows, which work in both, and WebGL runs on more family computers.

Three.js is held at r187. r188 removed every ambient occlusion pass for `WebGLRenderer`, including the `GTAOPass` this game uses. Moving past r187 means finding another ambient occlusion, or moving to `WebGPURenderer`.

## What's in this folder

| Path | What it is | Keep? |
|---|---|---|
| `prototype/engine.js` | Hand-written WebGL2 renderer. Only exists because Three.js couldn't be installed in the design chat. | Replace. Don't port the shaders. |
| `prototype/models.js` | Every model, built from code | Keep the geometry, adapt the output |
| `prototype/game.js` | Movement, aiming, placing, scoring, sound, photo | Port and split up |
| `prototype/index.html` | HUD markup and styles | Rebuild as Vue components, same look |
| `art/gemini-sheets/` | Original art. The source for any 3D model. | Keep |
| `art/lighting-target.webp` | The lighting target, from Josh | Keep, for reference |
| `art/cutouts/` | The same art on transparent backgrounds | Keep, used for tray icons |

Run the game with `npm install` and `npm run dev`, and the tests with `npm test`.

Run the prototype with any static server, for example `npx serve prototype`. Opening the file directly won't load the textures.

## Porting notes

**Geometry.** `Mesh.data` in `engine.js` is one flat array, 15 floats per vertex: position 3, normal 3, outline normal 3, color 3, glow 1, uv 2. It maps straight onto a `THREE.InterleavedBuffer` with stride 15, so `models.js` can move over almost untouched. The outline normal is separate because hard-edged boxes need smoothed normals or their outlines split at the corners.

**The look.** Anime-film lighting with real shadows. `art/lighting-target.webp` is the target for light and color, not for the street's layout. This replaces the prototype's shader, so shading is allowed to look different from the prototype. Shapes, layout and gameplay are not.

- Materials are `MeshToonMaterial` with a wide, soft `gradientMap` ramp, so shadows, lights and GLB textures work without custom plumbing.
- One low, warm sun casts shadows (`PCFShadowMap`). A purple hemisphere light fills them.
- Outlines are still an inverted hull: a second mesh with `side: BackSide`, pushed out along the outline normal. They are thinner than the prototype's, and dark plum instead of black.
- Ambient occlusion and bloom are separate effects, each with its own on/off switch. Add `?look` to the game's address to get the switches and a frame counter, or `?ao=0` and `?bloom=0` to start with one off.
- While an effect is on, the picture is drawn at 1.5 times screen size at most, to keep a full window above 60 frames per second.
- Lanterns and signs need one small addition to the toon material, because the built-in one can only glow in a single flat color.

**Color.** Three.js's default color management. The numbers in `models.js` are sRGB, so vertex colors are converted to linear on load. Color textures are marked `SRGBColorSpace`. Tone mapping stays off.

**Lantern light.** A fixed pool of 10 point lights with no shadows, handed to the nearest lanterns. The pool never changes size, because adding or removing a light makes Three.js rebuild every material.

**Drawing order.** Fireworks are drawn last with depth writes off, so rooftops hide them. `alpha: false` is not enough to stop them fading in the photo: Three.js always asks for a canvas with alpha. Create the WebGL context with `alpha: false` and pass it to the renderer.

## Milestones

### 1. Same game, real engine
Port the prototype with the new lighting. No new gameplay. Finish the port first, then add ambient occlusion and bloom one at a time.

Done when:
- It plays the same as the prototype, apart from the fixes below. The start position and the photo show the same things in the same places; shading doesn't have to match
- Ambient occlusion and bloom each have a switch, with before and after screenshots and frame rates
- The Playwright test starts a job, places enough to reach 100, and takes the photo
- The street, the decorations and Auntie Mei's wishes and lines come from data files

Fixed on purpose, so the prototype is wrong here:
- Clicking something on the street selects it, with Move, Turn and Delete buttons beside it, instead of picking it up straight away
- Choosing a decoration, then Cancel, Esc, right-click or clicking it again, lets go of it. Something you were moving goes back where it was
- Moving something keeps the way it was turned
- Fireworks can be moved and deleted
- The tray is small and shows names when you point at it
- How to play, sound and clearing the street are in a menu
- The row of lanterns and the line under it are gone. Everything you have to do is on the list: the wishes, the extra decorations and the photo, with counts
- The list folds up to its title. Clicking the title or Auntie Mei opens and closes it, and it opens by itself when the photo is ready
- The fonts come with the game instead of from Google
- The paving is a warmer stone, to match the lighting target

### 2. One generated 3D model
Turn the dragon from `art/gemini-sheets/lunar-new-year-standing.png` into a GLB with an image-to-3D tool, and put it next to the code-built one.

Target: under 15,000 triangles, one 1024 px color texture, under 1 MB. 1 unit is 1 meter, feet at y = 0, front facing +Z. It must use the game's toon material and outline, not the material that comes with the file. Keep its color texture, marked sRGB.

Done when Antonella and Josh have picked, side by side, which one goes in the game. If the generated one doesn't clearly win, stay with code-built models and spend the time improving those.

### 3. A second party
Build Theo's dog party in a backyard.

Done when it exists as a level file, some new models and no changes to the engine. This is the test of whether the game can grow.

### 4. The loop
Phone, pick a job, get paid, spend it. Saves between visits.

Done when you can finish a party, buy something, and see it the next time you play.

## Not yet

The walkable town, a character creator with mix-and-match parts, more than two levels, mobile, accounts, sharing.

## Open questions

- Is walking too slow or too fast? Does dragging to look turn the way she expects?
- After finishing, does she want to play again? If not, what would change that?
- Is making Auntie Mei happy too easy?
- Can you go inside your house in first person, or is it a menu?
- What do clothes do in a first-person game, apart from the photo?
