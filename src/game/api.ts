import type { Trick } from '../data/skateMoves';
import type { Frame, Look, Part } from '../data/looks';
import type { BookId } from '../data/books';
import type { ColorId } from '../data/colors';
import type { FurnitureId } from '../data/furniture';
import type { PandaLook, PandaPart } from '../data/panda';
import type { ProductId } from '../data/clothes';
import type { DriveStep } from '../data/zamboni';
import type { TowerDesign } from '../data/towerLights';
import type { WareId } from '../data/wares';
import type { DecorationId, WorldId } from '../data/types';
import type { AnimalHome, AnimalId } from '../data/zoo';
import type { EffectName } from '../engine/effects';
import type { ThingId } from './aiming';
import type { PandaPictureRequest, PictureRequest } from './maker';
import type { HomeId } from './save';
import type { Task } from './scoring';
import type { SleepStep } from './sleep';

/** What she can do on the ice. */
export type { Trick };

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

/** Something for the house, in the color she chose for it. */
export interface Used { id: FurnitureId; color?: ColorId }
/** A picture of it. The big one is for looking at it up close in the store. */
export interface Picture extends Used { big?: true }
/** One picture has one key, for each thing in each color. */
export const pictureKey = ({ id, color, big }: Picture): string => `${id}/${color ?? ''}${big ? '/big' : ''}`;

/** One picture in a book has one key. */
export const pageKey = (book: BookId, page: number): string => `${book}/${page}`;

/** What the HUD draws. The game sends a new one whenever something in it changes. */
export interface HudState {
  /** Walking around town, decorating a party, at home, in a shop, at the zoo, in the office building, on the bus to the other world, walking around New York, in the fashion house, or in the library. */
  place: 'town' | 'job' | 'home' | 'shop' | 'zoo' | 'office' | 'bus' | 'city' | 'fashion' | 'library';
  /** Which of her homes she is in, or was in last. */
  home: HomeId;
  /** What she has to spend. She earns it at parties. */
  money: number;
  /** What she has bought. */
  owned: readonly WareId[];
  /** The shop she is in: what it sells, whether she sees all of it at once, and what she is looking at up close. */
  shop: { name: string; keeper: string; sells: WareId[]; browsing: boolean; looking: WareId | null } | null;
  /** The office building: who owns it, her theme and everything she can use for it, whether she is in her own office now, and the name on her door. `naming` is while she types that. */
  office: { boss: string; theme: string | null; things: Used[]; decorating: boolean; naming: boolean; owner: string } | null;
  /** The picture she is drawing. `src` is what was on the paper before. */
  drawing: { src: string | null } | null;
  /** The library books she has at home. */
  borrowed: readonly BookId[];
  /** Choosing a book: which ones she sees, `null` for none when she went straight to one book, and the one she looks at up close. */
  shelf: { of: 'all' | 'mine' | null; looking: BookId | null } | null;
  /** The book that is open, and how far she is. After the last page comes the end, so `page` can be as high as the number of pages. */
  reading: { book: BookId; page: number } | null;
  /** The pictures in the books that are made already. The keys come from `pageKey`. */
  bookPictures: Readonly<Record<string, string>>;
  /** The animal she is reading about. */
  animal: AnimalId | null;
  /** What the button says when you are close to a person or a door in town, or to an animal in the zoo. */
  near: string | null;
  /** The second button, at a place where she can do two things. It only shows together with the first one. */
  nearAlso: string | null;
  /** Talking to someone. They say their lines in a speech bubble. */
  talk: { title: string; choices: string[] } | null;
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
  /** The thing you clicked, which can be moved, turned or deleted, and sometimes get another color. */
  selected: { name: string; canTurn: boolean; canPaint: boolean; /** It has paper to draw on. */ canDraw: boolean; /** It is a bed she can sleep in. */ canSleep: boolean; /** The library book it is, which she can read. */ book: BookId | null; /** It is food or a drink, or the empty plate or glass of it. */ food: 'eat' | 'drink' | 'gone' | null; color: ColorId | null } | null;
  /** The big picker is open. */
  picking: boolean;
  /** The things in the bar in your house: the last ones you used. */
  used: Used[];
  menuOpen: boolean;
  /** Making your character, or your panda. */
  making: 'you' | 'panda' | null;
  look: Look;
  panda: PandaState;
  listOpen: boolean;
  /** The map is unfolded: which world it shows, where she is there, and which way she faces, in radians, with 0 facing south. */
  map: { world: WorldId; at: [number, number]; facing: number } | null;
  /** How the lights on the tower are while she is choosing them. */
  lights: TowerDesign | null;
  /** Whether it is night in New York. Null until she has lit the tower, because before that she can't choose. */
  night: boolean | null;
  /** In the fashion house: talking to the designer, dressing the models or watching the show, what it is about, and what everybody wears. `model` is the one she is dressing. */
  fashion: { step: 'talk' | 'dress' | 'show'; theme: string; model: number; models: { name: string; look: Look }[] } | null;
  /** She is on the ice. */
  skating: boolean;
  /** She drives the Zamboni: what she has to do now, and how much of the ice is clean, from 0 to 100. */
  driving: { step: DriveStep; clean: number } | null;
  /** She is in bed: what she is doing, and how many seconds that takes. */
  sleeping: { step: SleepStep; seconds: number } | null;
  /** What she is eating or drinking right now. */
  eating: { name: string; drink: boolean } | null;
  soundOn: boolean;
  effects: EffectSwitches;
  /** `earned` is 0 when she was already paid for this party or office. */
  photo: { src: string; title: string; of: 'party' | 'office' | 'show'; earned: number } | null;
}

