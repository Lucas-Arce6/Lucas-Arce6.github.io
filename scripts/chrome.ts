/** Un navegador de verdad, sin ventana, para probar el sitio y sacar fotos.
 *
 * Usa el Chrome o el Edge que ya está instalado y le habla por su puerto de control (el mismo que usan sus
 * herramientas de desarrollo). Así no hace falta bajar otro navegador ni sumar una librería. */
import { type ChildProcess, spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const PLACES = [
  process.env.CHROME,
  "/usr/bin/google-chrome", "/usr/local/bin/google-chrome", "/usr/bin/chromium",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ...[process.env.PROGRAMFILES, process.env["PROGRAMFILES(X86)"]].flatMap((base) =>
    base ? [join(base, "Google/Chrome/Application/chrome.exe"), join(base, "Microsoft/Edge/Application/msedge.exe")] : []),
];

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

export interface View {
  width: number;
  height: number;
  scale?: number; // cuántos píxeles se dibujan por punto; 1 si no se dice
  calm?: boolean; // como quien pidió menos movimiento
  bare?: boolean; // sin el JavaScript de la página
  flat?: boolean; // como un equipo sin 3D
  before?: string; // JavaScript que corre antes que el de la página
  blocked?: string; // direcciones que no bajan; * es cualquier cosa
}

export interface Page {
  goto(url: string): Promise<void>;
  /** Corre una expresión en la página y devuelve su valor. */
  run<T>(expression: string): Promise<T>;
  /** Espera hasta que una expresión sea verdadera. */
  until(expression: string, what?: string): Promise<void>;
  press(key: keyof typeof KEYS): Promise<void>;
  /** Aprieta el mouse en el primer punto, pasa por los demás y lo suelta. Con un solo punto, es un click. */
  mouse(points: [number, number][], options?: { ctrl?: boolean }): Promise<void>;
  wheel(x: number, y: number, turn: number): Promise<void>;
  resize(width: number, height: number): Promise<void>;
  /** Como si la persona pidiera menos movimiento con la página ya abierta. */
  calm(): Promise<void>;
  photo(type?: "jpeg" | "png"): Promise<Buffer>;
  /** La página impresa, con el tamaño de hoja que pide su CSS y sin fondos. */
  pdf(): Promise<Buffer>;
  errors: string[];
  /** Lo que bajó desde el último `goto`, en bytes de red, por dirección. */
  weight: Map<string, number>;
  close(): Promise<void>;
}

const KEYS = { Tab: 9, Enter: 13, ArrowLeft: 37, ArrowRight: 39 };

export async function openChrome(): Promise<{ page(view: View): Promise<Page>; close(): Promise<void>; pid: number }> {
  const program = PLACES.find((path) => path && existsSync(path));
  if (!program) throw new Error("No encontré Chrome ni Edge. Si está en otro lado, poné su ruta en la variable CHROME.");
  const folder = mkdtempSync(join(tmpdir(), "chrome-"));
  const chrome: ChildProcess = spawn(program, [
    "--headless=new", "--remote-debugging-port=0", `--user-data-dir=${folder}`, "--no-first-run", "--hide-scrollbars", "--disable-background-networking", "--disable-component-update",
    "--autoplay-policy=no-user-gesture-required", "--allow-file-access-from-files",
    "--enable-unsafe-swiftshader", // WebGL también donde no hay placa de video, como en los servidores de GitHub
    ...(process.platform === "linux" ? ["--no-sandbox"] : []), "about:blank",
  ], { stdio: "ignore" });

  const portFile = join(folder, "DevToolsActivePort");
  for (let i = 0; i < 150 && !(existsSync(portFile) && readFileSync(portFile, "utf8").includes("\n")); i++) await wait(100);
  if (!existsSync(portFile)) throw new Error("El navegador no arrancó.");
  const [port, path] = readFileSync(portFile, "utf8").trim().split("\n");
  const socket = new WebSocket(`ws://127.0.0.1:${port}${path}`);
  await new Promise((done, fail) => ((socket.onopen = done), (socket.onerror = fail)));

  type Message = { id?: number; sessionId?: string; method?: string; params?: any; result?: any; error?: { message: string } };
  const waiting = new Map<number, (message: Message) => void>();
  const listeners = new Map<string, (message: Message) => void>();
  let count = 0;
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(String(data)) as Message;
    if (message.id) waiting.get(message.id)?.(message);
    else if (message.sessionId) listeners.get(message.sessionId)?.(message);
  };
  const send = (method: string, params: object = {}, sessionId?: string): Promise<any> =>
    new Promise((done, fail) => {
      const id = ++count;
      waiting.set(id, (message) => {
        waiting.delete(id);
        if (message.error) fail(new Error(`${method}: ${message.error.message}`));
        else done(message.result);
      });
      socket.send(JSON.stringify({ id, method, params, sessionId }));
    });

  async function page({ width, height, scale = 1, calm = false, bare = false, flat = false, before = "", blocked }: View): Promise<Page> {
    const { targetId } = await send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const ask = (method: string, params?: object) => send(method, params, sessionId);
    const errors: string[] = [];
    const weight = new Map<string, number>();
    const addresses = new Map<string, string>();
    let loaded = () => {};
    listeners.set(sessionId, ({ method, params }) => {
      if (method === "Runtime.exceptionThrown") errors.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
      if (method === "Log.entryAdded" && params.entry.level === "error") errors.push(`${params.entry.text} ${params.entry.url ?? ""}`);
      if (method === "Network.requestWillBeSent") addresses.set(params.requestId, params.request.url);
      if (method === "Network.loadingFinished") weight.set(addresses.get(params.requestId) ?? "", params.encodedDataLength);
      if (method === "Page.loadEventFired") loaded();
    });
    for (const domain of ["Page", "Runtime", "Log", "Network"]) await ask(`${domain}.enable`);
    await ask("Network.setCacheDisabled", { cacheDisabled: true });
    await ask("Emulation.setFocusEmulationEnabled", { enabled: true }); // así varias pestañas pueden usarse a la vez
    const resize = (width: number, height: number) =>
      ask("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile: width < 600 }) as Promise<void>;
    await resize(width, height);
    const motion = (value: string) => ask("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value }] }) as Promise<void>;
    await motion(calm ? "reduce" : "no-preference");

    // Acá el 3D lo dibuja el procesador, no una placa: sin más paciencia, la página lo daría por demasiado lento.
    const source = `self.patience ??= 50;${flat ? "delete self.WebGL2RenderingContext;" : ""}${before}`;
    await ask("Page.addScriptToEvaluateOnNewDocument", { source });
    await ask("Emulation.setScriptExecutionDisabled", { value: bare });
    if (blocked) await ask("Network.setBlockedURLs", { urls: [blocked] });

    const run = async <T>(expression: string): Promise<T> => {
      const { result, exceptionDetails } = await ask("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      return result.value as T;
    };
    return {
      errors, weight, run, resize, calm: () => motion("reduce"),
      async goto(url) {
        weight.clear();
        const arrived = new Promise<void>((done) => (loaded = done));
        const { errorText } = await ask("Page.navigate", { url });
        if (errorText) throw new Error(`${url}: ${errorText}`);
        await arrived;
        await run("document.fonts.ready.then(() => true)");
      },
      async until(expression, what = expression) {
        for (const end = Date.now() + 30_000; Date.now() < end; ) {
          if (await run<boolean>(`!!(${expression})`).catch(() => false)) return;
          await wait(50);
        }
        throw new Error(`Nunca pasó: ${what}`);
      },
      async press(key) {
        const base = { key, code: key, windowsVirtualKeyCode: KEYS[key], ...(key === "Enter" && { text: "\r" }) };
        await ask("Input.dispatchKeyEvent", { type: "keyDown", ...base });
        await ask("Input.dispatchKeyEvent", { type: "keyUp", ...base });
      },
      async mouse(points, { ctrl = false } = {}) {
        const send = (type: string, [x, y]: [number, number]) =>
          ask("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1, modifiers: ctrl ? 2 : 0 });
        await send("mousePressed", points[0]!);
        for (const point of points.slice(1)) {
          await wait(16);
          await send("mouseMoved", point);
        }
        await send("mouseReleased", points.at(-1)!);
      },
      async wheel(x, y, turn) {
        await ask("Input.dispatchMouseEvent", { type: "mouseWheel", x, y, deltaX: 0, deltaY: turn });
      },
      async photo(type = "jpeg") {
        const { data } = await ask("Page.captureScreenshot", { format: type, ...(type === "jpeg" && { quality: 84 }) });
        return Buffer.from(data, "base64");
      },
      async pdf() {
        const { data } = await ask("Page.printToPDF", { preferCSSPageSize: true });
        return Buffer.from(data, "base64");
      },
      async close() {
        listeners.delete(sessionId);
        await send("Target.closeTarget", { targetId });
      },
    };
  }

  async function close(): Promise<void> {
    if (chrome.exitCode === null && !chrome.signalCode) {
      const gone = new Promise((done) => chrome.once("exit", done));
      const force = setTimeout(() => chrome.kill("SIGKILL"), 5_000); // con el equipo cargado puede no contestar nunca
      send("Browser.close").catch(() => chrome.kill());
      await gone;
      clearTimeout(force);
    }
    socket.close();
    try {
      rmSync(folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    } catch (error) {
      // Al cortarlo de golpe, sus procesos hijos pueden seguir escribiendo un rato: no es motivo para que falle lo que se hizo con él.
      console.warn(`Quedó sin borrar la carpeta temporal ${folder}: ${(error as Error).message}`);
    }
  }
  return { page, close, pid: chrome.pid! };
}
