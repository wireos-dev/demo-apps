import { expect, test } from "bun:test";
import { Session, hex } from "viewwire";
import { Bench, type Drawn } from "viewwire/testing";
import { CARD_COUNT, FRONT_COLORS, GLASS_ALPHA } from "../src/card.ts";
import { Cards, HIGHLIGHT_BRIGHTNESS, MOVE } from "../src/cards.ts";

const [WIDTH, HEIGHT] = [800, 600];
const CENTER = [WIDTH / 2, HEIGHT / 2] as const;
/** Every layer: the background, the stage, the footer and its hint, and
 * each card with its two faces. */
const LAYERS = 4 + 3 * CARD_COUNT;

/** The cards on the display's real scene, with their animations over. */
function cards(): [Cards, Bench] {
  const app = new Cards();
  const bench = new Bench(app, WIDTH, HEIGHT);
  bench.now += 1000;
  return [app, bench];
}

/** The fill of the front face of card `index`, found by its hue among
 * the drawn fills: flat lighting scales all three channels alike. */
function face(bench: Bench, index: number): Drawn {
  const base = hex(FRONT_COLORS[index] ?? 0);
  const found = bench.draw().find(({ kind, color }) => {
    const [red, green, blue] = color ?? [0, 0, 0];
    return (
      kind === "fill" &&
      Math.abs(green / red - base.green / base.red) < 1e-3 &&
      Math.abs(blue / red - base.blue / base.red) < 1e-3
    );
  });
  if (!found) {
    throw new Error(`card ${index} is not drawn`);
  }
  return found;
}

/** A point on the middle line of the screen where card `index` is seen:
 * just inside the edge of its front face that is farther from the middle,
 * which no card nearer the front covers. */
function find(bench: Bench, index: number): [number, number] {
  const [x, , width] = face(bench, index).rect ?? [0, 0, 0, 0];
  const [left, right] = [Math.min(x, x + width), Math.max(x, x + width)];
  return [right > CENTER[0] ? right - 2 : left + 2, CENTER[1]];
}

/** Presses and releases at a point, without letting time pass. */
function press(bench: Bench, [x, y]: readonly [number, number]): void {
  bench.pointer("down", x, y);
  bench.pointer("up", x, y);
}

/** Taps a point, and lets the animations finish. */
function tap(bench: Bench, point: readonly [number, number]): void {
  press(bench, point);
  bench.now += 1000;
}

/** The texts drawn on the cards, back to front. */
function cardTexts(bench: Bench): string[] {
  return bench.texts().slice(0, -1);
}

test("tapping a side card brings it forward", () => {
  const [app, bench] = cards();
  expect(app.selected).toBe(3);
  tap(bench, find(bench, 5));
  expect(app.selected).toBe(5);
  // It is now in the middle of the screen, in front of the others.
  const [x, , width] = face(bench, 5).rect ?? [0, 0, 0, 0];
  expect(x + width / 2).toBeCloseTo(CENTER[0], 3);
  expect(cardTexts(bench).at(-1)).toBe("6");
});

test("tapping the front card flips it", () => {
  const [app, bench] = cards();
  tap(bench, CENTER);
  expect(app.isFlipped(3)).toBe(true);
  // The back face is now the one facing the display, and the one drawn.
  expect(cardTexts(bench).at(-1)).toBe("Card 4");
  expect(cardTexts(bench)).not.toContain("4");
  tap(bench, CENTER);
  expect(app.isFlipped(3)).toBe(false);
  expect(cardTexts(bench).at(-1)).toBe("4");
});

/** How much the light scaled the front face of card `index`. */
function lightFactor(bench: Bench, index: number): number {
  const red = face(bench, index).color?.[0] ?? 0;
  return red / hex(FRONT_COLORS[index] ?? 0).red;
}

/** The highlight at the center of the front face of card `index`. */
function highlightAtCenter(bench: Bench, index: number): number {
  return face(bench, index).highlight?.center ?? 0;
}

test("cards are lit and cast shadows", () => {
  const [, bench] = cards();
  // The light comes from the left: the cards on the right turn toward
  // it, the cards on the left turn away into the shade.
  const [left, front, right] = [2, 3, 4].map((index) =>
    lightFactor(bench, index),
  ) as [number, number, number];
  expect(left).toBeLessThan(front);
  expect(front).toBeLessThan(right);
  expect(left).toBeLessThan(0.4);
  expect(right).toBeGreaterThan(0.9);
  expect(bench.draw().some(({ kind }) => kind === "shadow")).toBe(true);
});

test("cards keep their widgets as they are reordered", () => {
  const [, bench] = cards();
  const before = face(bench, 5).rect;
  press(bench, find(bench, 5));
  // The card's own widget moves to the front: it starts from where it
  // was, which a new widget in its place would not.
  expect(face(bench, 5).rect).toEqual(before);
  expect(bench.display.layerCount).toBe(LAYERS);
  bench.now += MOVE.durationMs / 2;
  const [x] = face(bench, 5).rect ?? [0];
  expect(x).toBeLessThan(before?.[0] ?? 0);
  // The front card is drawn last.
  bench.now += 1000;
  expect(cardTexts(bench).at(-1)).toBe("6");
  expect(cardTexts(bench)).toHaveLength(CARD_COUNT);
});

test("app and display agree on layers", () => {
  const [, bench] = cards();
  expect(bench.display.layerCount).toBe(LAYERS);
  tap(bench, find(bench, 1));
  tap(bench, CENTER);
  expect(bench.display.layerCount).toBe(LAYERS);
});

test("highlight flashes as a card comes forward", () => {
  const [, bench] = cards();
  const resting = highlightAtCenter(bench, 3);
  expect(resting).toBeLessThan(0.1);

  // The card on the right turns from facing left toward the display,
  // through the angle that reflects the light into the eye.
  const start = bench.now;
  press(bench, find(bench, 4));
  let peak = 0;
  for (let t = 0; t <= MOVE.durationMs; t += 10) {
    bench.now = start + t;
    peak = Math.max(peak, highlightAtCenter(bench, 4));
  }
  expect(peak).toBeGreaterThan(0.4);
  // On HDR screens it flashes brighter than white.
  expect(face(bench, 4).highlight?.brightness).toBe(HIGHLIGHT_BRIGHTNESS);
});

test("glass cards are translucent", () => {
  const [, bench] = cards();
  expect(face(bench, 3).color?.[3]).toBe(GLASS_ALPHA);
  expect(face(bench, 2).color?.[3]).toBe(1);
  // The text on a glass card stays opaque.
  const alphas = bench
    .draw()
    .flatMap(({ kind, color }) => (kind === "text" ? [color?.[3]] : []));
  expect(alphas.length).toBeGreaterThan(0);
  expect(alphas.every((alpha) => alpha === 1)).toBe(true);
});

test("runs in a session", () => {
  const session = new Session(new Cards());
  session.start();
  expect(session.takeMessage()?.length).toBeGreaterThan(0);
});
