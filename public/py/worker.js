/* Web Worker *module* Pyodide (Pyodide ≥ 314 refuse les workers classiques) : exécute le code Python hors du thread de l'interface.
 * Le thread principal peut le terminer (timeout / boucle infinie) puis en
 * recréer un neuf. */

const PYODIDE_VERSION = "314.0.8";
const INDEX_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

let ready = null;

async function init() {
  const { loadPyodide } = await import(INDEX_URL + "pyodide.mjs");
  const pyodide = await loadPyodide({ indexURL: INDEX_URL });
  const harness = await (await fetch("/py/harness.py")).text();
  pyodide.FS.mkdirTree("/home/pyodide/work");
  pyodide.FS.chdir("/home/pyodide/work");
  pyodide.runPython(harness);
  return pyodide;
}

self.onmessage = async (event) => {
  const { id, type, code, tests, test, files } = event.data;
  try {
    if (!ready) {
      ready = init();
      ready.catch(() => {
        ready = null; // nouvel essai au prochain message
      });
    }
    let pyodide;
    try {
      pyodide = await ready;
    } catch (err) {
      self.postMessage({
        id,
        ok: false,
        infra: true,
        error: "Impossible de charger l'interpréteur Python (Pyodide) : " + String(err && err.message ? err.message : err),
      });
      return;
    }
    if (type === "warmup") {
      self.postMessage({ id, ok: true, result: null });
      return;
    }
    const fn = pyodide.globals.get({ test: "run_tests", trace: "run_trace" }[type] || "run_script");
    const raw =
      type === "test"
        ? fn(code, JSON.stringify(tests), JSON.stringify(files || {}))
        : type === "trace"
          ? fn(code, test ? JSON.stringify(test) : "", JSON.stringify(files || {}))
          : fn(code, JSON.stringify(files || {}));
    fn.destroy();
    self.postMessage({ id, ok: true, result: JSON.parse(raw) });
  } catch (err) {
    self.postMessage({ id, ok: false, error: String(err && err.message ? err.message : err) });
  }
};
