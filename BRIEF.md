# Happy Town Decorating: build brief

Handoff from the design chat, 28 December 2026. "Happy Town Decorating" is the Project's name and has not been confirmed as the game's title.

## The game

You are a party decorator. Clients call, you pick a job, you go there and decorate until the client is happy, and you get paid. Money buys things for your house, clothes, new decorations and business upgrades.

Core loop: get a call, decorate, client is happy, take the photo, get paid, spend it, get another call.

Runs in a browser: on a computer with keyboard and mouse, and on a phone or tablet with fingers. It is made for a wide screen, so an upright phone or tablet asks to be turned sideways.

## Decided by Antonella and Josh

- Full 3D models. Decorating is in first person; in town the camera follows behind your character, so you can see her
- You make your own character, in the same art style as everyone else: skin, hair, eyes, clothes, glasses, earrings and face paint. Lots is free, and special things are bought later in the shop
- You walk between places: your house, the parties, the shop. The town is a medium neighborhood, up to a minute between places, with a park and other houses on the way
- Your house has every room open from the start: living room, bedroom, kitchen and bathroom. You can put a lot in it (cute and cozy things, fun and games, pet and kitchen things) and change the walls and floors
- Your house is a nice modern house from the outside
- Inside it has two floors with real stairs: living room and kitchen downstairs, bedroom and bathroom upstairs. On the first visit each room has two basic things in it, and she can move or delete them
- Decorating your house works exactly like decorating a party: through her eyes, with the same choosing, placing, moving, turning and deleting
- Wallpaper and floors are chosen like decorations. A click changes that whole room
- In your house there is a lot to choose from: a few different shapes of everything (five fridges, not one), and a color for most of them, so she can match a whole room. Walls and floors come in colors too
- The bar at the bottom of the house shows the last nine things she used. "All things" or the E key opens a big picker with tabs, rows and search. Picking something closes it, and she places it like anything else
- Things for the house also include food and baking, art, music and science, holidays and parties, and garden and nature
- Stuffed animals matter most, so they have their own tab
- The park has a pond with a bridge, and a fountain with flowers
- To start a job, you walk up to the person there and ask if they want help decorating. If they say yes, you walk in and start
- Wooden signposts show the way. There is no map on the screen
- A pet follows you around town
- The town is busy: about 20 kids and grown-ups walk around it. She can click anyone, and they stop and chat. Each has a name and a few things to say
- The pink shop in town is open. It sells special clothes: cool everyday things like jackets, high-tops, a beanie, headphones and a backpack. The house things and the clothes that were already there stay free
- She pays with money she earns at parties. It is never real money. Each party pays once, and she can ask Aunt Mei for a new party to earn more
- Prices are a mix: small things from $15, and a few big ones up to $200 to save up for. One party buys two or three small things
- In the shop she walks around and sees through her own eyes, like in her house. Things stand there with price tags, and clicking one shows it up close. Or she asks the shopkeeper to see everything at once
- The shopkeeper is someone new, with a tape measure and a stylish outfit
- The furniture store is open, next to the pink shop. It sells brand-new special furniture only. Everything that was free stays free
- It sells matching sets (the first one is the forest: a leafy bed, a tree-branch desk, a firefly lamp and a mossy rug), big wow things (a treehouse bed and an aquarium as big as a wall), and cool, grown-up things
- She buys something once. After that she can put as many as she wants in her house, in every color
- The store is tall, with two floors and big windows, so you can see furniture inside from the street. Stairs go up inside, and each floor has different furniture
- The shopkeeper there is a teenage boy, new and cool, with paint on his overalls, who designs everything. He isn't British
- Later, you can walk inside all the shops, not only the one that sells things. So every shop door in the town should be able to lead somewhere
- The zoo is open. It has twelve kinds of animals. Water: penguins, sea otters, seals and flamingos. Forest: red pandas, foxes, deer and owls. Jungle: monkeys, sloths, tigers and parrots
- In the zoo you look and learn: walk around, watch what the animals do, and read fun facts about each kind. There is no feeding, petting or decorating
- Each kind of animal has its own big open place with grass, rocks or water, and you look over a low fence
- A ticket is $10, each time she goes in
- She sees the zoo through her own eyes, like in her house and in the shop
- The zookeeper is a grown-up and someone new, with a big hat and boots, who knows everything about animals
- There is an office building where someone who is super good at decorating gives her an office of her own. He gives her a theme, and she decorates with what belongs to that theme
- The boss is a man, fancy and famous: big sunglasses, a scarf, very stylish, and he says things are "fabulous"
- The first themes are Under the sea and Art studio
- In the office she only has the theme's things. They are all new, they are all free, and none of them are for her house
- The boss has a few wishes, like Aunt Mei. When he is happy she takes a photo and gets paid, and then she can ask for a new theme
- A new theme starts with an empty room. Photos of the old offices hang in the hallway
- From outside it is a tall, shiny glass building with lots of windows and a big sign. Inside there is a lobby, the boss's fabulous office, and hers next door with her name on it
- Point and click, with one rule: dragging looks around, clicking acts. Minecraft's controls (captured mouse, crosshair, always holding something) were tried and dropped
- Nothing is chosen until you choose it, and nothing stays chosen after you place it
- First level is the whole street, both sides: a Lunar New Year party with shops and food stands
- The first client is called Aunt Mei. The prototype says "Auntie Mei", which is the old name
- Clients have a few wishes on a list you can look at; everything else is free play and still counts
- The job ends with a scrapbook photo
- Characters are people, in a kodomo anime style
- Money can buy all four kinds of things listed above
- Sounds are recordings of real things, a little softer than life. Not beeps, and not babyish: she is growing up. The one exception is the Zamboni's soft electric motor, which is made by a computer: Josh picked it by listening, over two real recordings
- What you put down sounds like what it is made of: soft, wood, paper, metal or glass. Picking up, turning and deleting each have their own sound, and every button makes a soft tap
- A wish plays two notes on a marimba. When the client is fully happy, it is a tune on a kalimba
- Fireworks boom and crackle, without a whistle. You hear every burst, and the ones after the first are quieter
- Her footsteps are soft shoes, very quiet, and sound like what she walks on: stone, grass, the bridge, wood, tiles or carpet. In the house that is whichever floor you chose. The panda's steps make no sound
- Every sound outdoors comes from a place, from its own side, and fades as you walk away. Nothing plays everywhere. Birds sing, very quietly, in a few trees around the park (`birds` in `src/data/town.ts`) and at the parrots in the zoo. Ducks quack now and then at the pond. The fountain makes no sound
- Lantern Street starts silent. Guests arrive as you decorate, so you hear a murmur that grows, without any words
- The panda has no voice for now, only its little marimba tunes
- Later: music
- There is a second world: New York City. She takes an open-top double-decker bus from Happy Town, sits on the upper deck, and sees the skyscrapers rise up all around her
- In New York it is a bright day, unlike Happy Town's golden evening. Lighting up the skyscraper turns it to night, and after that she can switch between day and night whenever she wants
- She can buy a penthouse there for $500 and decorate it like her house. It is glass and marble: white walls, a marble floor and glass from floor to ceiling. It has a roof terrace, high above the city, that she decorates like a room
- A second thing to do at the ice rink: "Drive the Zamboni". It is parked next to the ice. She drives it through its gate onto the rink, in any direction she wants, until all of the ice is clean. Then she is told to park it back where it was, and only after that she earns $25
- A map of both worlds. When she gets off the bus in New York she can buy it for $10. It shows where she is, and clicking a place on it takes her straight there, so she doesn't have to walk everywhere
- The big library with the stone lions in New York is open. She walks in, reads the books there, takes them home and brings them back
  - The books are new short stories, written for this game: a minute or two each, with a picture on every page. Some star people and animals she knows from the two towns
  - A book opens large on the screen, with the picture on the left and big, easy words on the right. She clicks to turn the page, and it really turns
  - Borrowing is free. She can have three books at home for as long as she likes, and brings one back to get another
