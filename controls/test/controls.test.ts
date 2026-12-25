import { expect, test } from "bun:test";
import { Controls, START_COLOR, percent } from "../src/controls.ts";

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
