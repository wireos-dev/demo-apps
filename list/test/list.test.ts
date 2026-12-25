import { expect, test } from "bun:test";
import { Commands } from "viewwire";
import { List, type Msg, ROWS, rowColor, titleText } from "../src/list.ts";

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