- Three things to do in New York that Happy Town doesn't have:
  - Light up the skyscraper: at the top of the tallest tower she picks colors and moving patterns for its lights, any way she likes. No wishes and no pay
  - A fashion show: a designer gives her a theme with a few wishes, she dresses three models, they walk the runway, and she gets paid
  - Ice skating: she skates wherever she wants on an oval rink in the park, as big as a real ice hockey rink next to her (61 by 26 meters), with hockey lines in the ice and the skyscrapers all around. Her skates leave lines in the ice. People watch from the stands, and three others skate too. When she bumps into one of them, both fall down in a funny way and get up again. She moves like a real figure skater, not like somebody walking: long glides on one foot, pushes to the side and back, and leaning into curves. There are eight tricks from real figure skating. Nothing makes a sound when you click it on the ice

## Proposed by Claude, still open to change

- Every client name, line of dialogue, price and job after the first (Theo's dog party, Ms. Okafor's library sleepover)
- What Aunt Mei says in town, the neighbors' houses, and the colors of your house and the shop
- Who the people walking around are: their names, looks and everything they say (`src/data/townsfolk.ts`). They find their own way along the roads, step aside for her so nobody can block her, and keep away from doors and Aunt Mei
- The shop: the shopkeeper's name (Juno), looks and lines, and how the room looks (`src/data/shops.ts`)
- The nine things for sale, their prices, and what Juno says about each (`src/data/clothes.ts`). Once something is hers, she can wear it in every color
- The furniture store: the shopkeeper's name (Leo), looks and lines, how the store looks and where everything stands (`src/data/stores.ts`). The forest is upstairs, and the aquarium and the stylish things are downstairs
- The fourteen things for sale there, their prices ($15 to $200), and what Leo says about each (`src/data/specials.ts`). Claude added an acorn chair to the forest set, and picked the cool things: a curvy sofa, a swivel chair, a glass table, a lamp with three moons, a movie star mirror, an arch shelf and twisty candles
- What she bought is in All things, under "From the store". What she hasn't bought doesn't show there, or when she searches
- The pink shop's sign now says "Clothes", and the signposts say "Shops"
- Clothes she hasn't bought don't show in the character maker, and "Surprise me" never picks them
- A new party with Aunt Mei puts everything on the street away first. Clearing the street also counts as a new party
- The zoo: the zookeeper's name (Fern), looks and lines, where everything is, what the animals do all day, and the three facts about each kind (`src/data/zoo.ts`)
- How the zoo is laid out: eight homes around a big path, and four inside it around a tree
- The twelve people who visit the zoo, and what they say (`src/data/zooVisitors.ts`)
- The panda comes along to the zoo. The animals look at her when she is close, and make no sound yet
- The office: the boss's name (Mr. Glitz), looks and lines, the name of the building (Glitz Design), and how the rooms look and where everything stands (`src/data/office.ts`)
- The 39 things, wallpapers and floors for the two themes, what Mr. Glitz says about each, his wishes, and the $150 he pays (`src/data/themes.ts`). After the last theme he starts again with the first
- She types the name for her door herself, and can change it by talking to him. It is only saved on this computer
- In the Art studio, "My art" and the easel have paper she can really draw on
- Mr. Glitz walks along to her office while she decorates, and goes back to his own when she leaves
- The hallway has room for six photos. A seventh takes the place of the oldest
- The office building stands where one of the neighbors' houses was, on the main road, and the signposts point to it
- The people are only in town. She doesn't see them while she makes her character or decorates a party
- Which furniture, wallpapers and floors there are, how they look, the 18 colors, and how the picker's tabs and rows are named and sorted
- Things already in the bar keep their place, and the one she hasn't used for longest makes room for something new
- Something she placed has a Color button next to Move, Turn and Delete
- The happiness formula: 17 points per wish, 8 per extra decoration up to 32, done at 100. "Lots of red lanterns" means 4.
- The camera feel and lighting values in `src/config.ts`
- What each thing is made of (`material` in `src/data/decorations.ts` and `src/data/furniture.ts`), and that small things sound higher and quieter
- The birds in the singing trees: four in each, blue, yellow or robin red, sitting on twigs. They hop, look around and puff up a little (`town.birds` in `src/config.ts`). With reduced motion they sit still
- The marimba tunes for the panda, doors and talking, and the camera click for the photo
- Fireworks are loudest right under them, get quieter the further you walk into town, and can't be heard at your house. With reduced motion you only hear the first burst
- It is quiet inside your house, and all sound stops while you look at another tab
- The round button in the top left corner fills the whole screen with the game, and Esc or the same button goes back. It only shows where the browser allows it, so not in Safari on an iPhone
- On a phone or tablet: what the "Turn it sideways!" screen says, and that she can choose to play upright anyway. Everything that says "click" says "tap" there. The bar is one row that slides sideways, and pulling something up out of it places it. There is no running yet, because that is the Shift key
- A phone or tablet that is too slow for all the effects switches them off one by one: first the blades of grass and the bumps in surfaces, then ambient occlusion, then the extra sharpness, then bloom (`touch.pace` in `src/config.ts`)
- The game draws 30 frames a second at most, everywhere: while you play and in menus. Josh asked for this, as 60 was too much (`frames` in `src/config.ts`)
- New York: the names of the streets and shops, where everything stands, and the colors (`src/data/city.ts`). The bus is free, both ways, and the ride can be skipped
- Who walks around New York, and what they say (`src/data/cityfolk.ts`)
- The doorman who sells her the penthouse: his name (Otis), looks and lines (`src/data/city.ts`)
- The rooms of the penthouse, and the two basic things in each on the first visit (`src/data/penthouse.ts`). It is all on one floor, with an elevator for a front door, and lamps for the ceiling hang from beams over the terrace. Around it the roof is planted with low bushes, so there is something green right outside the glass
- The panda's garden room stays in Happy Town. When the panda is with her, it comes along on the bus and into the penthouse
- Pigeons on the square that fly up when she comes close, and taxis that always stop for people. Nobody can be hit
- New York makes no sound of its own yet, apart from her steps, the birds in its trees and the Zamboni. The tower, the rink and the fashion house only use tunes the game already had
- The tower's lights: eleven colors, eight patterns (`src/data/towerLights.ts`), and four parts that each get their own color. It gets dark while she chooses, so she sees what she is doing. After lighting it she stands at the park, where she can see all of it
- The day and night button is a small sun or moon at the top, in the city and in the penthouse. Before she has lit the tower it isn't there. When it is night in New York it gets dark during the bus ride, and light again on the way back. Happy Town has its golden evening, except after she has slept
- Sleeping: click any bed at home and choose “Sleep”. You see it through her eyes. She lies down, her eyes close, the moon goes by, and about 10 seconds later her eyes open and it is morning (`sleep` in `src/config.ts`). Josh and Antonella chose this, and that it is morning everywhere, that it slowly becomes evening again after about 10 minutes of playing (`day` in `src/config.ts`), and that the panda sleeps in its own bed
- About sleeping, proposed by Claude: she can wake up early, and it is morning anyway. If a stuffed animal lies on one pillow, she takes the other one. A panda that goes where she goes comes back to her in the morning. Parties are always in the evening. In New York sleeping ends the night. She can't sleep in the office
- Eating: click food or a drink at home and choose “Eat” or “Drink”. You see it through her eyes: her hand brings it to her mouth, and each bite leaves a bite mark. Josh asked for it to go into her mouth, and said yes to seeing it through her eyes, to eating in the house and the penthouse, and to plates that fill up again after a few minutes (`eat` in `src/config.ts`)
- About eating, proposed by Claude: she eats one serving at a time, and what is left shows on the plate. Cake is eaten with a fork, ice cream with a spoon, and noodles and sushi with chopsticks. All 21 foods and drinks that stand on a table work; the fridge, the machines and the carts don't. The crunch is a step in the grass from the recordings we have, until there is a real one
- The library: the ten stories and who wrote them, and that the pictures are made from the game's own models. Ms. Okafor is the librarian, and gives her a library card with her first book. Books come back in the box next to the desk, or by talking to her. She can also read everything right there without borrowing it
- Library books at home: a borrowed book is a small thing she can put anywhere, in the house or the penthouse, but there is only one of it. Click it and choose “Read”, or use the “My books” button at the top, which also works outdoors. The game remembers her page. When she brings a book back it is gone from her home. Turning a page, closing a book and the librarian's stamp use sounds the game already had
- On the ice: which eight tricks (spin, jump, spiral, sit spin, camel spin, axel, split jump and spread eagle), and that the pose from before is now a spiral. Every spin and jump ends gliding backward on one foot. She crosses her feet in tight curves and curves along the boards by herself instead of bumping into them. The moves are data in `src/data/skateMoves.ts`, and how fast and slippery it is is `city.skating` in `src/config.ts`. It is free, the skates are white, and the panda waits at the gate. With reduced motion she doesn't whirl around
- The map: one map for both towns, with Happy Town on the back, sold only at the bus stop in New York. The seller (Pippa) asks once when she gets off the bus with enough money, and otherwise stands there waiting. The map opens with the Map button or the M key, outdoors and on the ice. It is painted from the same data as the streets, and the pins use the pictures from the signposts. She lands right in front of a door, so its button is already there. New York lies on its side on a wide screen, with the tower on the left. Which places are on it is data in `src/data/maps.ts`
- To travel between the two towns she still takes the bus. The map only takes her to the bus stop
- The Zamboni: it is parked in the corner of the rink that is closest to the city, with its own gate in the boards. At the skating gate there are two buttons, and walking up to the Zamboni works too, or its pin on the map. Dirty ice is snowy and scratched, and clean ice is blue and shiny. A little picture of the ice shows what is left, with a ring around the last spots. An arrow only shows where to drive onto the ice and where to park, never while she cleans. It cleans exactly what is under the wide part behind its back wheels, and nothing next to it. A strip too thin to drive back for gets clean by itself, but only once she is a little way off. A click on a dirty spot always drives all the way over it. If she stops early she earns nothing, but what she cleaned stays clean until she closes the game. She can do it again and again, for $25 each time. The other skaters wait at the gate, and the panda rides along on top of the tank. How much she earns and what it says is in `src/data/zamboni.ts`, and how it drives is in `src/config.ts`
- The Zamboni looks like a real one, after Josh's photo: a big white tank with a round nose, a blue body, the seat in the back behind a dashboard, a brush at the side, and behind it the part that scrapes and washes the ice (`src/models/zamboni.ts`). It has a snowflake instead of a brand
- When she hops off the Zamboni she looks back at it, with the ice behind it. She can't walk onto its parking mat, so the camera always has room and never ends up inside it. Close to the gate it finds its way back by itself, also when she steers a little crooked
- When you hear the Zamboni: only while she drives it. Its motor gets higher and louder as it goes faster, almost disappears when it stands still, and switches off once it is parked and the job is done (`sound.around.zamboni` in `src/config.ts`)
- The big rink is in the park, which grew to the south to make room for it. The gate is straight down the avenue, and from the ice she sees the skyline with the tallest tower. Where the small rink was, there is now a green square with trees, flowers and café tables
- The rink's ends are half circles, because it had to be an oval. A real hockey rink has straighter ends: that is one number, `corner`, in `src/models/rink.ts` and in `src/data/city.ts`. The lines are those of a real hockey rink. There are no goals, so nothing is in the way
- The three other skaters: Juno, Ollie and Tilda, how they look, and what they say after a fall (`src/data/skaters.ts`). They go around in their own lanes, do the same tricks as she can, and skate around her and each other
- The falls: legs that run without getting anywhere, then one lands on their bottom and spins, and the other slides on their belly like a penguin. They sit there with stars around their heads, and then get up. Nobody gets hurt, a very slow touch only pushes them apart, and nobody can make her fall again right after she got up. With reduced motion nobody spins around
- Around 270 people sit in the stands. They throw up their arms after every trick she does, and when she gets up after a fall. They make no sound
- The fashion show: the designer (Odette), the three models (Nia, Suki and Wren), six themes with their wishes, and $200 for a show (`src/data/fashion.ts`). She can't fail: the show starts once every wish is granted. The models can wear everything, also what she hasn't bought in the shops. After each show they start fresh, with the next theme
- Who watches the show: people from both worlds. The panda sits on the stage. The photo at the end has the three models, Odette, and her

