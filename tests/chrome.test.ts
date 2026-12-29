/** El navegador que usan las pruebas y el armado del sitio: tiene que cerrarse siempre, también si dejó de contestar. */
import { expect, test } from "vitest";
import { openChrome } from "../scripts/chrome.ts";

const alive = (pid: number) => {
  try {
    return process.kill(pid, 0);
  } catch {
    return false;
  }
};

test.skipIf(process.platform === "win32")("se cierra aunque esté trabado, y también si ya se había caído", async () => {
  for (const signal of ["SIGSTOP", "SIGKILL"] as const) {
    const chrome = await openChrome();
    process.kill(chrome.pid, signal);
    await new Promise((done) => setTimeout(done, 300));
    await chrome.close();
    expect(alive(chrome.pid), signal).toBe(false);
  }
}, 20_000);
