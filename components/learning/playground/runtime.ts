// Only this fixed broker runs in the opaque frame. Never interpolate source or
// messages into HTML. Blob workers inherit the frame's network-denying CSP.
const broker = `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; connect-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval'; worker-src blob:; base-uri 'none'; form-action 'none'">
<script>
addEventListener('message', event => {
  if (event.source !== parent || event.ports.length !== 1 ||
      typeof event.data?.runner !== 'string' || typeof event.data.code !== 'string' ||
      typeof event.data.tests !== 'string' || !event.data.files) return;
  const port = event.ports[0];
  const {files, runner, code, tests} = event.data;
  const url = URL.createObjectURL(new Blob([files['pyodide.asm.js'],'\\n',files['pyodide.js'],'\\n',runner], {type:'text/javascript'}));
  const worker = new Worker(url);
  const stop = () => {worker.terminate(); URL.revokeObjectURL(url)};
  port.onmessage = stop;
  addEventListener('pagehide',stop);
  worker.onerror = () => {stop(); port.postMessage({error:true})};
  let ready = false;
  worker.onmessage = ({data}) => {
    if(data === 'ready' && !ready) { ready = true; port.postMessage('ready'); }
    else {
      stop();
      if(ready && typeof data?.output === 'string' && data.output.length <= 8500 &&
         typeof data.error === 'string' && data.error.length <= 2000 &&
         typeof data.report === 'string' && data.report.length <= 16000)
        port.postMessage({output:data.output, error:data.error, report:data.report});
      else port.postMessage({error:true});
    }
  };
  worker.postMessage({files,code,tests});
},{once:true});
</script>`;

const runner = `
onmessage = async ({data:{files,code,tests}}) => {
  // Fail closed if the frame lost its sandbox or the worker did not inherit CSP.
  if(self.origin !== 'null') return postMessage(null);
  try {
    await fetch('data:text/plain,probe');
    return postMessage(null);
  } catch { /* connect-src blocks even this local URL */ }
  // Resolve Pyodide's asset requests in memory. CSP also blocks native fetch.
  self.fetch = async input => {
    const name = String(input).split('/').pop();
    if (!Object.hasOwn(files,name)) throw Error('Unavailable package');
    return new Response(files[name], {headers:{'Content-Type': name.endsWith('.wasm')?'application/wasm':'application/octet-stream'}});
  };
  let output = '', clipped = false;
  const write = line => {
    if(output.length + line.length >= 8000) clipped = true;
    output += (line.slice(0,8000)+'\\n').slice(0,8000-output.length);
  };
  try {
    const py = await loadPyodide({indexURL:'https://local.invalid/',stdout:write,stderr:write,stdin:()=>null});
    if(Object.keys(files).some(name=>name.endsWith('.whl'))){
      await py.loadPackage('numpy',{messageCallback:()=>{}});
      py.runPython('import numpy');
    }
    const decoder = new TextDecoder();
    const sink = {write(bytes){
      if(bytes.length > 8000-output.length) clipped = true;
      if(output.length < 8000) output += decoder.decode(bytes.subarray(0,8000-output.length),{stream:true});
      return bytes.length;
    }};
    py.setStdout(sink);
    py.setStderr(sink);
    postMessage('ready');
    try {
      py.runPython(code,{filename:'practice.py'});
      const report = tests ? py.runPython(tests,{filename:'checks.py'}) : '';
      postMessage({report,error:'',output:output+(clipped?'… Output limited to 8,000 characters.':'' )});
    } catch(error) {
      const lines = String(error).split('\\n');
      const first = lines.findIndex(line => line.includes('File "practice.py"') || line.includes('File "checks.py"'));
      const message = lines.slice(first < 0 ? -3 : first).join('\\n').trim();
      postMessage({output,report:'',error:message.slice(-2000) || 'Python stopped unexpectedly.'});
    }
  } catch {postMessage(null)}
};
`;

export type TestRow = { passed: boolean; actual: string };
export type Result = { output: string; error?: string; rows?: TestRow[] };

