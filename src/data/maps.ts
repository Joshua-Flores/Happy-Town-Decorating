import type { SignPicture } from '../models/labels';
import type { Outdoors, WorldId } from './types';

type Spot = [number, number];

/** Somewhere the map can take her. `pin` is where it points on the map. `place` is one of the places in that world, and anywhere else says itself where she stands and what she looks at. */
export type MapSpot = { name: string; picture: Exclude<SignPicture, null>; pin: Spot } & ({ place: string } | { place?: undefined; at: Spot; look: Spot });
/** What is on the map of one world. */
export interface WorldMap { /** This much of the world, in meters. */ area: { x: Spot; z: Spot }; spots: MapSpot[] }

export const MAPS: Record<WorldId, WorldMap> = {
  'happy-town': {
    area: { x: [-115, 19], z: [-36, 74] },
    spots: [
      { place: 'my-house', name: 'My House', picture: 'home', pin: [-97, -17] },
      { place: 'office', name: 'Office', picture: 'office', pin: [-67, -14] },
      { place: 'bus', name: 'New York', picture: 'bus', pin: [-68, 7] },
      { place: 'furniture-store', name: 'Furniture', picture: 'furniture', pin: [-47, -12] },
      { place: 'shop', name: 'Clothes', picture: 'shop', pin: [-28, -11] },
      { place: 'lantern-street', name: 'Lantern Street', picture: 'lantern', pin: [5, -2] },
      { name: 'Park', picture: 'park', pin: [-40, 18], at: [-50, 3], look: [-50, 12.5] },
      { place: 'zoo', name: 'Zoo', picture: 'zoo', pin: [-51.7, 64] },
    ],
  },
  'new-york': {
    area: { x: [-60, 65], z: [-103, 141] },
    spots: [
      { place: 'tower', name: 'Tallest tower', picture: 'tower', pin: [0, -72] },
      { place: 'bus', name: 'Bus home', picture: 'bus', pin: [-5, -5] },
      { place: 'penthouse', name: 'Penthouse', picture: 'penthouse', pin: [22, 2] },
      { place: 'fashion', name: 'Fashion house', picture: 'fashion', pin: [34, 46] },
      { place: 'library', name: 'Library', picture: 'book', pin: [-27, -42] },
      { place: 'rink', name: 'Ice rink', picture: 'skate', pin: [-6, 112] },
      { place: 'zamboni', name: 'Zamboni', picture: 'zamboni', pin: [29, 101] },
      { name: 'Green square', picture: 'flower', pin: [-34, 0], at: [-15.6, 2], look: [-31, 2] },
      { name: 'Park', picture: 'park', pin: [-30, 78], at: [0, 72.5], look: [-14, 79] },
    ],
  },
};

/** Where she stands when she gets there, and which way she faces. */
export function arrivalOf(world: Pick<Outdoors, 'places'>, spot: MapSpot): { at: Spot; facing: number } {
  const p = spot.place !== undefined ? world.places.find((q) => q.id === spot.place)! : null, at = p ? p.at : (spot as { at: Spot }).at, look = p ? [p.facing[0], p.facing[2]] : (spot as { look: Spot }).look;
  return { at, facing: Math.atan2(look[0] - at[0], look[1] - at[1]) };
}

const PRICE = 10;
/** The map is for sale at the bus stop in New York. It shows both worlds. */
export const townMap = {
  id: 'map',
  name: 'Map',
  price: PRICE,
  about: 'It shows where you are, and takes you anywhere on it.',
  seller: {
    name: 'Pippa',
    says: {
      waiting: 'Maps! Get your map here!',
      sale: 'Welcome to New York! It’s a big city. With my map you always know where you are, and you can go straight to any place on it. Happy Town is on the back!',
      /** `$$` is how much more she needs. */
      short: `Welcome to New York! A map is $${PRICE}, and you need $$ more. Come back after your next party!`,
      bought: 'Here you go! Press “Map” at the top whenever you want to go somewhere.',
      again: 'How is your map? I drew all the little trees myself.',
    },
  },
} as const;
