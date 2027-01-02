import { makeModel, type Model } from '../engine/toon';
import { CONFIG } from '../config';
import { MeshBuilder } from '../engine/meshBuilder';
import { DECORATION_MODELS } from './decorations';
import { hexOf, type ColorId } from '../data/colors';
import { COLOR_OF, type Product } from '../data/clothes';
import { PARTS, type Look } from '../data/looks';
import type { Vec3 } from '../engine/math';
import type { AnimalId } from '../data/zoo';
import { animalParts, animalPicture, posedAnimal } from './animals';
import { avatar, avatarParts, eatingArm, iceParts, onShow } from './avatar';
import type { Draw } from './bits';
import type { Mood } from './body';
import { FURNITURE_MODELS, madeOf, type FurnitureModelId } from './furniture';
import type { PandaLook } from '../data/panda';
import { FLOATS, pandaParts, sittingPanda, snack } from './panda';
import { build, rgb } from './palette';
import { PEOPLE, type Who } from './people';
import type { Shopkeeper } from '../data/shopkeeper';
import { priceStand, shopkeeper, stand, WORN } from './shopFittings';
import { dizzyStars } from './rink';
import { leftovers, pieceOf, TOOLS, type FoodId, type ToolId } from './servings';
import { fish, fishAtRest } from './storeThings';
import { outdoorModel, type OutdoorModelId } from './outdoors';
import { isZooThing, ZOO_THINGS, type ZooBuild } from './zooThings';
import { storyThing } from './storyThings';
import { libraryThing, rackBook, type LibraryThingId } from './libraryThings';
import type { Actor } from '../data/books';

export type DecorationModelId = keyof typeof DECORATION_MODELS;

const cache = new Map<string, Model>();
function once(key: string, make: () => Model): Model {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key)!;
}

