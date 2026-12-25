// A card of the cover flow: a widget that lays its two faces over each
// other, back to back, and says when it is tapped.

import {
  type Color,
  Constraints,
  type EventCx,
  HorizontalAlignment,
  Label,
  type LayoutCx,
  Press,
  type Response,
  type Shadow,
  type Size,
  Sizing,
  type Style,
  type View,
  type WidgetMut,
  type WidgetPointer,
  type WidgetView,
  element,
  hex,
  rgba,
  shadow,
  size,
} from "viewwire";

export const CARD_COUNT = 7;
const CARD_WIDTH = 200;
const CARD_HEIGHT = 280;
const CARD_CORNER_RADIUS = 18;

export const FRONT_COLORS: readonly number[] = [
  0xe4572e, 0xf3a712, 0x29335c, 0x669bbc, 0x2a9d8f, 0x8e5572, 0x3d5a80,
];
const BACK_COLOR = 0xf1f3f5;
const BACK_TEXT_COLOR = 0x343a40;
/** Opacity of the background of a glass card's faces; its text stays
 * opaque. */
export const GLASS_ALPHA = 0.45;

/** What the cards' widgets send. */
export type Msg =
  /** Card `index` was tapped. */
  { readonly kind: "tap"; readonly index: number };

/** Whether card `index` is glass. The front card at the start is one. */
function isGlass(index: number): boolean {
  return index % 2 === 1;
}

/** `color` with the alpha of a glass card if card `index` is glass. */
function cardColor(index: number, color: number): Color {
  return isGlass(index) ? { ...hex(color), alpha: GLASS_ALPHA } : hex(color);
}

/** A soft shadow below each face, in the face's own plane. */
const SHADOW: Shadow = shadow(rgba(0, 0, 0, 0.6), 0, 24, 48);

/** A card: two faces, back to back, that it lays over each other. It
 * sends a tap when tapped. The cover flow turns and moves it with its
 * transform, which layout ignores. */
export class Card implements WidgetView<Msg> {
  index: number;
  private readonly press = new Press();

  constructor(index: number) {
    this.index = index;
  }

  measure(cx: LayoutCx): Size {
    const card = size(CARD_WIDTH, CARD_HEIGHT);
    for (const face of cx.children) {
      cx.measure(face, Constraints.tight(card));
    }
    return card;
  }

  place(cx: LayoutCx): void {
    for (const face of cx.children) {
      cx.place(face, 0, 0);
    }
  }

  pointer(cx: EventCx<Msg>, event: WidgetPointer): Response {
    const change = this.press.pointer(event);
    if (change?.kind === "pressed") {
      return "capture";
    }
    if (change?.kind === "released") {
      if (change.tapped) {
        cx.send({ kind: "tap", index: this.index });
      }
      return "handled";
    }
    return this.press.isPressed ? "handled" : "ignored";
  }

  makeWidget(): Card {
    return new Card(this.index);
  }

  reconcileWidget(_previous: Card, widget: WidgetMut<Card>): void {
    widget.widget.index = this.index;
  }
}

/** A face of a card: text on a rounded background, whose back is
 * hidden. */
function face(
  background: Color,
  text: string,
  textColor: Color,
  fontSize: number,
  style: Style,
): View<never> {
  const label = new Label(text, {
    font: { family: "sans-serif", size: fontSize, weight: 700 },
    alignment: HorizontalAlignment.CENTER,
    color: textColor,
  });
  return element(label, {
    sizing: Sizing.FILL,
    style: {
      ...style,
      backgroundColor: background,
      cornerRadius: CARD_CORNER_RADIUS,
      shadow: SHADOW,
      backfaceVisible: false,
    },
  });
}

/** The two faces of card `index`, back to back: its number in its color
 * on the front, and its name on the back. */
export function faces(index: number): View<never> {
  const front = face(
    cardColor(index, FRONT_COLORS[index] ?? 0),
    String(index + 1),
    hex(0xffffff),
    96,
    {},
  );
  const back = face(
    cardColor(index, BACK_COLOR),
    `Card ${index + 1}`,
    hex(BACK_TEXT_COLOR),
    32,
    // Turned half a turn so that it shows when the card is flipped.
    { transform: { rotateY: 180 } },
  );
  return [front, back];
}
