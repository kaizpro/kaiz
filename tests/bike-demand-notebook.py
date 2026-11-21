"""Execute the downloadable starter and an independently edited attempt in CPU kernels.

Install notebook QA dependencies outside the repository:
python -m pip install pandas==2.2.3 scikit-learn==1.6.1 nbformat nbclient ipykernel
python tests/bike-demand-notebook.py [directory with browser-downloaded notebook and CSV]
Executed evidence is written to /tmp/kaiz-bike-demand-execution, never into the starter.
"""
from copy import deepcopy
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import sys

import nbformat
from nbclient import NotebookClient
from jupyter_client import KernelManager

ROOT = Path(__file__).resolve().parents[1]
SOURCE = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "public/learn/challenges/bike-demand"
OUTPUT = Path("/tmp/kaiz-bike-demand-execution")
OUTPUT.mkdir(exist_ok=True)
starter = nbformat.read(SOURCE / "bike-demand-starter.ipynb", as_version=4)
nbformat.validate(starter)
assert all(not cell.get("outputs") for cell in starter.cells)
assert sha256((SOURCE / "day.csv").read_bytes()).hexdigest() == "a6bcf826782d3c0fbfdcbeead17cd0884185a0dafe8ff10cd48a874ee7ba18be"

# The reference change is separate from the starter. Chosen before scoring.
for name, depth in [("starter", None), ("depth-5", 5)]:
    notebook = deepcopy(starter)
    if depth is not None:
        candidates = [cell for cell in notebook.cells if cell.cell_type == "code" and "candidate_max_depth = None" in cell.source]
        assert len(candidates) == 1
        candidates[0].source = candidates[0].source.replace("candidate_max_depth = None", f"candidate_max_depth = {depth}")
    notebook.cells.append(nbformat.v4.new_code_cell(f'''
# Independent QA of the experiment contract (not part of the student download).
import json
assert len(train) == 547 and len(valid) == 184
assert str(train.dteday.min().date()) == "2011-01-01"
assert str(train.dteday.max().date()) == "2012-06-30"
assert str(valid.dteday.min().date()) == "2012-07-01"
assert str(valid.dteday.max().date()) == "2012-12-31"
assert set(train.index).isdisjoint(valid.index)
assert set(FEATURES).isdisjoint({{"cnt", "casual", "registered", "instant", "dteday"}})
assert abs(baseline_mae - float((y_valid - baseline_predictions).abs().mean())) < 1e-9
assert baseline.get_params()["max_depth"] == 2
assert baseline.tree_.n_node_samples[0] == 547
expected_depth = {depth!r}
if expected_depth is None:
    assert candidate_mae is None
else:
    assert candidate.get_params()["max_depth"] == {depth!r}
    assert candidate.tree_.n_node_samples[0] == 547
    assert abs(candidate_mae - float((y_valid - candidate_predictions).abs().mean())) < 1e-9
    assert len(comparison) == 2
    assert comparison.held_out_days.tolist() == [184, 184]
    assert set(baseline.get_params().keys()) == set(candidate.get_params().keys())
    assert [key for key in baseline.get_params() if baseline.get_params()[key] != candidate.get_params()[key]] == ["max_depth"]
print("KAIZ_RESULT " + json.dumps({{"baseline_mae": baseline_mae, "candidate_mae": candidate_mae, "depth": {depth!r}, "train_rows": len(train), "validation_rows": len(valid), "python": platform.python_version(), "pandas": pd.__version__, "sklearn": sklearn.__version__}}))
'''))
    with TemporaryDirectory(prefix="kaiz-bike-notebook-") as directory:
        Path(directory, "day.csv").write_bytes((SOURCE / "day.csv").read_bytes())
        # Explicit interpreter avoids accidentally using a global Jupyter kernel.
        manager = KernelManager(kernel_name="python3")
        manager.kernel_spec.argv = [sys.executable, "-m", "ipykernel_launcher", "-f", "{connection_file}"]
        client = NotebookClient(notebook, km=manager, timeout=120, resources={"metadata": {"path": directory}})
        try:
            client.execute()
        finally:
            if manager.has_kernel:
                manager.shutdown_kernel(now=True)
    nbformat.write(notebook, OUTPUT / f"{name}.ipynb")
    for cell in notebook.cells:
        for result in cell.get("outputs", []):
            if result.get("output_type") == "stream":
                print(result.get("text", ""), end="")
    print(f"PASS {name}: fresh kernel, fixed dates, training only, independently verified MAE")
print(f"Executed notebooks: {OUTPUT}")
