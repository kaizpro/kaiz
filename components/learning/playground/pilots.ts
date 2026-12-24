export type Pilot = {
  title: string;
  theory: string;
  example: string;
  explain: string;
  task: string;
  starter: string;
  fn: string;
  cases: [string, string][];
  compare: string;
  hint: string;
  next: string;
  numpy?: boolean;
};

export const pilots: Partial<Record<string, Pilot>> = {
  "python-basics": {
    title: "Convert a temperature",
    theory:
      "A variable gives a value a name. In a function, the input name gets a fresh value on every call. Python multiplies before it adds. Use parentheses to change that order.",
    example: `def minutes(hours):
    total = hours * 60
    return total

print(minutes(1.5))  # 90.0`,
    explain:
      "The call sets hours to 1.5. Multiplying by 60 gives 90.0, a float. return sends that value back to the caller. print makes it visible.",
    task: "Replace None with an expression that converts Celsius to Fahrenheit. Multiply celsius by 9, divide by 5, then add 32. Keep the function name and the sample call.",
    starter: `def fahrenheit(celsius):
    return None

print(fahrenheit(20))`,
    fn: "fahrenheit",
    cases: [
      ["20", "68"],
      ["0", "32"],
      ["-40", "-40"],
      ["2.5", "36.5"],
    ],
    compare: "type(got) in (float, int) and abs(got - expected) <= 1e-6",
    hint: "Check the order of operations. Use / to keep fractions and return the number.",
    next: "Now let a user choose the conversion direction with an if branch in your full converter.",
  },
  "python-collections": {
    title: "Filter a list of readings",
    theory:
      "A loop visits list items in order, including duplicates. Build a new list before the loop and append only the values that satisfy a condition. Return after the loop so every item gets a turn.",
    example: `def above_zero(values):
    kept = []
    for x in values:
        if x > 0:
            kept.append(x)
    return kept

print(above_zero([-1, 2, 2]))  # [2, 2]`,
    explain:
      "The first reading is skipped. Both copies of 2 are appended. With no readings, the loop runs zero times and the empty list is returned.",
    task: "Change the condition to keep only even integers, including zero. Keep duplicates and the original order. The % operator gives the remainder after division.",
    starter: `def evens(values):
    kept = []
    for x in values:
        if x > 0:
            kept.append(x)
    return kept

print(evens([3, 2, -4, 2]))`,
    fn: "evens",
    cases: [
      ["[3, 2, -4, 2]", "[2, -4, 2]"],
      ["[]", "[]"],
      ["[0, -3, -2]", "[0, -2]"],
      ["[1, 5]", "[]"],
    ],
    compare:
      "type(got) is list and all(type(n) is int for n in got) and got == expected",
    hint: "Trace each remainder when dividing by 2. Make sure return is outside the loop.",
    next: "Next, parse a line of integers and explain how your filter handles each test.",
  },
  "numpy-arrays": {
    numpy: true,
    title: "Center each feature",
    theory:
      "In a data matrix, rows are observations and columns are features. Reducing axis 0 combines rows and leaves one value per column. NumPy can broadcast that shorter vector across every row.",
    example: `import numpy as np

x = np.array([[2, 10], [6, 12]])
print(x.min(axis=0))  # [ 2 10]
print(x - [2, 10])    # [[0 0]
                      #  [4 2]]`,
    explain:
      "The shape (2,) matches the last dimension of (2, 2). Subtracting the column minima shifts each column to start at zero. Centering uses means instead.",
    task: "Return a new array with each column’s mean subtracted from that column. Use mean with an axis, preserve the shape and leave x unchanged. Each resulting column should average to zero.",
    starter: `import numpy as np

def center(x):
    return x

print(center(np.array([[1, 8], [4, 8]])))`,
    fn: "center",
    cases: [
      ["[[1, 8], [4, 8]]", "[[-1.5, 0], [1.5, 0]]"],
      ["[[3, -1, 5]]", "[[0, 0, 0]]"],
      ["[[-2], [0], [3]]", "[[-7/3], [-1/3], [8/3]]"],
    ],
    compare:
      "isinstance(got, np.ndarray) and got.shape == before.shape and np.array_equal(x, before) and not np.shares_memory(got,x) and np.allclose(got, expected, atol=1e-6, rtol=0)",
    hint: "Check the shape of your mean vector. Use a separate result so integer input can produce fractions.",
    next: "Continue with NumPy 100 and explain why the shape of your mean vector matters.",
  },
};

export function checks(p: Pilot) {
  return `
print("Public checks")
passed = 0
for source, expected in [${p.cases.map(([x, y]) => "(" + x + "," + y + ")").join(",")}]:
    x = ${p.numpy ? "np.array(source)" : "source"}
    ${p.numpy ? "before = x.copy()" : ""}
    label = repr(source)
    got = ${p.fn}(x)
    ok = ${p.compare}
    passed += int(ok)
    print(("✓ " if ok else "× ") + label + " → " + str(got)[:150] + ("" if ok else " · expected " + str(expected)))
print(f"{passed}/${p.cases.length} passed")
print("${p.next}" if passed == ${p.cases.length} else "${p.hint}")
`;
}