## Stack

- Vite, TypeScript (strict), Three.js with `WebGLRenderer`
- Vue 3 `<script setup>` for the HUD, phone and menus only
- Playwright for end-to-end tests: one plays a whole job, the others cover the controls, what is drawn how often, the sounds, the character maker, the town, the house, the shop, the furniture store, the zoo, the office and New York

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

**Geometry.** `Mesh.data` in `engine.js` is one flat array, 15 floats per vertex: position 3, normal 3, outline normal 3, color 3, glow 1, uv 2. The game adds a 16th, which says what it is made of (milestone 13). It maps straight onto a `THREE.InterleavedBuffer`, so `models.js` can move over almost untouched. The outline normal is separate because hard-edged boxes need smoothed normals or their outlines split at the corners.

**The look now (milestone 13).** Josh chose this after a trial, from two pictures Josh made in Gemini. It replaces the materials and outlines described under "The look" below; the sun, shadows and effects stay.

- Things are made of something: wood, siding, tile, stone, leaf, petal, cloth, denim, hair and so on. A color carries its material (`of('wood', …)` in `src/engine/surfaces.ts`), and one shader knows them all (`src/engine/rich.ts`). Every pattern is painted in code, and every number is under `rich` in `src/config.ts`
- No outlines, except the bright one around what you point at. Ambient occlusion stays on
- From the pictures: a cream cottage with an orange roof, brown wood instead of plum, dark windows with curtains on the houses, gray-blue glass on the office tower, and wooden signs with rounder letters (Fredoka). Shop windows stay lit, so you can see what is for sale
- `?new=0` in the address, or the switch in `?look`, shows the look from before. It goes away when milestone 13 is done

