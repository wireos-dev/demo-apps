import { expect, test } from "bun:test";
import { Commands, Session } from "viewwire";
import { Bench } from "viewwire/testing";
import {
  GAP,
  List,
  type Msg,
  ROWS,
  ROW_HEIGHT,
  SLIDE,
  SMALL,
  rowColor,
  titleText,
} from "../src/list.ts";

test("the rows' colors go once around the color wheel", () => {
  const channels = (index: number) => {
    const { red, green, blue } = rowColor(index);
    return [red, green, blue].map((channel) => Math.round(channel * 100));
  };
  expect(channels(0)).toEqual([70, 25, 25]);
  expect(channels(ROWS / 3)).toEqual([25, 70, 25]);
  expect(channels((2 * ROWS) / 3)).toEqual([25, 25, 70]);
  expect(channels(ROWS - 1)[0]).toBe(70);
  // In single precision, as in Rust.
  expect(rowColor(1).green).toBe(Math.fround(rowColor(1).green));
});

test("the title says which row went last", () => {
  expect(titleText(undefined)).toBe("Tap a row to remove it");
  expect(titleText(3)).toBe("Removed row 4");
});

test("messages remove a row and add one at the top", () => {
  const app = new List();
  const commands = new Commands<Msg>();
  app.update({ kind: "remove", row: 2 }, commands);
  expect(app.rows.slice(0, 3)).toEqual([0, 1, 3]);
  expect(app.removed).toBe(2);
  app.update({ kind: "add" }, commands);
  app.update({ kind: "add" }, commands);
  expect(app.rows.slice(0, 3)).toEqual([ROWS + 1, ROWS, 0]);
});

test("runs in a session", () => {
  const session = new Session(new List());
  session.start();
  expect(session.takeMessage()?.length).toBeGreaterThan(0);
});

/** The list on the display's real scene, and the middle of its first
 * row. */
function list(): [List, Bench, number, number] {
  const app = new List();
  const bench = new Bench(app);
  const [x, y, width, height] = bench.rectOf("Row 1");
  return [app, bench, x + width / 2, y + height / 2];
}

type Event = readonly [
  phase: "down" | "move" | "up",
  x: number,
  y: number,
  now: number,
];

/** Puts the pointer at each event's point at its time. */
function pointer(bench: Bench, events: readonly Event[]): void {
  for (const [phase, x, y, now] of events) {
    bench.now = now;
    bench.pointer(phase, x, y);
  }
}

/** What the title shows: the first text drawn. */
function title(bench: Bench): string | undefined {
  return bench.texts()[0];
}

/** Where the middle of the row with this text is drawn at `now`. */
function middleOf(bench: Bench, text: string, now: number): number {
  bench.now = now;
  const [, y, , height] = bench.rectOf(text);
  return y + height / 2;
}

test("a tap removes a row and a drag scrolls", () => {
  const [app, bench, x, y] = list();
  pointer(bench, [
    ["down", x, y, 0],
    ["up", x, y, 10],
  ]);
  expect(title(bench)).toBe("Removed row 1");
  expect(app.rows).toHaveLength(ROWS - 1);
  expect(app.rows[0]).toBe(1);

  // Dragging up by two rows, then holding still, scrolls by as much
  // and removes nothing.
  const rows = 2 * (ROW_HEIGHT + GAP);
  pointer(bench, [
    ["down", x, y + rows, 100],
    ["move", x, y + rows / 2, 110],
    ["move", x, y, 120],
    ["up", x, y, 600],
  ]);
  expect(title(bench)).toBe("Removed row 1");
  // The third of the rows that are left, row 4, is where the first was.
  expect(middleOf(bench, "Row 4", 600)).toBeCloseTo(y, 3);
  pointer(bench, [
    ["down", x, y, 700],
    ["up", x, y, 710],
  ]);
  expect(title(bench)).toBe("Removed row 4");
  // Removing it left the list scrolled as it was: row 5 takes its place.
  expect(middleOf(bench, "Row 5", 710 + SLIDE.durationMs)).toBeCloseTo(y, 3);
});

test("the rows slide when one goes and a new one grows in", () => {
  const [app, bench, x, y] = list();
  const layers = bench.display.layerCount;
  const below = middleOf(bench, "Row 2", 0);

  // Row 1 goes: its widget at once, its layers when it has shrunk away,
  // and row 2 slides up into its place meanwhile.
  pointer(bench, [
    ["down", x, y, 0],
    ["up", x, y, 0],
  ]);
  expect(app.rows[0]).toBe(1);
  expect(middleOf(bench, "Row 2", 0)).toBe(below);
  bench.now = SLIDE.durationMs / 2;
  expect(bench.texts()).toContain("Row 1");
  expect(middleOf(bench, "Row 2", SLIDE.durationMs)).toBeCloseTo(y, 3);
  expect(bench.texts()).not.toContain("Row 1");
  expect(bench.display.layerCount).toBe(layers);
  expect(bench.tickInterval()).toBeGreaterThan(0);
  bench.expire();
  expect(bench.display.layerCount).toBeLessThan(layers);
  expect(bench.tickInterval()).toBeUndefined();

  // Add puts a new row at the top, which grows in.
  const [addX, addY, addWidth, addHeight] = bench.rectOf("Add");
  const add = [addX + addWidth / 2, addY + addHeight / 2] as const;
  pointer(bench, [
    ["down", ...add, 1000],
    ["up", ...add, 1000],
  ]);
  expect(app.rows.slice(0, 2)).toEqual([ROWS, 1]);
  expect(app.rows).toHaveLength(ROWS);
  const [, , full] = bench.rectOf("Row 2");
  bench.now = 1000 + SLIDE.durationMs / 2;
  const growing = bench.rectOf("Row 61")[2];
  expect(growing).toBeGreaterThan(SMALL * full);
  expect(growing).toBeLessThan(full);
  expect(middleOf(bench, "Row 61", 1000 + SLIDE.durationMs)).toBeCloseTo(y, 3);
  expect(bench.rectOf("Row 61")[2]).toBe(full);
});

test("adding a row glides back to the top", () => {
  const [, bench, x, y] = list();
  const rows = 2 * (ROW_HEIGHT + GAP);
  pointer(bench, [
    ["down", x, y + rows, 0],
    ["move", x, y + rows / 2, 10],
    ["move", x, y, 20],
    ["up", x, y, 500],
  ]);
  // The list is scrolled: the third row is where the first was.
  expect(middleOf(bench, "Row 3", 500)).toBeCloseTo(y, 3);

  const [addX, addY, addWidth, addHeight] = bench.rectOf("Add");
  const add = [addX + addWidth / 2, addY + addHeight / 2] as const;
  pointer(bench, [
    ["down", ...add, 1000],
    ["up", ...add, 1000],
  ]);
  // The display moves there: the new row is at the top only when the
  // transition has played.
  expect(middleOf(bench, "Row 61", 1010)).toBeLessThan(y - ROW_HEIGHT);
  expect(middleOf(bench, "Row 61", 1000 + SLIDE.durationMs)).toBeCloseTo(y, 3);
});
