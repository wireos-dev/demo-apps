import { expect, test } from "bun:test";
import { Commands, SCROLL_REPORT_INTERVAL, Session } from "viewwire";
import { Bench } from "viewwire/testing";
import {
  DARK,
  GAP,
  LIGHT,
  LIGHT_LABEL,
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
  // What is left to tick for is the scroll view's telling the app the
  // list's new length, when a second has passed since it last told.
  expect(bench.tickInterval()).toBeLessThanOrEqual(SCROLL_REPORT_INTERVAL);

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

/** The fades drawn over the list, each as `[y, height]`. */
function fades(bench: Bench): [number, number][] {
  return bench
    .draw()
    .filter((one) => one.kind === "gradient" && (one.opacity ?? 1) > 0)
    .map((one) => [one.rect?.[1] ?? 0, one.rect?.[3] ?? 0]);
}

test("the rows fade at each edge beyond which there are more", () => {
  // The scroll view tells where it is once a second at most, by
  // performance.now, which the test moves.
  const realNow = performance.now.bind(performance);
  let clock = 0;
  performance.now = () => clock;
  try {
    const [app, bench, x, y] = list();
    bench.tick();
    bench.now = 1000;
    // At the top, only the bottom edge fades.
    expect(app.position?.offset).toBe(0);
    expect(fades(bench)).toHaveLength(1);
    const [[bottom = 0] = []] = fades(bench);
    expect(bottom).toBeGreaterThan(y);
    // Scrolled down, both do, and a tap under a fade still reaches a
    // row.
    clock += SCROLL_REPORT_INTERVAL;
    bench.wheel(x, y, 0, 3 * (ROW_HEIGHT + GAP));
    bench.now = 2000;
    expect(app.position?.offset).toBeGreaterThan(0);
    expect(fades(bench)).toHaveLength(2);
    const [[top = 0, height = 0] = []] = fades(bench);
    pointer(bench, [
      ["down", x, top + height / 2, 3000],
      ["up", x, top + height / 2, 3010],
    ]);
    expect(title(bench)).toMatch(/^Removed row/);
  } finally {
    performance.now = realNow;
  }
});

/** The color drawn at `[x, y]`'s rectangle of the kind `kind`, the last
 * one there, in hundredths. */
function colorAt(bench: Bench, kind: string, x: number, y: number) {
  const found = bench
    .draw()
    .filter(
      (one) =>
        one.kind === kind &&
        (one.opacity ?? 1) > 0 &&
        one.rect !== undefined &&
        one.rect[0] <= x &&
        x <= one.rect[0] + one.rect[2] &&
        one.rect[1] <= y &&
        y <= one.rect[1] + one.rect[3],
    )
    .at(-1);
  return found?.color?.slice(0, 3).map((channel) => Math.round(channel * 100));
}

/** `color` in hundredths. */
function hundredths(color: number): number[] {
  return [(color >> 16) & 0xff, (color >> 8) & 0xff, color & 0xff].map(
    (channel) => Math.round((channel / 255) * 100),
  );
}

test("the switch gives the list a light look, and the fade its background", () => {
  const [app, bench, x, y] = list();
  bench.tick();
  bench.now = 1000;
  const [bottom, fadeHeight] = fades(bench)[0] ?? [0, 0];
  const fade = () => colorAt(bench, "gradient", x, bottom + fadeHeight / 2);
  expect(app.look).toBe(DARK);
  expect(fade()).toEqual(hundredths(DARK.list));
  expect(colorAt(bench, "fill", 4, 4)).toEqual(hundredths(DARK.page));

  // The switch is at the end of its row, under the Add button.
  const [, labelY, , labelHeight] = bench.rectOf(LIGHT_LABEL);
  const [addX, , addWidth] = bench.rectOf("Add");
  bench.tap(addX + addWidth - 10, labelY + labelHeight / 2, 2000);
  expect(app.look).toBe(LIGHT);
  bench.now = 3000;
  // The page, the list's background, the fade, and the rows are light.
  expect(colorAt(bench, "fill", 4, 4)).toEqual(hundredths(LIGHT.page));
  expect(fade()).toEqual(hundredths(LIGHT.list));
  const row = colorAt(bench, "fill", x, y) ?? [];
  const light = rowColor(0, LIGHT);
  expect(row).toEqual(
    [light.red, light.green, light.blue].map((c) => Math.round(c * 100)),
  );
  expect(Math.min(...row)).toBeGreaterThan(60);

  // And back.
  bench.tap(addX + addWidth - 10, labelY + labelHeight / 2, 4000);
  expect(app.look).toBe(DARK);
});

test("the light look's rows are pale and go around the wheel too", () => {
  const channels = (index: number) => {
    const { red, green, blue } = rowColor(index, LIGHT);
    return [red, green, blue].map((channel) => Math.round(channel * 100));
  };
  expect(channels(0)).toEqual([94, 72, 72]);
  expect(channels(ROWS / 3)).toEqual([72, 94, 72]);
});
