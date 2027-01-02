import '@fontsource/bagel-fat-one/latin-400.css';
import '@fontsource/fredoka/latin-600.css';
import '@fontsource/grandstander/latin-700.css';
import { createApp } from 'vue';
import { house } from './data/house';
import { lanternStreet } from './data/levels/lantern-street';
import { shops } from './data/shops';
import { stores } from './data/stores';
import { town } from './data/town';
import { Game } from './game/game';
import App from './ui/App.vue';
import './ui/styles.css';
import { gameKey } from './ui/useGame';

function start(): Game | null {
  try {
    return new Game(document.querySelector<HTMLCanvasElement>('#view')!, lanternStreet, town, house);
  } catch (e) {
    console.error(e);
    document.querySelector('#hud')!.innerHTML = '<div id="oops">This game needs 3D graphics, and this browser has them turned off. Try it in Chrome or Edge on a computer.</div>';
    return null;
  }
}

export const game = start();
if (game) {
  createApp(App).provide(gameKey, game).mount('#hud');
  // ?ao=0 or ?bloom=1 in the address starts with that effect off or on.
  const asked = new URLSearchParams(location.search);
  if (asked.get('start') === lanternStreet.id) game.stroll.comeOut(); // ?start=lantern-street skips the walk
  if (asked.get('start') === 'home') game.enterHome(); // and ?start=home starts inside your house
  const shop = [...shops, ...stores].find((s) => asked.get('start') === `shop-${s.id}`);
  if (shop) game.enterShop(shop.id); // and ?start=shop-clothes inside the clothes shop, or ?start=shop-furniture inside the furniture store
  if (asked.get('start') === 'zoo') game.enterZoo(); // and ?start=zoo in the zoo, without a ticket
  if (asked.get('start') === 'office') game.enterOffice(); // and ?start=office in the office building
  if (asked.get('start') === 'bus') game.enterBus(true); // and ?start=bus on the bus to New York
  if (asked.get('start') === 'city') game.enterCity(); // and ?start=city in New York
  if (asked.get('start') === 'penthouse') game.enterHome('penthouse'); // and ?start=penthouse in the penthouse, without buying it
  if (asked.get('start') === 'tower') game.openLights(); // and ?start=tower choosing the lights of the tower
  if (asked.get('start') === 'rink') game.enterRink(); // and ?start=rink on the ice
  if (asked.get('start') === 'zamboni') game.enterZamboni(); // and ?start=zamboni on the Zamboni
  if (asked.get('start') === 'fashion') game.enterFashion(); // and ?start=fashion in the fashion house
  if (asked.get('start') === 'library') game.enterLibrary(); // and ?start=library in the library
  for (const name of Object.keys(game.state.effects) as (keyof typeof game.state.effects)[]) if (asked.has(name)) game.setEffect(name, asked.get(name) !== '0');
  game.start();
}