**The look.** Anime-film lighting with real shadows. `art/lighting-target.webp` is the target for light and color, not for the street's layout. This replaces the prototype's shader, so shading is allowed to look different from the prototype. Shapes, layout and gameplay are not.

- Materials are `MeshToonMaterial` with a wide, soft `gradientMap` ramp, so shadows, lights and GLB textures work without custom plumbing.
- One low, warm sun casts shadows (`PCFShadowMap`). A purple hemisphere light fills them.
- Outlines are still an inverted hull: a second mesh with `side: BackSide`, pushed out along the outline normal. They are thinner than the prototype's, and dark plum instead of black.
- Ambient occlusion and bloom are separate effects, each with its own on/off switch. Add `?look` to the game's address to get the switches and a frame counter, or `?ao=0` and `?bloom=0` to start with one off.
- While an effect is on, the picture is drawn at 1.5 times screen size at most, to keep a full window smooth.
- Lanterns and signs need one small addition to the toon material, because the built-in one can only glow in a single flat color.

**Color.** Three.js's default color management. The numbers in `models.js` are sRGB, so vertex colors are converted to linear on load. Color textures are marked `SRGBColorSpace`. Tone mapping stays off.

**Lantern light.** A fixed pool of 10 point lights with no shadows, handed to the nearest lanterns. The pool never changes size, because adding or removing a light makes Three.js rebuild every material.

