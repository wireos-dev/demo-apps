// An app of sliders that mix a color, and a toggle that inverts it, for
// trying the display's direct manipulation: each knob follows the finger
// on the display, while the swatch, which the app colors as it hears the
// values, follows a round trip later.
//
// It is written as a view of its state: the swatch and the percentages
// are computed from the color, so they cannot fall out of step with it.
// Reset sets the color itself, and the knobs glide back, since their
// views are animated.

import {
  type Color,
  type Transition,
  easing,
  rgba,
  unreachable,
} from "viewwire";

/** The color the controls start with, and go back to on Reset. */
export const START_COLOR: readonly [number, number, number] = [0.2, 0.6, 0.8];
/** How the knobs and the swatch move to a color the app sets. */
export const GLIDE: Transition = { durationMs: 400, easing: easing.EASE_OUT };

/** Which channel a slider sets. */
export type Channel = "red" | "green" | "blue";

/** Each channel with its name and the color of its slider, in the order
 * of the color's components. */
const CHANNELS: readonly (readonly [Channel, string, number])[] = [
  ["red", "Red", 0xff453a],
  ["green", "Green", 0x32d74b],
  ["blue", "Blue", 0x0a84ff],
];

/** What the controls send. */
export type Msg =
  /** A slider moved: its channel and its value, from 0 to 1. */
  | {
      readonly kind: "mix";
      readonly channel: Channel;
      readonly value: number;
    }
  /** The toggle flipped. */
  | { readonly kind: "invert"; readonly inverted: boolean }
  /** Reset was tapped. */
  | { readonly kind: "reset" };

/** `value`, from 0 to 1, in percent. It is computed in single precision,
 * as the display reports the value. */
export function percent(value: number): string {
  return `${Math.round(Math.fround(Math.fround(value) * 100))}%`;
}

export class Controls {
  /** Red, green, and blue, from 0 to 1. */
  private mixed: [number, number, number] = [...START_COLOR];
  private isInverted = false;
  /** Whether the last change came from the app, not from a drag, so
   * that the swatch glides to it rather than following the finger. */
  private glide = false;

  /** Red, green, and blue, from 0 to 1. */
  get color(): readonly [number, number, number] {
    return this.mixed;
  }

  get inverted(): boolean {
    return this.isInverted;
  }

  private swatchColor(): Color {
    // In single precision, as the protocol carries colors.
    const shown = (channel: number) =>
      this.isInverted ? Math.fround(1 - Math.fround(channel)) : channel;
    const [red, green, blue] = this.mixed;
    return rgba(shown(red), shown(green), shown(blue), 1);
  }

  update(message: Msg): void {
    this.glide = message.kind !== "mix";
    switch (message.kind) {
      case "mix": {
        const index = CHANNELS.findIndex(
          ([channel]) => channel === message.channel,
        );
        this.mixed[index] = message.value;
        break;
      }
      case "invert":
        this.isInverted = message.inverted;
        break;
      case "reset":
        this.mixed = [...START_COLOR];
        this.isInverted = false;
        break;
      default:
        unreachable(message);
    }
  }
}
