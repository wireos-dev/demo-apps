// Runs the cards for a host at the other end of standard input, such as
// the WireOS launcher.

import { serveOnStdin } from "viewwire";
import { Cards } from "./cards.ts";

try {
  await serveOnStdin(new Cards());
} catch (error) {
  console.error(
    `cards: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exit(1);
}
