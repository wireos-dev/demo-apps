// Runs the controls for a host at the other end of standard input, such as
// the WireOS launcher.

import { serveOnStdin } from "viewwire";
import { Controls } from "./controls.ts";

try {
  await serveOnStdin(new Controls());
} catch (error) {
  console.error(
    `controls: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exit(1);
}
