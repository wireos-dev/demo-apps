// Runs the list for a host at the other end of standard input, such as
// the WireOS launcher.

import { serveOnStdin } from "viewwire";
import { List } from "./list.ts";

try {
  await serveOnStdin(new List());
} catch (error) {
  console.error(
    `list: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exit(1);
}
