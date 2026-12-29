import type { Frame, Look, Part } from '../data/looks';
import type { FurnitureId } from '../data/furniture';
import type { PandaLook, PandaPart } from '../data/panda';
import type { DecorationId } from '../data/types';
import type { EffectName } from '../engine/effects';
import type { ThingId } from './aiming';
import type { PandaPictureRequest, PictureRequest } from './maker';
import type { Task } from './scoring';

/** Your panda. */
export interface PandaState {
  name: string;
  look: PandaLook;
  /** You have said hi. */
  met: boolean;
  /** It goes where you go. Otherwise it is at home. */
  out: boolean;
  asleep: boolean;
  /** You clicked it, so its buttons show. */
  picked: boolean;
}

/** What the HUD draws. The game sends a new one whenever something in it changes. */
export interface HudState {
  /** Walking around town, decorating a party, or in your own house. */
  place: 'town' | 'job' | 'home';
  /** What the button says when you are close to a person or a door in town. */
  near: string | null;
  /** Talking to someone. People say their lines in a speech bubble; `text` is for notes nobody says. */
  talk: { title: string; text: string | null; choices: string[] } | null;
  /** The screen is covered while you go in or out. */
  faded: boolean;
  /** 0 to 100. */
  happy: number;
  /** Everything on the client's list, apart from the photo. */
  tasks: Task[];
  photoReady: boolean;
  /** The thing you are about to place. Null most of the time. */
  holding: ThingId | null;
  hint: string | null;
  /** The thing you clicked, which can be moved, turned or deleted. */
  selected: { name: string; canTurn: boolean } | null;
  menuOpen: boolean;
  /** Making your character, or your panda. */
  making: 'you' | 'panda' | null;
  look: Look;
  panda: PandaState;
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
  /** Mouse down on a tray button: chooses it, or lets go of it if it was chosen. Letting go outside the tray places it. */
  pressTray(id: ThingId, x: number, y: number): void;
  /** Tray button used from the keyboard: places it in front of you. */
  placeFromKeyboard(id: ThingId): void;
  /** Changes your mind about placing. Something you were moving goes back where it was. */
  cancel(): void;
  moveSelected(): void;
  turnSelected(): void;
  deleteSelected(): void;
  /** Uses the person or door you are close to in town. */
  act(): void;
  /** Picks one of the things to say, counted from 0. */
  answer(n: number): void;
  /** Goes back out to town. What you decorated stays. */
  leave(): void;
  /** Asks for pictures of things for the house. They arrive one at a time, and asking again forgets the ones still waiting. */
  thingPictures(ids: FurnitureId[], done: (id: FurnitureId, src: string) => void): void;
  openMenu(): void;
  closeMenu(): void;
  toggleList(): void;
  openMaker(): void;
  closeMaker(): void;
  setLook(part: Part, id: string): void;
  surpriseLook(): void;
  /** Turns your character around, in radians. */
  spinLook(by: number): void;
  /** Points the camera at the part you are choosing. */
  frameLook(frame: Frame): void;
  /** Asks for pictures of looks. They arrive one at a time, and asking again forgets the ones still waiting. */
  pictures(batch: PictureRequest[], done: (key: string, src: string) => void): void;
  // The panda you clicked.
  cuddlePanda(): void;
  feedPanda(): void;
  /** Puts it to bed, or wakes it up. */
  napPanda(): void;
  /** Takes it along, or sends it home. */
  callPanda(come: boolean): void;
  changePanda(): void;
  setPanda(part: PandaPart, id: string): void;
  namePanda(name: string): void;
  surprisePanda(): void;
  pandaPictures(batch: PandaPictureRequest[], done: (key: string, src: string) => void): void;
  toggleSound(): void;
  /** The soft sound of pressing a button. */
  tap(): void;
  setEffect(name: EffectName, on: boolean): void;
  clearStreet(): void;
  takePhoto(): void;
  closePhoto(): void;
  /** Gives the keyboard back to the game. */
  focus(): void;
}