export interface TrayItem { id: DecorationId; name: string; icon?: string }

/** The client's speech bubble, sent every frame. `at` is null when they are behind you. */
export interface Bubble { text: string; at: [number, number] | null }

/** Where the selected thing is on screen, sent every frame. Null when nothing is selected or it is behind you. */
export type SelectionSpot = { top: [number, number]; bottom: [number, number] } | null;

/** Lighting effects that can be switched on and off. */
export type EffectSwitches = Record<EffectName, boolean>;

/** What drawing has cost, added up over every frame so far. Take it twice and divide by the frames in between for an average. */
export interface DrawCost { frames: number; /** Draw calls and triangles, with every pass and the shadows. */ calls: number; triangles: number; /** Milliseconds of work on the processor, for the game and the drawing together. */ cpu: number }

/** Everything the HUD may ask of the game. This is the only way they talk. */
export interface GameApi {
  readonly clientName: string;
  readonly tray: TrayItem[];
  readonly state: HudState;
  /** For the counters on the ?look panel. */
  readonly cost: Readonly<DrawCost>;
  onState(listener: (s: HudState) => void): () => void;
  onBubble(listener: (b: Bubble) => void): () => void;
  onSelectionSpot(listener: (s: SelectionSpot) => void): () => void;
  /** Mouse down on a tray button: chooses it, or lets go of it if it was chosen. Letting go outside the tray places it. */
  pressTray(id: ThingId, x: number, y: number, color?: ColorId): void;
  /** Tray button used from the keyboard: places it in front of you. */
  placeFromKeyboard(id: ThingId, color?: ColorId): void;
  /** The big picker, with everything for the house. */
  openPicker(): void;
  closePicker(): void;
  /** Closes the picker with this in your hands. It shows where the mouse is. */
  pickThing(thing: Used, x: number, y: number): void;
  /** Changes your mind about placing. Something you were moving goes back where it was. */
  cancel(): void;
  moveSelected(): void;
  turnSelected(): void;
  deleteSelected(): void;
  /** Null gives it back its own color. */
  paintSelected(color: ColorId | null): void;
  /** Opens the paper she has selected, to draw on it. */
  draw(): void;
  /** Puts away the pencils. Null leaves the paper the way it was. */
  endDrawing(src: string | null): void;
  /** Goes to sleep in the bed she has selected. About 10 seconds later it is morning. */
  sleep(): void;
  /** Eats or drinks some of what she has selected. */
  eat(): void;
  /** Makes the night shorter. It is morning anyway. */
  wakeUp(): void;
  /** What it says on the door of her office. Null if she changed her mind. */
  nameOffice(name: string | null): void;
  /** Uses the person or door you are close to in town. */
  act(): void;
  /** The second button. */
  actAlso(): void;
  /** Picks one of the things to say, counted from 0. */
  answer(n: number): void;
  /** In a shop: shows everything it sells, or closes that again. */
  browse(open: boolean): void;
  /** Looks at one thing up close, or puts it back. */
  lookAt(id: WareId | null): void;
  /** Pays for it with her money. Nothing happens if she doesn't have enough. */
  buy(id: WareId): void;
  /** Puts on something she bought, or takes it off. */
  putOn(id: ProductId, on: boolean): void;
  /** Shows all the books in the library, or only the ones she has borrowed. Null puts them away. */
  showBooks(of: 'all' | 'mine' | null): void;
  /** Looks at one book up close, or puts it back. */
  lookAtBook(id: BookId | null): void;
  /** Takes it home. She can have three, and it never costs anything. */
  borrowBook(id: BookId): void;
  /** Gives it back. That only works in the library. */
  returnBook(id: BookId): void;
  /** Opens a book where she was the last time. */
  readBook(id: BookId): void;
  /** Goes to this page. */
  turnTo(page: number): void;
  closeBook(): void;
  /** The animals in the zoo, with their facts. */
  readonly animals: readonly AnimalHome[];
  /** Opens the card with facts about an animal, or closes it. */
  lookAtAnimal(id: AnimalId | null): void;
  animalPicture(id: AnimalId, done: (src: string) => void): void;
  /** Goes back out: to New York from the penthouse, and to Happy Town from anywhere else. What you decorated stays. */
  leave(): void;
  /** Asks for pictures of things for the house. They arrive one at a time, and asking again forgets the ones still waiting. */
  thingPictures(things: Picture[], done: (key: string, src: string) => void): void;
  /** Unfolds the map, if she has one and is outside. */
  openMap(): void;
  closeMap(): void;
  /** Goes straight to one of the spots on the map, by its name. */
  travel(name: string): void;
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
  /** Changes the lights on the tower. */
  setLights(change: Partial<TowerDesign>): void;
  surpriseLights(): void;
  /** Lights the tower like this, or leaves it the way it was. */
  endLights(keep: boolean): void;
  /** Night or day in New York. */
  setNight(on: boolean): void;
  /** On the ice. */
  trick(is: Trick): void;
  /** The ice from above, while she drives. 0 is not ice, 1 is dirty and 2 is clean, row after row. Where things are goes from 0 to 1, across and down. */
  readonly ice: { cells: Uint8Array; wide: number; deep: number; at: [number, number]; facing: number; home: [number, number]; /** The closest dirty spot, once there are only a few left. */ last: [number, number] | null } | null;
  /** She gets off the Zamboni after her work, or goes right on to skate. */
  endDrive(skate: boolean): void;
  /** In the fashion house: which model she dresses, what that one wears, what the camera looks at, and starting the show once every wish is granted. */
  pickModel(n: number): void;
  dressModel(part: Part, id: string): void;
  frameModel(frame: Frame): void;
  startShow(): void;
  toggleSound(): void;
  /** The soft sound of pressing a button. */
  tap(): void;
  setEffect(name: EffectName, on: boolean): void;
  /** Whether this is the new look, and not the one from before. It is chosen in the address, because every model is made for one look. */
  readonly rich: boolean;
  clearStreet(): void;
  takePhoto(): void;
  closePhoto(): void;
  /** Gives the keyboard back to the game. */
  focus(): void;
}
