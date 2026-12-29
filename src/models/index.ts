import { makeModel, type Model } from '../engine/toon';
import { CONFIG } from '../config';
import { MeshBuilder } from '../engine/meshBuilder';
import { DECORATION_MODELS } from './decorations';
import type { Look } from '../data/looks';
import { avatar, avatarParts } from './avatar';
import type { Mood } from './body';
import { FURNITURE_MODELS, type FurnitureModelId } from './furniture';
import { PEOPLE, type Who } from './people';
import { TOWN_MODELS, type TownModelId } from './town';

export type DecorationModelId = keyof typeof DECORATION_MODELS;

const cache = new Map<string, Model>();
function once(key: string, make: () => Model): Model {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key)!;
}

export const decorationModel = (id: DecorationModelId): Model => once(id, () => makeModel(DECORATION_MODELS[id]()));
export const furnitureModel = (id: FurnitureModelId): Model => once(`house/${id}`, () => { const g = new MeshBuilder(); FURNITURE_MODELS[id](g); return makeModel(g); });
export const personModel = (who: Who, mood: Mood): Model => once(`${who}/${mood}`, () => makeModel(PEOPLE[who](mood), { line: CONFIG.outline.person }));
/** Made fresh every time, because looks keep changing. Dispose of it when you are done. */
export const avatarModel = (look: Look, mood: Mood): Model => makeModel(avatar(look, mood), { line: CONFIG.outline.person });
/** The same girl in pieces that can swing: trunk, two legs, two arms. Also made fresh every time. */
export const walkingModels = (look: Look): { trunk: Model; legs: Model[]; arms: Model[] } => {
  const { trunk, legs, arms } = avatarParts(look), model = (g: MeshBuilder) => makeModel(g, { line: CONFIG.outline.person });
  return { trunk: model(trunk), legs: legs.map(model), arms: arms.map(model) };
};
export const townModel = (id: TownModelId): Model => once(`town/${id}`, () => { const g = new MeshBuilder(); TOWN_MODELS[id].build(g); return makeModel(g); });
