// A long list of rows in a scroll view, for trying scrolling on the
// display: a drag, a fling, and the wheel scroll the rows at once,
// without waiting for the app, and a tap on a row still reaches its
// button.
//
// A tap removes the row, and Add puts a new one at the top, for trying
// animated layout: the column that holds the rows slides them to their
// new places, and lets a row grow in and shrink away.
//
// It is written as a view of its state, the rows it has. Where the list
// is scrolled is the scroll view's, so a change to the rows leaves the
// others where they are; the scroll view tells the app where that is,
// and the rows fade at each edge beyond which there are more.
//
// A switch under the list gives it a light look in place of the dark
// one, to see how the fades, which are of the list's background, look
// over each.

import {
  type App,
  Button,
  type ButtonStyle,
  type Color,
  Column,
  type Commands,
  type Font,
  Insets,
  Keyed,
  Label,
  Row,
  ScrollId,
  type ScrollPosition,
  ScrollView,
  Sizing,
  Stack,
  type Style,
  Toggle,
  type Transition,
  type View,
  easing,
  element,
  hex,
  rgba,
  scrollFades,
  unreachable,
} from "viewwire";

/** How many rows the list starts with. */
export const ROWS = 60;
const PANEL_WIDTH = 360;
export const ROW_HEIGHT = 56;
export const GAP = 8;
const PADDING = 16;
const CORNER_RADIUS = 24;
const ADD_WIDTH = 72;
const ADD_HEIGHT = 40;
/** How the rows slide, and how one comes and goes. */
export const SLIDE: Transition = { durationMs: 260, easing: easing.EASE_OUT };
/** How small a row is when it starts to grow in, and when it has shrunk
 * away. */
export const SMALL = 0.85;

/** The colors of a look, light or dark. */
export interface Look {
  /** Behind the list. */
  readonly page: number;
  /** The list's background, which the rows fade into at an edge. */
  readonly list: number;
  readonly text: number;
  /** A row's text. */
  readonly rowText: number;
  /** A row while it is pressed. */
  readonly pressed: number;
  /** The switch's track while it is off. */
  readonly off: number;
  /** How light the rows' colors are, from 0 to 1, and how much of the
   * color wheel's they keep. */
  readonly rowBase: number;
  readonly rowChroma: number;
}

/** The look the List starts with: muted rows, under white text. */
export const DARK: Look = {
  page: 0x0e1116,
  list: 0x1a1f29,
  text: 0xe8ecf3,
  rowText: 0xffffff,
  pressed: 0x2a3140,
  off: 0x3a4254,
  rowBase: 0.25,
  rowChroma: 0.45,
};

/** The light look: pale rows, under dark text. */
export const LIGHT: Look = {
  page: 0xe9ecf1,
  list: 0xffffff,
  text: 0x1c2230,
  rowText: 0x1c2230,
  pressed: 0xc9ced8,
  off: 0xc9ced8,
  rowBase: 0.72,
  rowChroma: 0.22,
};

/** What the switch under the list says. */
export const LIGHT_LABEL = "Light background";

/** What the list's buttons send. */
export type Msg =
  /** The row with this number was tapped: it goes. */
  | { readonly kind: "remove"; readonly row: number }
  /** A new row comes, at the top. */
  | { readonly kind: "add" }
  /** The list is scrolled to here. */
  | { readonly kind: "scrolled"; readonly position: ScrollPosition }
  /** The switch was turned: the light look, or the dark one. */
  | { readonly kind: "light"; readonly light: boolean };

/** The color of row `index` in `look`: around the color wheel, once over
 * the list. It is computed in single precision, step by step, as in
 * Rust, so that every row has the color it had there. */
export function rowColor(index: number, look: Look = DARK): Color {
  const f = Math.fround;
  const hue = f(f(index / ROWS) * 6);
  const x = f(1 - Math.abs(f((hue % 2) - 1)));
  const sector: readonly (readonly [number, number, number])[] = [
    [1, x, 0],
    [x, 1, 0],
    [0, 1, x],
    [0, x, 1],
    [x, 0, 1],
  ];
  const [r, g, b] = sector[Math.trunc(hue)] ?? [1, 0, x];
  // Muted, so that the rows' text stays readable.
  const mute = (c: number) => f(f(look.rowBase) + f(f(look.rowChroma) * c));
  return rgba(mute(r), mute(g), mute(b), 1);
}

/** What the title says: which row went last, or what to do. */
export function titleText(removed: number | undefined): string {
  return removed === undefined
    ? "Tap a row to remove it"
    : `Removed row ${removed + 1}`;
}

const TITLE_FONT: Font = { size: 22, weight: 600 };

/** The switch's colors in `look`. */
function switchStyle(look: Look) {
  return { off: hex(look.off), on: hex(0x2f6fed), knob: hex(0xffffff) };
}

const ADD_STYLE: ButtonStyle = {
  background: hex(0x2f6fed),
  pressedBackground: hex(0x1f4fb5),
  text: hex(0xffffff),
};