// Only accept the exact number of bounded public results for this exercise.
// Test labels and expected values always come from the lesson.
export function readResult(data: unknown, count: number): Result | null {
  if (!data || typeof data !== "object") return null;
  const { output, error, report } = data as Record<string, unknown>;
  if (typeof output !== "string" || output.length > 8500 ||
      typeof error !== "string" || error.length > 2000 ||
      typeof report !== "string" || report.length > 16000) return null;
  if (error || !count) return report ? null : { output, error };
  try {
    const rows = JSON.parse(report);
    if (!Array.isArray(rows) || rows.length !== count ||
        !rows.every(row => typeof row?.passed === "boolean" &&
          typeof row.actual === "string" && row.actual.length <= 500)) return null;
    return { output, rows: rows.map(({ passed, actual }) => ({ passed, actual })) };
  } catch {
    return null;
  }
}

export function execute(
  code: string,
  tests: string,
  count: number,
  numpy: boolean,
  signal: AbortSignal,
  status: (text: string) => void,
): Promise<Result> {
  if (
    process.env.NEXT_PUBLIC_KAIZ_PLAYGROUND_LOCAL_TEST !== "1" ||
    location.hostname !== "127.0.0.1" ||
    typeof Worker !== "function" ||
    typeof MessageChannel !== "function" ||
    typeof WebAssembly !== "object" ||
    !("sandbox" in HTMLIFrameElement.prototype)
  ) {
    return Promise.resolve({ output: "", error: "Python execution is unavailable here. Use the notebook below." });
  }
  return new Promise((resolve) => {
    const controller = new AbortController();
    const frame = document.createElement("iframe");
    frame.hidden = true;
    frame.sandbox.add("allow-scripts");
    frame.referrerPolicy = "no-referrer";
    frame.title = "Isolated Python runtime";
    const { port1, port2 } = new MessageChannel();
    const stop = () => finish({ output: "", error: "Execution stopped." });
    function finish(result: Result) {
      if (controller.signal.aborted) return;
      clearTimeout(timer);
      controller.abort();
      signal.removeEventListener("abort", stop);
      port1.postMessage("stop");
      port1.close();
      frame.remove();
      resolve(result);
    }
    const failure = () =>
      finish({
        output: "",
        error: "Python could not start. Check your connection and run again.",
      });
    let timer = setTimeout(failure, 90000);
    signal.addEventListener("abort", stop, { once: true });
    let running = false;
    port1.onmessage = ({ data }) => {
      if (data === "ready" && !running) {
        running = true;
        status("Running…");
        clearTimeout(timer);
        timer = setTimeout(
          () =>
            finish({
              output: "",
              error: "Stopped after 5 seconds. Check that your loops finish.",
            }),
          5000,
        );
      } else {
        const result = running && readResult(data, count);
        if (result) finish(result);
        else failure();
      }
    };
    const names = [
      "pyodide.js",
      "pyodide.asm.js",
      "pyodide.asm.wasm",
      "python_stdlib.zip",
      "pyodide-lock.json",
    ];
    if (numpy) names.push("numpy-2.2.5-cp313-cp313-pyodide_2025_0_wasm32.whl");
    let loaded = 0;
    Promise.all(
      names.map(async (name) => {
        const response = await fetch("/python/0.28.3/" + name, {
          credentials: "omit",
          signal: controller.signal,
          cache: "force-cache",
          redirect: "error",
        });
        if (!response.ok) throw Error();
        const bytes = await response.arrayBuffer();
        if (!controller.signal.aborted) status("Loading Python · " + ++loaded + " of " + names.length + " files");
        return [name, bytes] as const;
      }),
    )
      .then((entries) => {
        if (controller.signal.aborted) return;
        status(numpy ? "Starting Python and NumPy…" : "Starting Python…");
        frame.onload = () =>
          frame.contentWindow?.postMessage(
            { files: Object.fromEntries(entries), runner, code, tests },
            "*",
            [port2, ...entries.map((entry) => entry[1])],
          );
        frame.srcdoc = broker;
        document.body.append(frame);
      })
      .catch(failure);
  });
}
