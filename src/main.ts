import '@fontsource/bagel-fat-one/latin-400.css';
import '@fontsource/grandstander/latin-700.css';
import { createApp } from 'vue';
import { house } from './data/house';
import { lanternStreet } from './data/levels/lantern-street';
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
  for (const name of Object.keys(game.state.effects) as (keyof typeof game.state.effects)[]) if (asked.has(name)) game.setEffect(name, asked.get(name) !== '0');
  game.start();
}
