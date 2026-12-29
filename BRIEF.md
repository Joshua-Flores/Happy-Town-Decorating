# Happy Town Decorating: build brief

Handoff from the design chat, 28 December 2026. "Happy Town Decorating" is the Project's name and has not been confirmed as the game's title.

## The game

You are a party decorator. Clients call, you pick a job, you go there and decorate until the client is happy, and you get paid. Money buys things for your house, clothes, new decorations and business upgrades.

Core loop: get a call, decorate, client is happy, take the photo, get paid, spend it, get another call.

Runs in a desktop browser with keyboard and mouse.

## Decided by Antonella and Josh

- Full 3D models. Decorating is in first person; in town the camera follows behind your character, so you can see her
- You make your own character, in the same art style as everyone else: skin, hair, eyes, clothes, glasses, earrings and face paint. Lots is free, and special things are bought later in the shop
- You walk between places: your house, the parties, the shop. The town is a medium neighborhood, up to a minute between places, with a park and other houses on the way
- Your house has every room open from the start: living room, bedroom, kitchen and bathroom. You can put a lot in it (cute and cozy things, fun and games, pet and kitchen things) and change the walls and floors
- Your house is a nice modern house from the outside
- Inside it has two floors with real stairs: living room and kitchen downstairs, bedroom and bathroom upstairs. On the first visit each room has two basic things in it, and she can move or delete them
- Decorating your house works exactly like decorating a party: through her eyes, with the same choosing, placing, moving, turning and deleting
- Wallpaper and floors are chosen from the tray like decorations. A click changes that whole room
- Stuffed animals matter most, so they have their own tab
- The park has a pond with a bridge, and a fountain with flowers
- To start a job, you walk up to the person there and ask if they want help decorating. If they say yes, you walk in and start
- Wooden signposts show the way. There is no map on the screen
- A pet follows you around town
- Later, you can walk inside all the shops, not only the one that sells things. So every shop door in the town should be able to lead somewhere
- Later, a zoo with animals, and people who visit it
- Point and click, with one rule: dragging looks around, clicking acts. Minecraft's controls (captured mouse, crosshair, always holding something) were tried and dropped
- Nothing is chosen until you choose it, and nothing stays chosen after you place it
- First level is the whole street, both sides: a Lunar New Year party with shops and food stands
- The first client is called Aunt Mei. The prototype says "Auntie Mei", which is the old name
- Clients have a few wishes on a list you can look at; everything else is free play and still counts
- The job ends with a scrapbook photo
- Characters are people, in a kodomo anime style
- Money can buy all four kinds of things listed above
- Sounds are recordings of real things, a little softer than life. Not beeps, and not babyish: she is growing up
- What you put down sounds like what it is made of: soft, wood, paper, metal or glass. Picking up, turning and deleting each have their own sound, and every button makes a soft tap
- A wish plays two notes on a marimba. When the client is fully happy, it is a tune on a kalimba
- Fireworks boom and crackle, without a whistle. You hear every burst, and the ones after the first are quieter
- Her footsteps are soft shoes, very quiet, and sound like what she walks on: stone, grass, the bridge, wood, tiles or carpet. In the house that is whichever floor you chose. The panda's steps make no sound
- Outdoors you hear birds, very quietly, and the most of them in the park. Ducks quack now and then near the pond. The fountain makes no sound
- Lantern Street starts silent. Guests arrive as you decorate, so you hear a murmur that grows, without any words
- The panda has no voice for now, only its little marimba tunes
- Later: music

## Proposed by Claude, still open to change

- Every client name, line of dialogue, price and job after the first (Theo's dog party, Ms. Okafor's library sleepover)
- What Aunt Mei says in town, the neighbors' houses, and the colors of your house and the shop
- Which furniture, wallpapers and floors there are, and how they look
- The happiness formula: 17 points per wish, 8 per extra decoration up to 32, done at 100. "Lots of red lanterns" means 4.
- The camera feel and lighting values in `src/config.ts`
- What each thing is made of (`material` in `src/data/decorations.ts` and `src/data/furniture.ts`), and that small things sound higher and quieter
- The marimba tunes for the panda, doors and talking, and the camera click for the photo
- Fireworks sound quieter the further you walk into town, and with reduced motion you only hear the first burst
- It is quiet inside your house, and all sound stops while you look at another tab

## Stack

- Vite, TypeScript (strict), Three.js with `WebGLRenderer`
- Vue 3 `<script setup>` for the HUD, phone and menus only
- Playwright for end-to-end tests: one plays a whole job, the others cover the controls, the sounds, the character maker, the town and the house

Plain Three.js, not TresJS: the scene changes every frame and is driven by game state, so a declarative layer adds indirection without removing work.

`WebGLRenderer`, not `WebGPURenderer`: the look comes from Three.js's built-in toon materials, lights and shadows, which work in both, and WebGL runs on more family computers.

Three.js is held at r187. r188 removed every ambient occlusion pass for `WebGLRenderer`, including the `GTAOPass` this game uses. Moving past r187 means finding another ambient occlusion, or moving to `WebGPURenderer`.

