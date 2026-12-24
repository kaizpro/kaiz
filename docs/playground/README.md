# KAIZ guided practice pilot

Base 971994f is canonical main with #77 (4b5a41f, Colab) and #76 (0b92c67, lesson polish and navigation). The change is limited to the lesson renderer, optional playground, static asset preparation, tests and documentation. No database, progress, proxy, permissions or infrastructure changes. Removing the PilotLesson insertion hides the feature. Revert the feature commit to remove the build step and dependencies too.

## Execution gate

Public builds keep Run and Check disabled. To exercise the pilot in a disposable local production build only, set `NEXT_PUBLIC_KAIZ_PLAYGROUND_LOCAL_TEST=1` before building and use `127.0.0.1`. Never point this test build at hosted data. The runtime independently checks the hostname and browser capabilities. A local pass does not authorize public rollout.

Study now includes the worked example and original materials. Interactive practice separates public results from printed output and errors. Independent practice retains the full assignment, blank Colab link and self-check. The original screenshots and measurements in verification.md describe the imported version.

## Founder walkthrough

Use the local production build below, in a guest window first. Click Roadmaps → Foundation → Write and trace short programs. The three direct routes are

- [Temperature conversion](http://127.0.0.1:3108/roadmaps/foundation/lessons/v2%3Apython-basics)
- [Filtering readings](http://127.0.0.1:3108/roadmaps/foundation/lessons/v2%3Apython-collections)
- [Feature centering](http://127.0.0.1:3108/roadmaps/beginner/lessons/v2%3Anumpy-arrays)

1. Ask a beginner to predict the worked example, then open the playground. Can they explain which line needs editing? Tab should leave the editor for Run. Use spaces for indentation.
2. Run the starter unchanged. Check it and compare each failed result with the expected value. Ask why an input of zero matters, why repeated negatives matter, or which dimension should disappear when taking means.
3. Make an edit, reload, reopen and try Reset. Decline once, then accept. Try a syntax mistake, then correct it. Do not enter personal information. Drafts use session storage in this tab. Signing out clears practice drafts. Reset before leaving a shared device and close the tab.
4. After passing, ask what remains. Finish the independent practice assignment. Use Create notebook where offered for input, extra libraries or longer experiments. The NumPy player loads YouTube only on request. The attributed source remains in Study if playback fails.
5. With a disposable local Supabase account, verify marking the whole unit adds progress once, checking again adds nothing, and undo reverses completion. No hosted setup is needed for guest practice.
6. Repeat at phone width, toggle theme and ask the learner to find the next lesson. Record time to first useful output and any confusion about Check versus completion. Review performance on a school laptop before rollout.

## Runtime and boundary

Assume a learner can run arbitrary Python and reach worker JavaScript, override builtins, forge results and inspect every test. Protect KAIZ cookies, storage, page content, network authority and the server. Treat browser policy enforcement and the installed, locked packages as trusted.

- The server selects a pilot by canonical unit ID. Only public lesson data goes into the client component. Next dynamically loads CodeMirror on Open. A fresh run fetches a fixed list of same-origin public assets with credentials omitted, no redirects and browser caching. No student code is posted to KAIZ. Python has EOF on stdin. Only NumPy lessons include its wheel.
- npm predev/prebuild copy Pyodide 0.28.3 from the lockfile installation. The first build needs access to jsDelivr for the matching NumPy 2.2.5 wheel. Its SHA-256 must match Pyodide’s packaged manifest. Generated files under public/python are ignored. Use npm run build, including its prebuild hook. Keep version paths, wheel name and manifest in sync on upgrades.
- A hidden srcdoc iframe grants only allow-scripts. It has an opaque origin. Fixed broker markup receives a dedicated MessagePort from its parent and runs a disposable blob worker. No learner text is inserted in markup or script source. The frame CSP denies network connections and external scripts. In-memory fetch serves the supplied files. It is a loader convenience, not the security boundary. The worker requires a null origin and a rejected local data URL fetch before proceeding. Expect a CSP refusal for that probe in developer tools.
- The worker never receives the parent port. The broker relays readiness, bounded output, error text and a size-limited report. The application validates the exact case count, booleans and bounded strings. React renders text only. No result grants credit, triggers a server action or opens a URL. The parent owns the 90-second start deadline and five-second execution deadline. Editing, stopping, page exit or unmount cancels the run. Each run starts from scratch, including after errors.
- CodeMirror limits input to 32,000 characters. Output is clipped at 8,000 characters plus a notice. These bounds do not impose a hard browser memory or CPU quota. Very large Python allocations, nested workers or malicious worker messages can still exhaust a tab before termination. Drafts are user-editable. Close the tab on shared devices. Never automatically execute a restored draft.
- This is practice only. A forged pass is possible. No hidden tests, verified mastery, leaderboard, new IDs or new XP. No desktop browser extension, compromised first-party script or browser vulnerability is in scope. Repeat isolation checks on target browsers before a wider release. No security certification is implied.

See [research](research.md) and [verification](verification.md).