**Drawing less.** Phones get hot from how much is drawn each second, so (all numbers are in `src/config.ts`):

- `MeshBuilder` makes every model twice: `data` has all of it, and `far` has rounder shapes with about half as many steps. `Prop.fit` picks one by how large it is on the screen (`detail`), and leaves out outlines that are too thin to see. Code that changes `data` after a model is built has to change `far` too, or people far away come out the wrong shape. `tests/drawing.spec.ts` checks that both are the same size.
- Shadows are drawn 30 times a second (`shadows`), but right away when something close moves fast. Without that, stripes flicker over her while she walks.
- Photos are always in full detail, with fresh shadows.
- Every light in the pool costs time, even when it is off. The zoo has no lamps, so it has no pool.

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

Walk from your house to Lantern Street on one connected map, with the camera behind you. The shop is an outside only for now (it opened in milestone 6).

Done when:

- You start outside your house, and can walk to Lantern Street, the park and the shop without getting stuck. House to street is 23 seconds walking
- Talking to Aunt Mei takes you in to decorate, and "Back to town" takes you out again with everything you made still there
- The shop door says it isn't ready yet (until milestone 6)
- The town is data in `src/data/town.ts`. Every door is a `place` there, so any of them can lead inside later

Add `?start=lantern-street` to the game's address to skip the walk. A second party street needs an engine change: only one level can be on the map for now.

