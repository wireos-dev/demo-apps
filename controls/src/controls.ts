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
  type App,
  Button,
  type Color,
  Column,
  type Font,
  HorizontalAlignment,
  Insets,
  Label,
  Row,
  Slider,
  type SliderStyle,
  Spacer,
  Stack,
  Toggle,
  type ToggleStyle,
  type Transition,
  type View,
  easing,
  element,
  hex,
  rgba,
  unreachable,
} from "viewwire";

const PANEL_WIDTH = 360;
const PADDING = 24;
const GAP = 18;
const CORNER_RADIUS = 24;
const SWATCH_HEIGHT = 120;
const NAME_WIDTH = 56;
const VALUE_WIDTH = 44;
const TEXT_COLOR = 0xe8ecf3;
const BUTTON_HEIGHT = 44;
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

const FONT: Font = { family: "sans-serif", size: 17 };

/** Text of a fixed width. */
function label(
  text: string,
  width: number,
  alignment: HorizontalAlignment,
): View<never> {
  return element(
    new Label(text, { font: FONT, alignment, color: hex(TEXT_COLOR) }),
    { sizing: { width, height: "fit" } },
  );
}

/** A row of the panel: a name, and what it controls. */
function row(children: View<Msg>): View<Msg> {
  return element<Msg>(new Row({ gap: 12, vertical: "center" }), {
    sizing: { width: "fill", height: "fit" },
    children,
  });
}

/** `value`, from 0 to 1, in percent. It is computed in single precision,
 * as the display reports the value. */
export function percent(value: number): string {
  return `${Math.round(Math.fround(Math.fround(value) * 100))}%`;
}

const SLIDER_TRACK = 0x3a4254;

const TOGGLE_STYLE: ToggleStyle = {
  off: hex(0x3a4254),
  on: hex(0x32d74b),
  knob: hex(0xffffff),
};

export class Controls implements App<Msg> {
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

  view(): View<Msg> {
    const swatch = element(new Stack(), {
      sizing: { width: "fill", height: SWATCH_HEIGHT },
      style: {
        backgroundColor: this.swatchColor(),
        cornerRadius: CORNER_RADIUS / 2,
      },
      animate: this.glide ? GLIDE : undefined,
    });
    const channels = CHANNELS.map(([channel, name, fill], index) => {
      const value = this.mixed[index] ?? 0;
      const style: SliderStyle = {
        track: hex(SLIDER_TRACK),
        fill: hex(fill),
        knob: hex(0xffffff),
      };
      const onChange = (value: number): Msg => {
        return { kind: "mix", channel, value };
      };
      return row([
        label(name, NAME_WIDTH, HorizontalAlignment.LEFT),
        // A drag moves the knob on the display, and the value the app
        // hears is the knob's, so only a value the app sets glides.
        element(new Slider(value, style, { onChange }), {
          sizing: { width: "fill", height: "fit" },
          animate: GLIDE,
        }),
        label(percent(value), VALUE_WIDTH, HorizontalAlignment.RIGHT),
      ]);
    });
    const invert = row([
      label("Invert", NAME_WIDTH, HorizontalAlignment.LEFT),
      new Spacer(),
      new Toggle(this.isInverted, TOGGLE_STYLE, {
        onChange: (inverted): Msg => ({ kind: "invert", inverted }),
      }),
    ]);
    const reset: View<Msg> = element(
      new Button(
        "Reset",
        {
          background: hex(0x2c3343),
          pressedBackground: hex(0x3a4254),
          text: hex(TEXT_COLOR),
        },
        { font: FONT, onTap: { kind: "reset" } },
      ),
      {
        sizing: { width: "fill", height: BUTTON_HEIGHT },
        style: { cornerRadius: BUTTON_HEIGHT / 4 },
      },
    );
    const panel: View<Msg> = element(
      new Column({ gap: GAP, padding: Insets.all(PADDING) }),
      {
        sizing: { width: PANEL_WIDTH, height: "fit" },
        style: {
          backgroundColor: hex(0x1a1f29),
          cornerRadius: CORNER_RADIUS,
        },
        children: [swatch, channels, invert, reset],
      },
    );
    return element(new Stack(), {
      style: { backgroundColor: hex(0x0e1116) },
      children: panel,
    });
  }
}