export const decorationModel = (id: DecorationModelId): Model => once(id, () => makeModel(DECORATION_MODELS[id]()));
/** Made fresh. Dispose of it when you are done. `alone` is for a picture of it, where nothing else swims around in it. */
export const freshFurniture = (id: FurnitureModelId, color?: ColorId, alone = false): Model => { const g = new MeshBuilder(), draw: Draw = FURNITURE_MODELS[id]; g.base = madeOf(id); draw(g, color && rgb(hexOf(color))); if (alone && id === 'giantAquarium') fishAtRest(g); return makeModel(g); };
export const furnitureModel = (id: FurnitureModelId, color?: ColorId): Model => once(`house/${id}/${color ?? ''}`, () => freshFurniture(id, color));
/** Food on the table that she has eaten some of: `left` servings are still there. */
export const leftoversModel = (id: FoodId, left: number, color: ColorId | undefined, away: boolean): Model => once(`left/${id}/${color ?? ''}/${left}/${away}`, () => makeModel(leftovers(id, left, color && rgb(hexOf(color)), away)));
/** What she holds while she eats. Made fresh, because there are so many of them. Dispose of it when you are done. */
export const pieceModel = (id: FoodId, n: number, color: ColorId | undefined, eaten: number, drink: boolean): Model => makeModel(pieceOf(id, n, color && rgb(hexOf(color)), eaten, drink), { castShadow: false, line: CONFIG.eat.line });
export const toolModel = (id: ToolId): Model => once(`tool/${id}`, () => makeModel(build(TOOLS[id]), { castShadow: false, line: CONFIG.eat.line }));
export const eatingArmModel = (look: Look): Model => makeModel(eatingArm(look), { castShadow: false, line: CONFIG.eat.line });
export const crumbModel = (color: string): Model => once(`crumb/${color}`, () => makeModel(build((g) => g.ball(0, 0, 0, 0.006, 0.005, 0.006, rgb(color), 6, 4)), { castShadow: false, line: 0 }));
export const personModel = (who: Who, mood: Mood): Model => once(`${who}/${mood}`, () => makeModel(PEOPLE[who](mood), { line: CONFIG.outline.person }));
/** Made fresh every time, because looks keep changing. Dispose of it when you are done. */
export const avatarModel = (look: Look, mood: Mood): Model => makeModel(avatar(look, mood), { line: CONFIG.outline.person });
/** The same girl, or anyone else in town, in pieces that can swing: trunk, two legs, two arms. Also made fresh every time. */
export interface WalkingModels { trunk: Model; legs: Model[]; arms: Model[] }
export const walkingModels = (look: Look, grown = false, wears?: Shopkeeper['wears']): WalkingModels => {
  const { trunk, legs, arms } = avatarParts(look, grown, wears && WORN[wears]), model = (g: MeshBuilder) => makeModel(g, { line: CONFIG.outline.person });
  return { trunk: model(trunk), legs: legs.map(model), arms: arms.map(model) };
};
/** Her in pieces for the ice. Also made fresh every time. */
export type SkatingModels = Record<'trunk' | 'arms' | 'thighs' | 'shins' | 'feet', Model[]>;
export const skatingModels = (look: Look): SkatingModels => Object.fromEntries(Object.entries(iceParts(look)).map(([k, parts]) => [k, parts.map((g) => makeModel(g, { line: CONFIG.outline.person }))])) as SkatingModels;
export const dizzyStarsModel = (): Model => once('dizzy-stars', () => makeModel(build(dizzyStars), { castShadow: false, line: CONFIG.outline.person }));
/** Something for sale, the way it is shown in the shop. */
export const productModel = ({ id, part, color }: Product): Model => once(`product/${id}`, () => makeModel(onShow(part, id, rgb(PARTS[COLOR_OF[part]].find((c) => c.id === color)!.color))));
export const standModel = (size: Vec3, color: string): Model => once(`stand/${size}/${color}`, () => makeModel(stand(size, color)));
export const shopkeeperModel = ({ name, look, wears }: Pick<Shopkeeper, 'name' | 'look' | 'wears'>, mood: Mood): Model => once(`keeper/${name}/${mood}`, () => makeModel(shopkeeper(look, mood, wears), { line: CONFIG.outline.person }));
export const priceStandModel = (low: boolean): Model => once(`price/${low}`, () => { const { up, low: down, wide, high } = CONFIG.shop.price; return makeModel(priceStand(low, low ? down : up, wide, high)); });
/** One of the fish in the giant aquarium. */
export const fishModel = (kind: number): Model => once(`fish/${kind}`, () => { const g = new MeshBuilder(); fish(g, kind); return makeModel(g, { castShadow: false, line: CONFIG.outline.rope }); });
export const townModel = (id: OutdoorModelId): Model => once(`town/${id}`, () => { const g = new MeshBuilder(); g.base = 'paint'; outdoorModel(id).build(g); return makeModel(g); });
export const zooModel = (id: ZooBuild): Model => (isZooThing(id) ? once(`zoo/${id}`, () => { const g = new MeshBuilder(); g.base = 'paint'; ZOO_THINGS[id](g); return makeModel(g); }) : townModel(id));
/** An animal in pieces that move. All the animals of one kind share them. */
export interface AnimalModels { body: Model; awake: Model; asleep: Model; limbs: Model[]; tail: Model | null; holds: Model | null }
const kinds = new Map<string, AnimalModels>();
export function animalModels(id: AnimalId, other = false): AnimalModels {
  const key = `${id}/${other}`, model = (g: MeshBuilder) => makeModel(g, { line: CONFIG.outline.person });
  let m = kinds.get(key);
  if (!m) { const p = animalParts(id, other); m = { body: model(p.body), awake: model(p.awake), asleep: model(p.asleep), limbs: p.limbs.map(model), tail: p.tail && model(p.tail), holds: p.holds && model(p.holds) }; kinds.set(key, m); }
  return m;
}
export const animalPictureModel = (id: AnimalId): Model => once(`animal/${id}`, () => makeModel(animalPicture(id), { line: CONFIG.outline.person }));
/** Your panda in pieces that move. Made fresh every time, like you. */
export const pandaModels = (look: PandaLook) => {
  const { body, heads, shape, front, hind } = pandaParts(look), model = (g: MeshBuilder) => makeModel(g, { line: CONFIG.outline.person });
  return { body: model(body), heads: { calm: model(heads.calm), joy: model(heads.joy), asleep: model(heads.asleep) }, shape: model(shape), front: model(front), hind: model(hind) };
};
export const sittingPandaModel = (look: PandaLook): Model => makeModel(sittingPanda(look), { line: CONFIG.outline.person });
export const snackModel = (): Model => once('panda/snack', () => makeModel(snack(), { line: CONFIG.outline.person }));
export const floatModel = (kind: keyof typeof FLOATS): Model => once(`panda/${kind}`, () => { const g = new MeshBuilder(); FLOATS[kind](g); return makeModel(g, { castShadow: false }); });
export const libraryModel = (id: LibraryThingId): Model => once(`library/${id}`, () => makeModel(libraryThing(id), { castShadow: id !== 'ringLamp' })) /* its shadow would fall on the covers */;
export const rackBookModel = (color: string): Model => once(`rack-book/${color}`, () => makeModel(rackBook(color), { line: CONFIG.outline.person }));
/** Somebody or something in a picture in a book. When it is `mine`, dispose of it once the picture is made. */
export function actorModel(a: Actor, look: Look, panda: PandaLook): { model: Model; mine: boolean } {
  const person = { line: CONFIG.outline.person };
  if ('outdoors' in a) return { model: zooModel(a.outdoors as ZooBuild), mine: false };
  if ('decoration' in a) return { model: decorationModel(a.decoration), mine: false };
  if ('mei' in a) return { model: personModel('mei', a.mei), mine: false };
  if ('thing' in a) return { model: freshFurniture(a.thing as FurnitureModelId, a.color, true), mine: true };
  if ('story' in a) return { model: makeModel(storyThing(a.story), person), mine: true };
  if ('animal' in a) return { model: makeModel(posedAnimal(a.animal, a.pose, { asleep: a.asleep, look: a.look }), person), mine: true };
  if ('panda' in a) return { model: makeModel(sittingPanda({ ...panda, ...a.look }, a.face ?? 'calm', a.panda), person), mine: true };
  return { model: makeModel(avatar({ ...look, ...a.person }, a.mood ?? 'calm', a.grown, a.wears && WORN[a.wears]), person), mine: true };
}