### 4. Your house

Walk in and decorate it. All rooms are open from the start.

Done when:

- Walking up to your front door and going in takes you inside, and the door or "Back to town" takes you out
- You can walk and click your way to every room and up and down the stairs, and never get stuck, however full it is
- Everything in the picker can be placed. Furniture turns its back to a wall when it is close to one, small things stand on furniture, and nothing hangs over a door or window
- The house is remembered in the browser. The rest of the saving comes with milestone 6

The rooms are data in `src/data/house.ts`, the things in `src/data/furniture.ts`, the picker's tabs and rows in `src/data/picker.ts` and the colors in `src/data/colors.ts`. Add `?start=home` to the game's address to start inside.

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

The first part is the clothes shop, and the second part is the furniture store. Party decorations are not for sale yet, and the party street is not saved yet.

Done when, for the clothes shop:

- The photo pays her, once for each party. Her money shows in town and in the shop
- Walking up to the pink shop and going in takes you inside, and the door or "Back to town" takes you out
- You can walk up to everything in it, and never get stuck
- She can buy something, put it on and take it off again. If she can't pay for it yet, it says how much more she needs
- What she bought is in the character maker, and she wears it everywhere, also in the party photo
- Her money and clothes are remembered in the browser

Done when, for the furniture store:

- The store stands next to the pink shop, with real furniture in its windows, and the signs show the way
- You can walk up to everything on both floors, up and down the stairs, and never get stuck. You can't click things through a floor or a ceiling, there or in your house
- Clicking something shows it up close, in every color, with its price. If she can't pay for it yet, it says how much more she needs
- What she bought is in the picker at home, she can put in as many as she wants, and it is all still there the next time
- The fish in the aquarium swim, in the store and at home. With reduced motion they hang still

