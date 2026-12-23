import type { Localized, Paint } from "./content";
import { sceneData } from "./scene-data";

// EDDFA's rooms (ASSET-PROVENANCE.md, 22 December 2026). Each one is a single photo in which the radiator, EDDFA's exact one,
// exists in every colour it is sold in: `scene-eden-80-soleil-noir`, `scene-eden-80-soleil-blanc`. The wall, the light and the
// shadows are the same in both, to the pixel.
/** `plane`: nine numbers that send a point of the picture (0 to 1 from its top left corner) to the radiator's own centimetres,
 *  across from its middle and down from its top. `inner`: from the middle to an upright. `box`: the part of the picture that
 *  changes with the colour. */
export type Scene = { plane: number[]; inner: number; height: number; box: [number, number, number, number]; paints: Paint[] };
export const scenes: Record<string, Scene> = sceneData;

const parts = /^\/eddfa\/([a-z0-9-]+?)-(blanc|noir|rose|turquoise)(\.optimized)?\.webp$/;
/** The room of a picture, and the colour its radiator has there; null for every other picture. */
export function sceneOf(src: string | undefined) {
  const found = src ? parts.exec(src) : null;
  return found && scenes[found[1]] ? { name: found[1], paint: found[2] as Paint, scene: scenes[found[1]] } : null;
}
export const scenePhoto = (name: string, paint: Paint) => `/eddfa/${name}-${paint}.webp`;
/** The same photo with the radiator in another colour, when it is sold in it. */
export function inPaint<T extends string | undefined>(src: T, paint: Paint | null | undefined): T | string {
  const room = sceneOf(src);
  return room && paint && room.scene.paints.includes(paint) ? scenePhoto(room.name, paint) : src;
}
/** The colour a picture shows (EDDFA's own studio photos carry it in their name too). */
export const paintIn = (src: string) => (/-(blanc|noir|rose|turquoise)(?=[-.])/.exec(src)?.[1] ?? null) as Paint | null;
/** A photo's title once its radiator is painted: « EDEN 100 blanc » becomes « EDEN 100 noir ». */
const words: Record<Paint, Localized> = { blanc: { fr: "blanc", ar: "الأبيض", en: "White" }, noir: { fr: "noir", ar: "الأسود", en: "Black" }, rose: { fr: "rose", ar: "الوردي", en: "Pink" }, turquoise: { fr: "turquoise", ar: "التركوازي", en: "Turquoise" } };
export function titleIn(title: string, src: string, paint: Paint | null | undefined, locale: keyof Localized) {
  const room = sceneOf(src);
  return room && paint && room.scene.paints.includes(paint) ? title.replace(words[room.paint][locale], words[paint][locale]) : title;
}
/** An article's photos in one colour: its rooms repainted, then EDDFA's own photos of that colour and those of the details. */
export const photosIn = (gallery: string[], paint: Paint | null) => paint ? gallery.filter(src => sceneOf(src) || (paintIn(src) ?? paint) === paint).map(src => inPaint(src, paint)) : gallery;
