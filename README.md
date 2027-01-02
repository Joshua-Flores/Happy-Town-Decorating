# Happy Town Decorating

A first-person 3D party decorating game that runs in the browser. Make your character, walk through town, and decorate until the client is happy. You also have a house to fill, a panda to look after, a clothes shop and a furniture store to spend your money in, a zoo to visit, and an office of your own to decorate for a famous boss.

**Creative director: Antonella**

The title is a working title. The plan and the design decisions are in [BRIEF.md](BRIEF.md).

## Run it

You need [Node.js](https://nodejs.org).

```bash
npm install
npm run dev
```

`npm test` runs the tests. The first time, run `npx playwright install chromium` to get the browser they use.

## Credits and licenses

The game uses work by other people. The full license texts are in [public/licenses](public/licenses), and are copied into the built game.

| What | By | License |
| --- | --- | --- |
| [Three.js](https://threejs.org), draws the 3D | three.js authors | [MIT](public/licenses/three.txt) |
| [Vue](https://vuejs.org), draws the buttons and menus | Yuxi (Evan) You | [MIT](public/licenses/vue.txt) |
| [Bagel Fat One](https://github.com/JAMO-TYPEFACE/BagelFat), font | The Bagel Fat Project Authors | [SIL Open Font License 1.1](public/licenses/bagel-fat-one.txt) |
| [Fredoka](https://github.com/hafontia/Fredoka-One), font on the signs | The Fredoka Project Authors | [SIL Open Font License 1.1](public/licenses/fredoka.txt) |
| [Grandstander](https://github.com/Etcetera-Type-Co/Grandstander), font | The Grandstander Project Authors | [SIL Open Font License 1.1](public/licenses/grandstander.txt) |
| Sounds | Kenney, Fantozzi, Joseph Sardin (BigSoundBank), the Versilian Community Sample Library, and others on OpenGameArt and Wikimedia Commons | [CC0 or public domain](public/licenses/sounds.txt), with a link to each one |

The pictures in `art`, and the ones made from them in `public/art` and `prototype/art`, were made with Google Gemini. The 3D models are built from code in `src/models`.