Clothes shops are data in `src/data/shops.ts`, and what they sell is in `src/data/clothes.ts`. Furniture stores are data in `src/data/stores.ts`, and what they sell is in `src/data/specials.ts`, with a model in `src/models/storeThings.ts` and its size in `src/data/furniture.ts`. A new shop or store like these needs no engine change. One that sells other kinds of things does. Add `?start=shop-clothes` or `?start=shop-furniture` to the game's address to start inside.

### 7. The zoo

Buy a ticket, look at the animals and learn about them. Antonella asked for six kinds first, and then the other six.

Done when:

- Signs show the way to the zoo, between two houses on the far side of the park. The zookeeper at the gate sells her a ticket for $10. If she can't pay for it yet, the zookeeper says how to earn money
- You can walk up to every fence, sign and person, and never get stuck
- The animals stay in their homes, keep apart and always have something to do: penguins slide and swim, otters float on their backs, red pandas climb and stand up tall, foxes pounce, monkeys swing, sloths hang around, seals sun themselves on rocks, flamingos wade and stand on one leg, deer graze, owls and parrots fly between their perches, and tigers nap and take a bath
- Pressing the button at a fence, or clicking an animal or its sign, shows it up close with three facts
- "Back to town" or the gate takes you out, and the next visit needs a new ticket

The zoo is data in `src/data/zoo.ts`. A new kind of animal needs a model in `src/models/animals.ts`, its speeds in `src/config.ts` and a home in the data. All twelve places for homes are taken, so more kinds need a bigger zoo. Add `?start=zoo` to the game's address to start inside, without a ticket.

### 8. The office

A famous decorator gives you an office and a theme. This needed changes to the engine: before, only the party street and the house could be decorated. Now a place can have one room that is hers, a list of things that are allowed there, and somebody with wishes.

Done when:

- Signs show the way to the glass building on the main road. Mr. Glitz waits inside the first time, asks what name goes on her door, and gives her a theme
- She can walk to every room and never get stuck, and nobody walks through anybody
- In her own office the bar shows only the theme's things, and they can't end up outside that room. What stands in the other rooms can't be moved
- The list ticks off his wishes. When everything is there he wants a photo with her, and pays once for each office
- The photo hangs in the hallway right away, and stays there when a new theme empties the room
- Her office, her drawings and the photos are still there the next time she plays

The building and the boss are data in `src/data/office.ts`, and the themes are data in `src/data/themes.ts`. A new theme needs models in `src/models/themeThings.ts`, wallpapers and floors in `src/models/papers.ts`, and names and sizes in `src/data/furniture.ts`. Add `?start=office` to the game's address to start inside.

### 9. New York: the bus, the city and the penthouse

A second world. This needed changes to the engine: before, there was one town, one party street and one home. Now a world is data that the same walking, people, signs and doors work in, and she can have more than one home.

