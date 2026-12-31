import { FIRST_LOOK, type Look } from './looks';
import type { Townsperson } from './townsfolk';

const wears = (look: Partial<Look>): Look => ({ ...FIRST_LOOK, ...look });

/** The people who walk around New York. To add a person, add them here; they find their own way along the sidewalks. */
export const cityfolk: Townsperson[] = [
  // ---------- kids ----------
  {
    id: 'zadie', name: 'Zadie', grown: false, size: 1.02, pace: 1.1,
    look: wears({ skin: 'cocoa', eyes: 'lashes', eyeColor: 'brown', hair: 'braids', fringe: 'none', hairColor: 'black', top: 'star', topColor: 'yellow', bottom: 'pants', bottomColor: 'denim', shoes: 'sneakers', shoeColor: 'pink', back: 'backpack', backColor: 'purple' }),
    says: ['I live on the forty-second floor. My ears pop in the elevator.', 'Look up! Most people forget to look up.', 'The taxis always stop for you. Just walk like you mean it.'],
  },
  {
    id: 'milo', name: 'Milo', grown: false, size: 0.95,
    look: wears({ skin: 'peach', eyeColor: 'green', paint: 'freckles', hair: 'curls', fringe: 'none', hairColor: 'ginger', top: 'stripes', topColor: 'sky', bottom: 'shorts', bottomColor: 'brown', shoes: 'highTops', shoeColor: 'red', hat: 'cap', hatColor: 'denim' }),
    says: ['I named that pigeon Kevin. No, that one. No, THAT one.', 'A pretzel is a snack you can wear on your thumb.', 'I counted eleven yellow taxis before lunch.'],
  },
  {
    id: 'priya', name: 'Priya', grown: false,
    look: wears({ skin: 'caramel', eyes: 'sparkle', eyeColor: 'hazel', hair: 'ponytail', fringe: 'swept', hairColor: 'dark', top: 'hoodie', topColor: 'pink', bottom: 'tutu', bottomColor: 'purple', shoes: 'boots', shoeColor: 'white', hat: 'headphones', hatColor: 'pink' }),
    says: ['I’m going to be a fashion designer. I have already started.', 'That pink house on 34th Street? That’s where the fashion shows are.', 'My best outfit so far is a cape made from a curtain.'],
  },
  {
    id: 'theo', name: 'Theo', grown: false, size: 1.04, pace: 0.95,
    look: wears({ skin: 'honey', eyes: 'round', eyeColor: 'brown', hair: 'bob', fringe: 'straight', hairColor: 'black', top: 'tee', topColor: 'green', bottom: 'overalls', bottomColor: 'black', shoes: 'sneakers', shoeColor: 'yellow', glasses: 'round', glassesColor: 'red' }),
    says: ['The lions by the library are called Patience and Fortitude. The real ones are, anyway.', 'I’m reading a book about bridges. There are a lot of bridges here.', 'Shh. I’m practicing whispering for the library.'],
  },
  {
    id: 'coco', name: 'Coco', grown: false, size: 0.9, pace: 1.05,
    look: wears({ skin: 'porcelain', eyes: 'smiley', eyeColor: 'blue', hair: 'pigtails', fringe: 'straight', hairColor: 'blonde', top: 'heart', topColor: 'red', bottom: 'skirt', bottomColor: 'denim', shoes: 'straps', shoeColor: 'black', earrings: 'stars', earringColor: 'gold' }),
    says: ['I’m going to spin on the ice until I can’t stand up.', 'That golden skater never falls down. I asked how. No answer.', 'I have mittens in every color, just in case.'],
  },
  {
    id: 'dre', name: 'Dre', grown: false, size: 1.06, pace: 1.12,
    look: wears({ skin: 'espresso', eyeColor: 'hazel', hair: 'afro', fringe: 'none', hairColor: 'black', top: 'tee', topColor: 'white', bottom: 'pants', bottomColor: 'green', shoes: 'highTops', shoeColor: 'orange', jacket: 'varsity', jacketColor: 'red' }),
    says: ['Every block smells like a different lunch.', 'My uncle drives a taxi. He knows every street by heart.', 'If you get lost, find the tallest tower. Then you know where you are.'],
  },
  // ---------- grown-ups ----------
  {
    id: 'gloria', name: 'Gloria', grown: true, size: 0.97, pace: 0.85,
    look: wears({ skin: 'almond', eyes: 'lashes', eyeColor: 'brown', hair: 'curls', fringe: 'none', hairColor: 'silver', top: 'long', topColor: 'purple', bottom: 'skirt', bottomColor: 'black', shoes: 'straps', shoeColor: 'red', glasses: 'hearts', glassesColor: 'red', back: 'sling', backColor: 'gold' }),
    says: ['Seventy years in this city, and it still surprises me before breakfast.', 'I feed the pigeons. They think I work for them.', 'You have good shoes for walking, dear. That’s the secret.'],
  },
  {
    id: 'stan', name: 'Stan', grown: true, size: 1.05,
    look: wears({ skin: 'peach', eyeColor: 'blue', hair: 'short', fringe: 'none', hairColor: 'sandy', top: 'stripes', topColor: 'red', bottom: 'pants', bottomColor: 'denim', shoes: 'boots', shoeColor: 'brown', hat: 'cap', hatColor: 'green' }),
    says: ['Best pizza in the city? Right on that corner. You fold it. Always fold it.', 'I fix elevators. It’s a job with ups and downs.', 'Those wooden barrels on the roofs? Water tanks. They still use them.'],
  },
  {
    id: 'mei-ling', name: 'Mei-Ling', grown: true, pace: 1.12,
    look: wears({ skin: 'honey', eyes: 'lashes', eyeColor: 'brown', hair: 'bob', fringe: 'swept', hairColor: 'black', top: 'tank', topColor: 'white', bottom: 'pants', bottomColor: 'black', shoes: 'sneakers', shoeColor: 'white', jacket: 'denim', jacketColor: 'teal', earrings: 'hoops', earringColor: 'gold' }),
    says: ['I draw buildings all day, and then I walk home and look at more buildings.', 'See how that tower gets smaller near the top? It lets the sun reach the street.', 'I like glass towers best when a cloud goes by in them.'],
  },
  {
    id: 'marcel', name: 'Marcel', grown: true, size: 1.03, pace: 1.05,
    look: wears({ skin: 'chestnut', eyeColor: 'brown', hair: 'short', fringe: 'none', hairColor: 'black', top: 'long', topColor: 'gold', bottom: 'pants', bottomColor: 'brown', shoes: 'boots', shoeColor: 'black', glasses: 'square', glassesColor: 'black' }),
    says: ['I play the piano at the theater. Come and listen some time.', 'The trick to a big city is having one small street you love.', 'You can hear music on almost every corner, if you slow down.'],
  },
  {
    id: 'rosalind', name: 'Rosalind', grown: true, size: 0.99,
    look: wears({ skin: 'porcelain', eyes: 'round', eyeColor: 'gray', hair: 'topknot', fringe: 'parted', hairColor: 'auburn', top: 'puff', topColor: 'teal', bottom: 'dress', bottomColor: 'pink', shoes: 'straps', shoeColor: 'gold' }),
    says: ['I sell flowers on the avenue. The yellow ones go first.', 'Everybody walks fast here. Flowers slow them down a little.', 'There are trees on some of the roofs. Whole gardens!'],
  },
  {
    id: 'omar', name: 'Omar', grown: true, pace: 1.15,
    look: wears({ skin: 'caramel', eyeColor: 'green', hair: 'curls', fringe: 'none', hairColor: 'dark', top: 'hoodie', topColor: 'sky', bottom: 'pants', bottomColor: 'black', shoes: 'sneakers', shoeColor: 'lime', hat: 'headphones', hatColor: 'black' }),
    says: ['Can’t stop, I’m late! Okay, I can stop for a minute.', 'I walk to work. It’s faster than you’d think.', 'The view from the penthouse must be something. I’ve only seen the lobby.'],
  },
  {
    id: 'winnie', name: 'Winnie', grown: true, size: 0.95, pace: 0.9,
    look: wears({ skin: 'cocoa', eyes: 'smiley', eyeColor: 'brown', hair: 'puffs', fringe: 'none', hairColor: 'dark', top: 'tee', topColor: 'orange', bottom: 'overalls', bottomColor: 'denim', shoes: 'rain', shoeColor: 'red', back: 'backpack', backColor: 'yellow' }),
    says: ['I came on the red bus this morning. I sat upstairs, of course.', 'I have a map, but I keep putting it away. Getting lost is better.', 'That apple is taller than my kitchen!'],
  },
  {
    id: 'felix', name: 'Felix', grown: true, size: 1.01, pace: 0.96,
    look: wears({ skin: 'almond', eyeColor: 'hazel', hair: 'short', fringe: 'swept', hairColor: 'brown', top: 'stripes', topColor: 'black', bottom: 'pants', bottomColor: 'red', shoes: 'sneakers', shoeColor: 'white', glasses: 'shades', glassesColor: 'black' }),
    says: ['Somebody should put colored lights on that tower. It’s all dressed up with nowhere to go.', 'I take photos of doors. New York has very good doors.', 'Blink twice if you’re a famous actor. No? Me neither.'],
  },
];