/** A row as it starts to grow in, and as it has shrunk away. */
const SMALL_STYLE: Style = {
  opacity: 0,
  transform: { scale: [SMALL, SMALL] },
};

export class List implements App<Msg> {
  /** The numbers of the rows, from the top. A number is never used
   * again, so it is the row's key. */
  private numbers = Array.from({ length: ROWS }, (_, index) => index);
  /** The number of the next row that is added. */
  private next = ROWS;
  /** The row removed last. */
  private gone: number | undefined;
  /** Names the scroll view, to scroll it back to the top. */
  private readonly scroll = ScrollId.create();
  /** Where the list is scrolled, once the scroll view has said. */
  private scrolled: ScrollPosition | undefined;
  /** Whether the list has the light look. */
  private isLight = false;

  /** The look the list has. */
  get look(): Look {
    return this.isLight ? LIGHT : DARK;
  }

  /** The numbers of the rows, from the top. */
  get rows(): readonly number[] {
    return this.numbers;
  }

  /** The row removed last. */
  get removed(): number | undefined {
    return this.gone;
  }

  /** Where the list is scrolled, once the scroll view has said. */
  get position(): ScrollPosition | undefined {
    return this.scrolled;
  }

  update(message: Msg, commands: Commands<Msg>): void {
    switch (message.kind) {
      case "remove":
        this.numbers = this.numbers.filter((other) => other !== message.row);
        this.gone = message.row;
        break;
      case "add":
        this.numbers.unshift(this.next);
        this.next += 1;
        // The new row is at the top: show it.
        commands.glideTo(this.scroll, 0, SLIDE);
        break;
      case "scrolled":
        this.scrolled = message.position;
        break;
      case "light":
        this.isLight = message.light;
        break;
      default:
        unreachable(message);
    }
  }

  view(): View<Msg> {
    const look = this.look;
    const title = element(
      new Label(titleText(this.gone), {
        font: TITLE_FONT,
        color: hex(look.text),
      }),
      { sizing: { width: "fill", height: "fit" } },
    );
    const add = element<Msg>(
      new Button("Add", ADD_STYLE, { onTap: { kind: "add" } }),
      { sizing: Sizing.fixed(ADD_WIDTH, ADD_HEIGHT) },
    );
    const header: View<Msg> = element(new Row({ gap: GAP }), {
      sizing: { width: "fill", height: "fit" },
      children: [title, add],
    });

    const buttons = this.numbers.map((index): [number, View<Msg>] => {
      const style: ButtonStyle = {
        // The colors go around again for the rows added later.
        background: rowColor(index % ROWS, look),
        pressedBackground: hex(look.pressed),
        text: hex(look.rowText),
      };
      const button = new Button<Msg>(`Row ${index + 1}`, style, {
        onTap: { kind: "remove", row: index },
      });
      const sizing: Sizing = { width: "fill", height: ROW_HEIGHT };
      return [index, element<Msg>(button, { sizing })];
    });
    // The column owns its rows' frames: it slides them when one comes
    // or goes, and the rows have keys, so each keeps its widget.
    const rows: View<Msg> = element(
      new Column({ gap: GAP, padding: Insets.all(PADDING) }),
      {
        sizing: { width: "fill", height: "fit" },
        animate: SLIDE,
        itemsEnterFrom: SMALL_STYLE,
        itemsExitTo: SMALL_STYLE,
        children: new Keyed(buttons),
      },
    );
    const scroll: View<Msg> = element(
      new ScrollView<Msg>("vertical", {
        id: this.scroll,
        onScroll: (position) => ({ kind: "scrolled", position }),
      }),
      { sizing: Sizing.FILL, children: rows },
    );
    // The fades are clipped to the list's rounded corners.
    const view = scrollFades(scroll, this.scrolled, {
      color: hex(look.list),
      sizing: Sizing.FILL,
      style: {
        backgroundColor: hex(look.list),
        cornerRadius: CORNER_RADIUS,
        clipsChildren: true,
      },
    });

    const page: View<Msg> = element(
      new Column({ gap: 16, horizontal: "center", vertical: "start" }),
      {
        sizing: { width: PANEL_WIDTH, height: "fill" },
        children: [header, view, this.lightSwitch(look)],
      },
    );
    return element(new Stack({ padding: Insets.all(24) }), {
      style: { backgroundColor: hex(look.page) },
      children: page,
    });
  }

  /** The row under the list with the switch to the light look. */
  private lightSwitch(look: Look): View<Msg> {
    const label = element(new Label(LIGHT_LABEL, { color: hex(look.text) }), {
      sizing: { width: "fill", height: "fit" },
    });
    const toggle = new Toggle<Msg>(this.isLight, switchStyle(look), {
      onChange: (light): Msg => ({ kind: "light", light }),
    });
    return element(new Row({ gap: GAP, vertical: "center" }), {
      sizing: { width: "fill", height: "fit" },
      children: [label, toggle],
    });
  }
}
