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
const TEXT_COLOR = 0xe8ecf3;
/** The list's background, which the rows fade into at an edge. */
const LIST_COLOR = hex(0x1a1f29);
const ADD_WIDTH = 72;
const ADD_HEIGHT = 40;
/** How the rows slide, and how one comes and goes. */
export const SLIDE: Transition = { durationMs: 260, easing: easing.EASE_OUT };
/** How small a row is when it starts to grow in, and when it has shrunk
 * away. */
export const SMALL = 0.85;

/** What the list's buttons send. */
export type Msg =
  /** The row with this number was tapped: it goes. */
  | { readonly kind: "remove"; readonly row: number }
  /** A new row comes, at the top. */
  | { readonly kind: "add" }
  /** The list is scrolled to here. */
  | { readonly kind: "scrolled"; readonly position: ScrollPosition };

/** The color of row `index`: around the color wheel, once over the list.
 * It is computed in single precision, step by step, as in Rust, so that
 * every row has the color it had there. */
export function rowColor(index: number): Color {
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
  // Muted, so that white text stays readable.
  const mute = (c: number) => f(0.25 + f(f(0.45) * c));
  return rgba(mute(r), mute(g), mute(b), 1);
}

/** What the title says: which row went last, or what to do. */
export function titleText(removed: number | undefined): string {
  return removed === undefined
    ? "Tap a row to remove it"
    : `Removed row ${removed + 1}`;
}

const TITLE_FONT: Font = { size: 22, weight: 600 };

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
      default:
        unreachable(message);
    }
  }

  view(): View<Msg> {
    const title = element(
      new Label(titleText(this.gone), {
        font: TITLE_FONT,
        color: hex(TEXT_COLOR),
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
        background: rowColor(index % ROWS),
        pressedBackground: hex(0x2a3140),
        text: hex(0xffffff),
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
      color: LIST_COLOR,
      sizing: Sizing.FILL,
      style: {
        backgroundColor: LIST_COLOR,
        cornerRadius: CORNER_RADIUS,
        clipsChildren: true,
      },
    });

    const page: View<Msg> = element(
      new Column({ gap: 16, horizontal: "center", vertical: "start" }),
      {
        sizing: { width: PANEL_WIDTH, height: "fill" },
        children: [header, view],
      },
    );
    return element(new Stack({ padding: Insets.all(24) }), {
      style: { backgroundColor: hex(0x0e1116) },
      children: page,
    });
  }
}
