import type { DecorationId } from '../data/types';
import type { EffectName } from '../engine/effects';
import type { Task } from './scoring';

/** What the HUD draws. The game sends a new one whenever something in it changes. */
export interface HudState {
  /** 0 to 100. */
  happy: number;
  /** Everything on the client's list, apart from the photo. */
  tasks: Task[];
  photoReady: boolean;
  /** The decoration you are about to place. Null most of the time. */
  holding: DecorationId | null;
  hint: string | null;
  /** The thing on the street you clicked, which can be moved, turned or deleted. */
  selected: { name: string; canTurn: boolean } | null;
  menuOpen: boolean;
  listOpen: boolean;
  soundOn: boolean;
  effects: EffectSwitches;
  photo: { src: string; title: string; earned: number } | null;
}

export interface TrayItem { id: DecorationId; name: string; icon?: string }

/** The client's speech bubble, sent every frame. `at` is null when they are behind you. */
export interface Bubble { text: string; at: [number, number] | null }

/** Where the selected thing is on screen, sent every frame. Null when nothing is selected or it is behind you. */
export type SelectionSpot = { top: [number, number]; bottom: [number, number] } | null;

/** Lighting effects that can be switched on and off. */
export type EffectSwitches = Record<EffectName, boolean>;

/** Everything the HUD may ask of the game. This is the only way they talk. */
export interface GameApi {
  readonly clientName: string;
  readonly tray: TrayItem[];
  readonly state: HudState;
  onState(listener: (s: HudState) => void): () => void;
  onBubble(listener: (b: Bubble) => void): () => void;
  onSelectionSpot(listener: (s: SelectionSpot) => void): () => void;
  /** Mouse down on a tray button: chooses it, or lets go of it if it was chosen. Letting go over the street places it. */
  pressTray(id: DecorationId, x: number, y: number): void;
  /** Tray button used from the keyboard: places it in front of you. */
  placeFromKeyboard(id: DecorationId): void;
  /** Changes your mind about placing. Something you were moving goes back where it was. */
  cancel(): void;
  moveSelected(): void;
  turnSelected(): void;
  deleteSelected(): void;
  openMenu(): void;
  closeMenu(): void;
  toggleList(): void;
  toggleSound(): void;
  setEffect(name: EffectName, on: boolean): void;
  clearStreet(): void;
  takePhoto(): void;
  closePhoto(): void;
  /** Gives the keyboard back to the game. */
  focus(): void;
}
