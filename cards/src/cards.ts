// A 3D cards demo: a cover flow of cards under perspective, lit from the
// upper left and casting soft shadows. Tapping a side card brings it to
// the front; tapping the front card flips it over. Each card has two
// faces that hide their backs, so a flip shows the other face. Every
// other card is glass: its faces are translucent, so the cards behind
// show through.
//
// It is written as a view of its state: which card is in front, and
// which are flipped. Each card's transform animates to its place on the
// display, and the cards are keyed, since they are reordered back to
// front.

import {
  type App,
  Keyed,
  Label,
  type Light,
  HorizontalAlignment,
  Sizing,
  Stack,
  type Transform,
  type Transition,
  type View,
  easing,
  element,
  hex,
} from "viewwire";
import { CARD_COUNT, Card, type Msg, faces } from "./card.ts";

const PERSPECTIVE = 900;
/** Horizontal distance from the front card to its neighbors, and between
 * further cards. */
const FIRST_OFFSET = 210;
const NEXT_OFFSET = 70;
const SIDE_ANGLE = 55;
const SIDE_DEPTH = -220;
const FRONT_DEPTH = 40;
/** The height of the hint at the bottom, and its distance from the
 * bottom. */
const HINT_HEIGHT = 40;
const HINT_MARGIN = 20;
const BACKGROUND_COLOR = 0x2b3140;

export const MOVE: Transition = { durationMs: 600, easing: easing.EASE_OUT };

/** How much brighter than SDR white the highlight gets on HDR screens. */
export const HIGHLIGHT_BRIGHTNESS = 4;

/** Strong light from the left, in front of the stage, with little
 * ambient light: cards turned toward it are almost fully lit, cards
 * turned away fall into shade. The strengths keep every factor at or
 * below 1, so no color channel is clipped. The tight highlight flashes
 * across a card as it turns through the angle that reflects the light
 * toward the eye: when a card comes forward from the right, or the back
 * of a flipped card settles. On HDR screens it flashes brighter than
 * white. */
const LIGHT: Light = {
  direction: [-1, -0.2, 1.4],
  diffuse: 0.8,
  ambient: 0.25,
  specular: 0.6,
  shininess: 40,
  highlightBrightness: HIGHLIGHT_BRIGHTNESS,
};

export class Cards implements App<Msg> {
  /** The card in front. */
  private front = Math.floor(CARD_COUNT / 2);
  /** Which cards show their backs. */
  private readonly flipped = new Set<number>();

  /** The card in front. */
  get selected(): number {
    return this.front;
  }

  /** Whether card `index` shows its back. */
  isFlipped(index: number): boolean {
    return this.flipped.has(index);
  }

  update({ index }: Msg): void {
    if (index !== this.front) {
      this.front = index;
    } else if (!this.flipped.delete(index)) {
      this.flipped.add(index);
    }
  }

  /** Where card `index` goes when card `selected` is in front. */
  private transform(index: number): Transform {
    const offset = index - this.front;
    const distance = Math.abs(offset);
    const flip = this.flipped.has(index) ? 180 : 0;
    if (distance === 0) {
      return { translate: [0, 0, FRONT_DEPTH], rotateY: flip };
    }
    const x = Math.sign(offset) * (FIRST_OFFSET + (distance - 1) * NEXT_OFFSET);
    // Side cards turn toward the middle: the edge nearer the front card
    // recedes.
    const angle = -Math.sign(offset) * SIDE_ANGLE;
    return { translate: [x, 0, SIDE_DEPTH], rotateY: angle + flip };
  }

  /** Card `index`: its two faces, back to back, turned and moved to its
   * place, with an animation when it changes. */
  private card(index: number): View<Msg> {
    return element(new Card(index), {
      style: { transform: this.transform(index) },
      animate: MOVE,
      children: faces(index),
    });
  }

  view(): View<Msg> {
    // Layers are drawn in tree order, so the cards go back to front.
    const order = Array.from({ length: CARD_COUNT }, (_, index) => index);
    const distance = (index: number) => Math.abs(index - this.front);
    order.sort((a, b) => distance(b) - distance(a));
    const cards = new Keyed<Msg>(
      order.map((index) => [index, this.card(index)]),
    );
    const stage: View<Msg> = element(new Stack(), {
      sizing: Sizing.FILL,
      style: { childPerspective: PERSPECTIVE, childLight: LIGHT },
      children: cards,
    });

    const hint = element(
      new Label(
        "Tap a card to bring it forward. Tap the front card to flip it.",
        {
          font: { family: "sans-serif", size: 16 },
          alignment: HorizontalAlignment.CENTER,
          color: hex(0x8a94a6),
        },
      ),
      { sizing: { width: "fill", height: HINT_HEIGHT } },
    );
    // As tall as the hint and its margin only, so that it does not cover
    // the cards and catch their presses.
    const footer = element(
      new Stack({
        padding: { left: 0, top: 0, right: 0, bottom: HINT_MARGIN },
      }),
      { sizing: { width: "fill", height: "fit" }, children: hint },
    );

    // The footer goes to the bottom; the stage fills the background.
    return element(new Stack({ horizontal: "center", vertical: "end" }), {
      sizing: Sizing.FILL,
      style: { backgroundColor: hex(BACKGROUND_COLOR) },
      children: [stage, footer],
    });
  }
}
