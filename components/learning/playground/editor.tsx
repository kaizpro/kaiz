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
      doc = localStorage.getItem(key) ?? doc;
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
            localStorage.setItem(key, update.state.doc.toString());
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
      !!pilot.numpy,
      controller.signal,
      setStatus,
    );
    active.current = null;
    setStatus("");
    if (view.state.doc === doc) setResult(response);
  }
  return (
    <>
      <p>
        Use <b>Run</b> to see what prints, then <b>Check</b> to test your
        function. First run loads up to {pilot.numpy ? 16 : 13} MB.
      </p>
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
          {status ? (
            <button onClick={() => active.current?.abort()}>
              <Square size={15} />
              Stop
            </button>
          ) : (
            <>
              <button onClick={() => run(false)}>
                <Play size={16} />
                Run
              </button>
              <button className={s.primary} onClick={() => run(true)}>
                <ListChecks size={18} />
                Check
              </button>
            </>
          )}
        </div>
        <div className={s.output}>
          <strong>
            <Terminal size={17} /> Output
          </strong>
          <pre role="status" className={result?.failed ? s.failed : ""}>
            {status ||
              (result
                ? result.output.trimEnd() ||
                  "Finished. Use print() to display a value."
                : "Run your code to see output here.")}
          </pre>
        </div>
      </div>
      <small>
        {saved
          ? "Draft saved on this device. Reset before leaving a shared computer."
          : "Storage unavailable. Copy your code before leaving."}{" "}
        32,000 character limit.
      </small>
    </>
  );
}
