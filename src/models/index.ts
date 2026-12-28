import { makeModel, type Model } from '../engine/toon';
import { CONFIG } from '../config';
import { DECORATION_MODELS } from './decorations';
import { person, type Mood, type Who } from './people';

export type DecorationModelId = keyof typeof DECORATION_MODELS;

const cache = new Map<string, Model>();
function once(key: string, make: () => Model): Model {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key)!;
}

export const decorationModel = (id: DecorationModelId): Model => once(id, () => makeModel(DECORATION_MODELS[id]()));
export const personModel = (who: Who, mood: Mood): Model => once(`${who}/${mood}`, () => makeModel(person(who, mood), { line: CONFIG.outline.person }));