Done when:

- A double-decker bus waits by the main road in Happy Town, and the signs show the way. She rides on the upper deck, can look around, and can skip the ride. The bus in New York takes her back
- She can walk every street in New York, up to every door, and never get stuck. Taxis stop for people
- The tower, the fashion house and the rink are there (milestones 10 and 11 open them)
- The doorman sells her the penthouse for $500. If she can't pay for it yet, he says how much more she needs
- The penthouse works like her house: everything in the picker can be placed, she never gets stuck, and it is remembered in the browser. Things from the furniture store can go in both homes
- Its windows and terrace look out on the real New York that she walked through, not on a picture
- Nothing hangs on the glass or on the terrace's railing

The streets are data in `src/data/city.ts`, the penthouse is data in `src/data/penthouse.ts`, and the buildings are in `src/models/city.ts`. Add `?start=city`, `?start=bus` or `?start=penthouse` to the game's address to start there.

### 10. New York: the skyscraper's lights, and ice skating

This needed changes to the engine: the light, the sky and the windows can now change between day and night.

Done when she can light the tower in colors and patterns she picked, sees them from the street and from her terrace, can switch between day and night after that, and can skate and do all eight tricks on the big oval rink without getting stuck. Three others skate there without getting in each other's way, people in the stands cheer, and when she bumps into another skater both fall and get up again.

She can also drive the Zamboni: clean all of the ice, park it, and earn $25.

Add `?start=tower`, `?start=rink` or `?start=zamboni` to the game's address to start there.

### 11. New York: the fashion show

Done when the designer gives her a theme and wishes, she dresses three models, they walk the runway one after the other, and she gets paid once for each show.

The designer, the models and the themes are data in `src/data/fashion.ts`. A new theme only needs a few lines there. Add `?start=fashion` to the game's address to start there.

### 12. New York: the library

Done when she walks up the steps between the lions, reads a book, takes up to three home, reads them there, and brings them back.

The room and the librarian are data in `src/data/library.ts`. The books are data in `src/data/stories/`, one file each, with the words and what is in every picture. A new book needs a file there, a line in `src/data/books.ts`, a spot on a rack in `src/data/library.ts` and something for its front in `src/models/books.ts`. Add `?start=library` to the game's address to start there.

### 13. A richer look

All steps are built: the trial, ground and plants, Happy Town's buildings, people and animals, New York, and indoors. What is left is removing the look from before (`?new=0`), which waits for Josh.

Done when every place has the new look and `?new=0` is gone. A full frame with all effects takes 24 ms at most on Josh's M3, measured with `docs/performance/measure.mjs` after every step, with nothing else using the graphics chip.

Roof tiles, lanterns, benches, pots, the mailbox and the fountain are in `src/models/townParts.ts`. `MeshBuilder.either` draws something in a simpler way when it is far away.

Measured on Josh's M3 on 2027-01-01, in ms: Lantern Street 23.4, town 21.5, penthouse 20.9, zoo 19.9, New York's avenue 19.6, New York 15.9, a party job 14.4. Lantern Street is the closest to the limit, so measure it first after adding anything to Happy Town.

What is far away is drawn in a simpler way; the sizes where that starts are `detail`, `rich.foliage.near` and `rich.fur.near` in `src/config.ts`. Trees look blocky when that starts closer than about 14 m. Brick, stone and windows of New York are in `src/models/richWalls.ts`, wallpapers and floors in `src/models/richPapers.ts`, and the view from the windows at home in `src/models/richView.ts`.

Grass, wild flowers and where they don't grow: `src/game/meadow.ts` and `src/engine/grass.ts`. Steps and porches are `bare` on a model in `src/models/town.ts`, so nothing grows through them.

## Not yet

Theo's dog party and the phone (dropped for now), an app for phones, accounts, sharing. The generated 3D dragon is dropped.

## Open questions

- Is walking too slow or too fast? Does dragging to look turn the way she expects?
- After finishing, does she want to play again? If not, what would change that?
- Is making Aunt Mei happy too easy?
- Does earning $120 a party feel right, or is it too slow or too fast?
- Should the zoo animals make sounds?
- What should the next theme for the office be?
- What should New York sound like? Josh picks sounds by listening to a few
