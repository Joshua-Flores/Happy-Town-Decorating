import { CITY_MODELS } from './city';
import { TOWN_MODELS, type TownModel } from './town';

/** Everything that can stand around outdoors, in Happy Town and in New York. */
export const OUTDOOR_MODELS = { ...TOWN_MODELS, ...CITY_MODELS };
export type OutdoorModelId = keyof typeof OUTDOOR_MODELS;
export const outdoorModel = (id: OutdoorModelId): TownModel => OUTDOOR_MODELS[id];
