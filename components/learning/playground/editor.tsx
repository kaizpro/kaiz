import { useEffect, useRef, useState } from "react";
import {
  EditorView,
  keymap,
  lineNumbers,
  highlightActiveLine,
} from "@codemirror/view";
import { EditorState } from "@codemirror/state";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { python } from "@codemirror/lang-python";
import {
  syntaxHighlighting,
  defaultHighlightStyle,
  indentUnit,
} from "@codemirror/language";
import { Play, ListChecks, RotateCcw, Square, Terminal } from "lucide-react";
import { checks, type Pilot } from "./pilots";
import { execute, type Result } from "./runtime";
import s from "./practice.module.css";

function Value({ text }: { text: string }) {
  if (text.length <= 120 && text.split("\n").length <= 4) return <pre>{text}</pre>;
  return <details><summary>Show full value</summary><pre>{text}</pre></details>;
}

function Feedback({ result, pilot }: { result: Result; pilot: Pilot }) {
  const { rows, error, output } = result;
  const passed = rows?.filter(row => row.passed).length ?? 0;
  return <>
    {rows && <div className={s.results}>
      <div className={s.score}>
        <strong>{passed}/{rows.length} passed</strong>
        <progress aria-label="Public tests passed" value={passed} max={rows.length}/>
      </div>
      {rows.map((row, index) => {
        const [input, expected] = pilot.cases[index];
        return <div key={input} className={s.test}>
          <div className={s.testTitle}>
            <b className={row.passed ? s.pass : s.failed}>{row.passed ? "✓ Passed" : "× Failed"}</b>
            <span>Test {index + 1}</span>
          </div>
          {!row.passed && <dl>
            <dt>Input</dt><dd><Value text={input}/></dd>
            <dt>Expected</dt><dd><Value text={expected}/></dd>
            <dt>Actual</dt><dd><Value text={row.actual || "(empty string)"}/></dd>
          </dl>}
        </div>;
      })}
      <p>{passed === rows.length ? pilot.next : <><b>Hint</b> · {pilot.hint}</>}</p>
    </div>}
    {error && <div className={s.failed}>
      <strong>{error.includes("Error:") ? "Python error" : "Execution stopped"}</strong>
      <Value text={error}/>
    </div>}
    {(output || (!rows && !error)) && <div>
      <strong><Terminal size={16} aria-hidden="true"/> Program output</strong>
      <Value text={output.trimEnd() || "Finished. Use print() to display a value."}/>
    </div>}
  </>;
}

export default function Editor({ pilot, id }: { pilot: Pilot; id: string }) {
  const host = useRef<HTMLDivElement>(null);
  const editor = useRef<EditorView | null>(null);
  const active = useRef<AbortController | null>(null);
  const [status, setStatus] = useState("");
  const [result, setResult] = useState<Result>();
  const [saved, setSaved] = useState(true);
  useEffect(() => {
    const key = "kaiz:practice:v1:" + id;
    let doc = pilot.starter;
    try {
      const draft = sessionStorage.getItem(key);
      if (draft && draft.length <= 32000) doc = draft;
    } catch {
      queueMicrotask(() => setSaved(false));
    }
    const cancel = () => active.current?.abort();
    window.addEventListener("pagehide", cancel);
    const view = new EditorView({
      doc,
      parent: host.current!,
      extensions: [
        lineNumbers(),
        history(),
        keymap.of([...defaultKeymap, ...historyKeymap]),
        python(),
        indentUnit.of("    "),
        highlightActiveLine(),
        syntaxHighlighting(defaultHighlightStyle),
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({
          "aria-label": "Python code",
          autocapitalize: "off",
          spellcheck: "false",
        }),
        EditorState.changeFilter.of((tr) => tr.newDoc.length <= 32000),
        EditorView.updateListener.of((update) => {
          if (!update.docChanged) return;
          cancel();
          setResult(undefined);
          try {
            sessionStorage.setItem(key, update.state.doc.toString());
            setSaved(true);
          } catch {
            setSaved(false);
          }
        }),
      ],
    });
    editor.current = view;
    view.focus();
    return () => {
      window.removeEventListener("pagehide", cancel);
      cancel();
      view.destroy();
      editor.current = null;
    };
  }, [id, pilot.starter]);
  function reset() {
    const view = editor.current;
    if (
      !view ||
      view.state.doc.toString() === pilot.starter ||
      !confirm("Replace your draft with the starter code?")
    )
      return;
    view.dispatch({
      changes: { from: 0, to: view.state.doc.length, insert: pilot.starter },
    });
    view.focus();
  }
  async function run(test: boolean) {
    const view = editor.current;
    if (!view || active.current) return;
    const controller = new AbortController();
    active.current = controller;
    const doc = view.state.doc;
    setStatus("Loading Python files…");
    setResult(undefined);
    const response = await execute(
      doc.toString(),
      test ? checks(pilot) : "",
      test ? pilot.cases.length : 0,
      !!pilot.numpy,
      controller.signal,
      setStatus,
    ).catch(() => ({ output: "", error: "Python is unavailable in this browser. Try Colab below." }));
    active.current = null;
    setStatus("");
    if (view.state.doc === doc) setResult(response);
  }
  return (
    <>
      <small>Run prints your output. Check also tests your function.</small>
      <details>
        <summary>Public tests ({pilot.cases.length})</summary>
        {pilot.cases.map(([input, expected]) => (
          <pre key={input}>
            {input} → {expected}
          </pre>
        ))}
        {id !== "python-collections" && (
          <small>Absolute tolerance 0.000001</small>
        )}
      </details>
      <div className={s.shell}>
        <div className={s.bar}>
          <strong>practice.py</strong>
          <button onClick={reset} disabled={!!status}>
            <RotateCcw size={15} /> Reset
          </button>
        </div>
        <div ref={host} className={s.editor} />
        <div className={s.actions}>
          <button disabled={!!status} onClick={() => run(false)}>
            <Play size={16} /> Run
          </button>
          <button disabled={!!status} className={s.primary} onClick={() => run(true)}>
            <ListChecks size={18} /> Check
          </button>
          {status && <button className={s.failed} onClick={() => active.current?.abort()}>
            <Square size={15} /> Stop
          </button>}
        </div>
        <div className={s.output} role="status" aria-atomic="true">
          {status ? <strong><span className={s.busy}/>{status}</strong>
            : result ? <Feedback result={result} pilot={pilot}/>
            : <small>Results will appear here.</small>}
        </div>
      </div>
      <small>{saved ? "Draft saved in this tab. Close it on shared devices." : "Storage unavailable. Copy your code before leaving."}</small>
      <details>
        <summary>How practice works</summary>
        First run downloads up to {pilot.numpy ? 16 : 13} MB. Each run starts fresh.
        Code is limited to 32,000 characters, output to 8,000 and execution to 5 seconds.
        Large allocations can freeze the tab. Avoid personal data.
      </details>
    </>
  );
}
