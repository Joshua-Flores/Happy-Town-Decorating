import type { DecorationId } from '../data/types';
import type { EffectName } from '../engine/effects';

/** What the HUD draws. The game sends a new one whenever something in it changes. */
export interface HudState {
  /** 0 to 100. */
  happy: number;
  wishes: { text: string; done: boolean }[];
  holding: DecorationId | null;
  hint: string | null;
  listOpen: boolean;
  soundOn: boolean;
  effects: EffectSwitches;
  photo: { src: string; title: string; earned: number } | null;
}

export interface TrayItem { id: DecorationId; name: string; icon?: string }

/** The client's speech bubble, sent every frame. `at` is null when they are behind you. */
export interface Bubble { text: string; at: [number, number] | null }

/** Lighting effects that can be switched on and off. */
export type EffectSwitches = Record<EffectName, boolean>;

/** Everything the HUD may ask of the game. This is the only way they talk. */
export interface GameApi {
  readonly clientName: string;
  readonly tray: TrayItem[];
  readonly state: HudState;
  onState(listener: (s: HudState) => void): () => void;
  onBubble(listener: (b: Bubble) => void): () => void;
  /** Mouse down on a tray button. Letting go over the street places it. */
  pressTray(id: DecorationId, x: number, y: number): void;
  /** Tray button used from the keyboard: places it in front of you. */
  placeFromKeyboard(id: DecorationId): void;
  toggleSound(): void;
  setEffect(name: EffectName, on: boolean): void;
  clearStreet(): void;
  takePhoto(): void;
  closePhoto(): void;
  /** Gives the keyboard back to the game. */
  focus(): void;
}