## What's in this folder

| Path                       | What it is                                                                                           | Keep?                                |
| -------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------ |
| `prototype/engine.js`      | Hand-written WebGL2 renderer. Only exists because Three.js couldn't be installed in the design chat. | Replace. Don't port the shaders.     |
| `prototype/models.js`      | Every model, built from code                                                                         | Keep the geometry, adapt the output  |
| `prototype/game.js`        | Movement, aiming, placing, scoring, sound, photo                                                     | Port and split up                    |
| `prototype/index.html`     | HUD markup and styles                                                                                | Rebuild as Vue components, same look |
| `art/gemini-sheets/`       | Original art. The source for any 3D model.                                                           | Keep                                 |
| `art/lighting-target.webp` | The lighting target, from Josh                                                                       | Keep, for reference                  |
| `art/cutouts/`             | The same art on transparent backgrounds                                                              | Keep, used for tray icons            |
| `public/sounds/`           | The recordings. `src/data/sounds.ts` says which is which, `public/licenses/sounds.txt` where they are from | Keep                           |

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
- The street, the decorations and Aunt Mei's wishes and lines come from data files

Fixed on purpose, so the prototype is wrong here:

- Clicking something on the street selects it, with Move, Turn and Delete buttons beside it, instead of picking it up straight away
- Choosing a decoration, then Cancel, Esc, right-click or clicking it again, lets go of it. Something you were moving goes back where it was
- Moving something keeps the way it was turned
- Fireworks can be moved and deleted
- The tray is small and shows names when you point at it
- How to play, sound and clearing the street are in a menu
- The row of lanterns and the line under it are gone. Everything you have to do is on the list: the wishes, the extra decorations and the photo, with counts
- The list folds up to its title. Clicking the title or Aunt Mei opens and closes it, and it opens by itself when the photo is ready
- Nobody has pink dots on their cheeks
- The fonts come with the game instead of from Google
- The paving is a warmer stone, to match the lighting target

Passed: Antonella played it and liked it.

Stop after each of these so Antonella can play it. What she says changes the next one.

### 2. Make your character

Pick skin, hair, eyes, clothes, shoes, glasses, earrings and face paint. She is in the party photo, and the game remembers her between visits.

Done when:

- The first visit starts with making your character, and the menu can change her later
- The starting choices are the girl from the prototype, with smoother arms and straps because you now see her up close
- Every choice shows a picture of her wearing it
- Every choice is data plus one drawing function, so adding one doesn't touch anything else

### 3. The town

Walk from your house to Lantern Street on one connected map, with the camera behind you. The shop is an outside only for now.

Done when:

- You start outside your house, and can walk to Lantern Street, the park and the shop without getting stuck. House to street is 23 seconds walking
- Talking to Aunt Mei takes you in to decorate, and "Back to town" takes you out again with everything you made still there
- The shop door says it isn't ready yet
- The town is data in `src/data/town.ts`. Every door is a `place` there, so any of them can lead inside later

Add `?start=lantern-street` to the game's address to skip the walk. A second party street needs an engine change: only one level can be on the map for now.

### 4. Your house

Walk in and decorate it. All rooms are open from the start.

Done when:

- Walking up to your front door and going in takes you inside, and the door or "Back to town" takes you out
- You can walk and click your way to every room and up and down the stairs, and never get stuck, however full it is
- Everything in the tray can be placed. Furniture turns its back to a wall when it is close to one, small things stand on furniture, and nothing hangs over a door or window
- The house is remembered in the browser. The rest of the saving comes with milestone 6

The rooms are data in `src/data/house.ts` and the things in `src/data/furniture.ts`. Add `?start=home` to the game's address to start inside.

### 5. A pet

A panda, about two thirds her size. It waits for her in her house, follows her around town and comes along to parties. Antonella's choices: it has its own garden room, it never asks for anything (she takes care of it only when she wants to), and she can change its name, fur and face.

Done when:

- The panda is in sight when she first comes home. The first click says hi, and she names it and chooses its looks
- Clicking it shows its buttons. At home: Cuddle, Bamboo, Bedtime, Come with me or Stay home, and Change. In town: Cuddle, Go home and Change
- It keeps up with her in town, in the house and on the stairs, never walks through anything, and is in the photo when it came along
- Left at home, it goes to the things she put out for it: it eats at the bamboo, sits in the pool, rolls in the snow and climbs its tree. At bedtime it walks to its own bed, which has its name on it
- A house decorated before the panda arrived keeps everything, and gets the new room
- The panda is remembered in the browser

Its looks, and what it does with each thing, are data in `src/data/panda.ts`.

### 6. The shop and money

Get paid, spend it on special clothes, decorations and things for the house. Saves between visits.

## Not yet

Theo's dog party and the phone (dropped for now), mobile, accounts, sharing. The generated 3D dragon is dropped: everyone likes the art style as it is.

## Open questions

- Is walking too slow or too fast? Does dragging to look turn the way she expects?
- After finishing, does she want to play again? If not, what would change that?
- Is making Aunt Mei happy too easy?
- What are the special clothes in the shop?
