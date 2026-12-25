import { expect, test } from "bun:test";
import { KNOB_SIZE, Session, hex } from "viewwire";
import { Bench } from "viewwire/testing";
import { Controls, GLIDE, START_COLOR, percent } from "../src/controls.ts";

test("messages mix, invert, and reset the color", () => {
  const app = new Controls();
  app.update({ kind: "mix", channel: "green", value: 1 });
  expect(app.color).toEqual([0.2, 1, 0.8]);
  app.update({ kind: "invert", inverted: true });
  expect(app.inverted).toBe(true);
  app.update({ kind: "reset" });
  expect(app.color).toEqual(START_COLOR);
  expect(app.inverted).toBe(false);
});

test("a value is shown in whole percent", () => {
  expect(percent(0.2)).toBe("20%");
  expect(percent(0.126)).toBe("13%");
  expect(percent(1)).toBe("100%");
});

/** The space between the things in a row of the panel. */
const ROW_GAP = 12;
const TOGGLE_WIDTH = 52;

/** The controls on the display's real scene. */
function controls(): [Controls, Bench] {
  const app = new Controls();
  return [app, new Bench(app)];
}

/** Where the slider of the channel named `name` is drawn, between its
 * name and its percentage: `[left, right, top, middle]`. */
function slider(bench: Bench, name: string): [number, number, number, number] {
  const [x, y, width, height] = bench.rectOf(name);
  // The percentages are right-aligned, one under the other.
  const [valueX] = bench.rectOf(percent(START_COLOR[0]));
  const middle = y + height / 2;
  return [
    x + width + ROW_GAP,
    valueX - ROW_GAP,
    middle - KNOB_SIZE / 2,
    middle,
  ];
}

/** Presses the start of the green slider, and releases at its end. */
function dragGreenToTheEnd(bench: Bench): void {
  const [left, right, , y] = slider(bench, "Green");
  bench.pointer("down", left + 1, y);
  bench.pointer("up", right - KNOB_SIZE / 2, y);
}

/** Where the knob of the slider whose top is `top` is drawn: the only
 * white fill in its row. */
function knobX(bench: Bench, top: number): number {
  const knob = bench.draw().find(({ kind, color, rect }) => {
    const white = color?.slice(0, 3).every((channel) => channel === 1);
    return kind === "fill" && white && Math.abs((rect?.[1] ?? 0) - top) < 1;
  });
  if (!knob?.rect) {
    throw new Error("the knob is not drawn");
  }
  return knob.rect[0];
}

test("dragging a slider sets its channel", () => {
  const [app, bench] = controls();
  dragGreenToTheEnd(bench);
  expect(app.color).toEqual([0.2, 1, 0.8]);
  expect(bench.texts()).toEqual([
    "Red",
    "20%",
    "Green",
    "100%",
    "Blue",
    "80%",
    "Invert",
    "Reset",
  ]);
  // The knob is at the end of the slider.
  const [, right, top] = slider(bench, "Green");
  expect(knobX(bench, top)).toBeCloseTo(right - KNOB_SIZE, 3);
});

test("a drag sends only the swatch and the percentage", () => {
  const [, bench] = controls();
  const [left, , , y] = slider(bench, "Red");
  bench.pointer("down", left + 20, y);
  bench.pointer("move", left + 40, y);
  // The knob is the display's; the app answers a move with the swatch's
  // color and the label's text.
  const sent = bench.operationCount;
  bench.pointer("move", left + 60, y);
  expect(bench.operationCount).toBe(sent + 2);
});

test("tapping the toggle inverts the color", () => {
  const [app, bench] = controls();
  const swatch = () => bench.draw().find((one) => one.rect?.[3] === 120);
  expect(swatch()?.color).toEqual([0.2, 0.6, 0.8, 1]);
  const [, y, , height] = bench.rectOf("Invert");
  // The toggle is at the end of its row, under the percentages.
  const [valueX, , valueWidth] = bench.rectOf(percent(START_COLOR[0]));
  const x = valueX + valueWidth - TOGGLE_WIDTH;
  bench.tap(x + 10, y + height / 2, 1000);
  expect(app.inverted).toBe(true);
  // Each channel is what was left to 1.
  const shown = swatch()?.color ?? [];
  [0.8, 0.4, 0.2].forEach((channel, index) => {
    expect(shown[index]).toBeCloseTo(channel, 5);
  });
  // The toggle is on: its track has the color of on.
  const track = bench.draw().find((one) => one.rect?.[2] === TOGGLE_WIDTH);
  const { red, green, blue } = hex(0x32d74b);
  expect(track?.rect?.[0]).toBe(x);
  expect(track?.color?.[0]).toBeCloseTo(red, 5);
  expect(track?.color?.[1]).toBeCloseTo(green, 5);
  expect(track?.color?.[2]).toBeCloseTo(blue, 5);
});

test("reset glides the knobs and the swatch back", () => {
  const [app, bench] = controls();
  dragGreenToTheEnd(bench);
  expect(app.color[1]).toBe(1);
  const [, , top] = slider(bench, "Green");
  const end = knobX(bench, top);

  const [x, y, width, height] = bench.rectOf("Reset");
  bench.pointer("down", x + width / 2, y + height / 2);
  bench.pointer("up", x + width / 2, y + height / 2);
  expect(app.color).toEqual(START_COLOR);
  expect(bench.texts()).toContain("60%");

  // The green knob is still on its way back halfway through the glide.
  const start = knobX(bench, top);
  bench.now += GLIDE.durationMs / 2;
  const middle = knobX(bench, top);
  bench.now += GLIDE.durationMs / 2;
  const finish = knobX(bench, top);
  expect(start).toBe(end);
  expect(middle).toBeLessThan(start);
  expect(finish).toBeLessThan(middle);
  // It ends where the red knob would be at the same value.
  const [left, right] = slider(bench, "Green");
  const travel = right - left - KNOB_SIZE;
  expect(finish).toBeCloseTo(left + START_COLOR[1] * travel, 3);
});

test("runs in a session", () => {
  const session = new Session(new Controls());
  session.start();
  expect(session.takeMessage()?.length).toBeGreaterThan(0);
});
