# MiniLang

A lightweight, rule-based scripting language, compiler, and bytecode virtual machine written in C++17.  
Built for **JIIT DSA Design Lab (Course 25B17CI578)** by **Shresth Mishra** & **Arushi Jain**.

> 📖 **Full Technical Architecture Document:** See [ARCHITECTURE.md](file:///Users/shresth_mishra_/Downloads/MINILANG/ARCHITECTURE.md) for complete in-depth compiler theory, Pratt parsing algorithm, complexity analysis, instruction set reference, and teacher viva Q&A.

---

## 🌟 Key Features

* **Zero External Dependencies:** Built entirely from scratch in standard C++17.
* **Pratt Operator-Precedence Parser:** Top-down operator precedence parser handling arbitrary precedence and associativity without deep recursive descent tiers.
* **Dual Execution Engines:**
  * **Tree-Walk Interpreter:** Evaluates the Abstract Syntax Tree (AST) recursively using visitor evaluation and an `std::unordered_map` symbol table.
  * **Bytecode Virtual Machine:** Flattens the AST into linear instructions executed on an operand stack machine with guaranteed $O(1)$ variable slot indexing.
* **Side-by-Side Semantic Verification:** `--both` mode executes both engines simultaneously and compares output to verify deterministic equivalence.
* **Interactive Web Playground:** A comprehensive web-based IDE ([index.html](file:///Users/shresth_mishra_/Downloads/MINILANG/index.html)) with visual token streams, interactive N-ary AST trees, bytecode disassembly, steppable VM stack debugger, and teacher viva presentation tools.

---

## 📁 Project Structure

```
MINILANG/
├── src/
│   ├── lexer.h / lexer.cpp         ← Lexical tokeniser with lookahead (Shresth)
│   ├── parser.h / parser.cpp       ← Pratt Parser + AST builder (Shresth)
│   ├── ast.h                       ← AST node struct definitions (Shresth)
│   ├── interpreter.h / .cpp        ← Tree-walk interpreter (Arushi)
│   ├── compiler.h / compiler.cpp   ← Bytecode compiler & slot allocator (Arushi)
│   ├── vm.h / vm.cpp               ← Stack-based bytecode Virtual Machine (Arushi)
│   └── main.cpp                    ← CLI entry point (Shared)
├── examples/
│   ├── hello.ml                    ← Basic printing
│   ├── arithmetic.ml               ← Operator precedence evaluation
│   ├── conditionals.ml             ← If / else branching
│   ├── loop.ml                     ← While loops & factorials
│   ├── sensor_rule.ml              ← IoT rule & alert simulation
│   └── edge_cases.ml               ← Edge cases & negative tests
├── index.html                      ← Interactive Web Playground & Debugger
├── ARCHITECTURE.md                 ← Comprehensive technical & viva specification
├── Makefile                        ← Build configuration
└── README.md
```

---

## 🔨 Build & Run

### 1. Build Native CLI
Requires `g++` with C++17 support (MinGW on Windows, GCC/Clang on macOS & Linux).

```bash
make
# Generates the executable ./minilang
```

### 2. Run Programs

```bash
# Run with the Tree-Walk Interpreter (default)
./minilang examples/hello.ml

# Run with the Stack Bytecode VM
./minilang examples/loop.ml --vm

# Run both engines side-by-side to compare outputs
./minilang examples/sensor_rule.ml --both

# Run all examples with the VM
make run-vm
```

### 3. Launch Interactive Web Playground

```bash
# Start local web server
python3 -m http.server 8080
```
Then navigate to **[http://localhost:8080](http://localhost:8080)** in your browser.

---

## 📊 Data Structures Used (DSA Lab Focus)

| Data Structure | Where Used | C++ Implementation | Why It Matters |
|---|---|---|---|
| **N-ary Tree** | Abstract Syntax Tree (AST) | `std::unique_ptr<ASTNode>` (`ast.h`) | Encodes syntactic hierarchy, nested blocks, and operator precedence. |
| **LIFO Stack** | VM Operand Stack | `std::vector<Value>` (`vm.cpp`) | Enables postfix evaluation without CPU registers. |
| **Hash Table** | Interpreter Symbol Table | `std::unordered_map<std::string, Value>` | Fast average $O(1)$ dynamic variable lookups. |
| **Flat Dynamic Array** | Bytecode & VM Slots | `std::vector<Instruction>`, `std::vector<Value>` | Contiguous memory locality; guaranteed $O(1)$ indexed variable access. |
| **Recursion** | Pratt Parser & Tree-Walk | Recursive `parseExpression()` & `eval()` | Binds operators by precedence; recursively evaluates subtrees. |
| **Control Flow Jumps** | Branching & Loops | `JUMP` & `JUMP_FALSE` opcodes (`compiler.cpp`) | Implements conditionals and loops via address backpatching. |

---

## ⏱️ Complexity Summary

* **Lexer:** $O(N)$ time, $O(T)$ space ($N$ chars, $T$ tokens).
* **Pratt Parser:** $O(T)$ time, $O(A)$ heap space ($A$ AST nodes).
* **Compiler:** $O(A)$ linear traversal, emits $O(I)$ bytecode instructions.
* **Interpreter:** $O(E)$ runtime where $E$ is total node evaluations (re-traverses on loops).
* **Bytecode VM:** $O(I)$ instruction execution with zero repeated AST traversal.

---

## 📝 MiniLang Syntax at a Glance

### Variables
```minilang
let x = 10;
let message = "Hello";
let isActive = true;
```

### Arithmetic & Precedence
```minilang
let result = (x + 5) * 2 - 10 / 2;
```

### Conditionals
```minilang
if (x > 20) {
    print "High value";
} else {
    print "Normal value";
}
```

### Loops
```minilang
let i = 0;
while (i < 5) {
    print i;
    i = i + 1;
}
```

### Alerts (Sensor Monitoring)
```minilang
let temperature = 42;
if (temperature > 40) {
    alert "Overheating warning!";
}
```

---

## 👥 Contributors

* **Shresth Mishra** — Lexer, Pratt Parser, AST Design, Unified CLI, UI Playground
* **Arushi Jain** — Tree-Walk Interpreter, Bytecode Compiler, Stack Virtual Machine
