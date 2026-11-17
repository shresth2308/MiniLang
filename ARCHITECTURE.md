# MiniLang: Architecture & Technical Specification

> **Course:** JIIT DSA Design Lab (25B17CI578)  
> **Authors:** Shresth Mishra & Arushi Jain  
> **Implementation:** C++17 (Native CLI) + Modern Web Playground (HTML5/CSS3/ES6)  
> **Repository:** `MINILANG/`

---

## 1. Executive Summary

**MiniLang** is a domain-specific, rule-oriented programming language designed for real-time monitoring and computational scripting. It is built from scratch in modern C++17 without external parser generators (such as Lex, Yacc, or Flex/Bison).

MiniLang implements **two complete, independent execution engines** behind a single unified frontend:
1. **A Recursive Tree-Walk Interpreter:** Evaluates the Abstract Syntax Tree (AST) directly via post-order recursive traversal, managing variable state in an `std::unordered_map`.
2. **A Bytecode Compiler + Stack Virtual Machine (VM):** Compiles the AST into a compact, linear instruction sequence and executes it on an operand stack machine with $O(1)$ integer slot-indexed variable memory.

By comparing both engines side-by-side on identical source programs, MiniLang demonstrates empirical tradeoffs in memory locality, parsing algorithms, recursion overhead, and runtime execution efficiency.

```
                         ┌───────────────────────┐
                         │   MiniLang Source     │
                         │      (*.ml file)      │
                         └──────────┬────────────┘
                                    │
                         ┌──────────▼────────────┐
                         │   Lexical Scanner     │  lexer.cpp
                         │   (Token Stream)      │
                         └──────────┬────────────┘
                                    │
                         ┌──────────▼────────────┐
                         │    Pratt Parser       │  parser.cpp
                         │  (Precedence Binding) │
                         └──────────┬────────────┘
                                    │
                         ┌──────────▼────────────┐
                         │ Abstract Syntax Tree  │  ast.h
                         │ (unique_ptr hierarchy)│
                         └──────┬─────────┬──────┘
                                │         │
            ┌───────────────────┘         └───────────────────┐
            │                                                 │
 ┌──────────▼────────────┐                         ┌──────────▼────────────┐
 │  Tree-Walk Engine     │ interpreter.cpp         │   Bytecode Compiler   │ compiler.cpp
 │  Recursive AST Eval   │                         │   Linear Instruction  │
 └──────────┬────────────┘                         └──────────┬────────────┘
            │                                                 │
            │ (std::unordered_map)                 ┌──────────▼────────────┐
            │                                      │   Stack-Based VM      │ vm.cpp
            │                                      │ (LIFO Stack, O(1) Slot│
            │                                      └──────────┬────────────┘
            │                                                 │
            └───────────────────┬─────────────────────────────┘
                                │
                     ┌──────────▼────────────┐
                     │ Output / [ALERT] Logs │
                     └───────────────────────┘
```

---

## 2. Core Compilation & Execution Pipeline

### Stage 1: Lexical Analysis (`src/lexer.h`, `src/lexer.cpp`)
The lexer converts raw UTF-8 source text into a sequential vector of strongly typed tokens (`std::vector<Token>`).
* **1-Character Lookahead (`peek()`):** Distinguishes single-character delimiters from compound operators (`=` vs `==`, `!` vs `!=`, `<` vs `<=`, `>` vs `>=`).
* **Comment Stripping:** Single-line comments (`// ...`) and whitespace are discarded without allocating tokens.
* **Token Structure:**
  ```cpp
  struct Token {
      TokenType   type;
      std::string text;
      int         line;
  };
  ```

### Stage 2: Pratt Operator-Precedence Parsing (`src/parser.h`, `src/parser.cpp`)
MiniLang uses a **Pratt Parser** (Top-Down Operator Precedence) instead of a traditional recursive descent parser with deep grammar tiers.
* **Binding Power:** Every binary operator has an assigned precedence level (1 to 6).
* **The Pratt Loop:**
  ```cpp
  NodePtr Parser::parseExpression(int minPrecedence) {
      NodePtr left = parsePrimary(); // or unary
      while (isInfixOp(current().type) && infixPrecedence(current().type) >= minPrecedence) {
          Token opToken = consume();
          int prec = infixPrecedence(opToken.type);
          NodePtr right = parseExpression(prec + 1); // Left-associative
          left = std::make_unique<BinaryOpNode>(opToken.text, std::move(left), std::move(right), opToken.line);
      }
      return left;
  }
  ```
* **Why Pratt Parsing?**
  1. Handles arbitrary operator precedence ($* /$, then $+ -$, then comparisons, then logical operators) in $O(N)$ single-pass time.
  2. Avoids deep recursive call stacks required by standard grammar-per-level parsers.
  3. Eliminates grammar ambiguity and shift/reduce conflicts.

### Stage 3: Abstract Syntax Tree (`src/ast.h`)
The AST represents the semantic hierarchy of the program with syntax noise (parentheses, semicolons, whitespace) eliminated:
* Rooted by a `BlockNode` containing a sequence of statement nodes (`std::vector<NodePtr>`).
* Managed using modern C++ memory semantics (`std::unique_ptr<ASTNode>`), preventing memory leaks.
* Node hierarchy:
  * **Statements:** `LetDeclNode`, `AssignNode`, `IfStmtNode`, `WhileStmtNode`, `PrintStmtNode`, `AlertStmtNode`, `BlockNode`, `ExprStmtNode`.
  * **Expressions:** `BinaryOpNode`, `UnaryOpNode`, `NumberLiteralNode`, `StringLiteralNode`, `BoolLiteralNode`, `IdentifierNode`.

---

## 3. Dual Execution Engine Architecture

MiniLang contains two distinct backends that consume the same AST.

### Engine A: Tree-Walk Interpreter (`src/interpreter.h`, `src/interpreter.cpp`)
* **Mechanism:** Recursively visits AST nodes via `evalExpr()` and `execStmt()`.
* **Variable Storage:** `std::unordered_map<std::string, Value> m_vars`.
* **Value Type:** `std::variant<double, std::string, bool>`.
* **Characteristics:**
  * Immediate execution with zero compilation delay.
  * Re-traverses the AST tree on every iteration of a `while` loop.
  * Lookups incur hash calculation and bucket pointer traversal overhead.

### Engine B: Bytecode Compiler & Stack Virtual Machine (`src/compiler.h`, `src/compiler.cpp`, `src/vm.h`, `src/vm.cpp`)

#### 1. The Compiler (`compiler.cpp`)
Traverses the AST once and produces a flat `CompiledProgram`:
* **Linear Bytecode Vector:** `std::vector<Instruction> code`.
* **Slot Mapping:** Variable names are mapped to sequential integer indices:
  ```cpp
  std::unordered_map<std::string, int> m_slots;
  std::vector<std::string>             m_varNames;
  ```
* **Backpatching Control Flow:**
  - `while` loops record `loopStart = code.size()`, emit condition expressions, emit a `JUMP_FALSE` placeholder, emit the loop body, emit unconditional `JUMP loopStart`, and backpatch the `JUMP_FALSE` target address to `code.size()`.
  - `if/else` emits a `JUMP_FALSE` targeting the else branch, executes the `then` branch, emits an unconditional `JUMP` past the else branch, and backpatches both branch targets.

#### 2. The Stack Virtual Machine (`vm.cpp`)
A zero-register, stack-based runtime:
* **Operand Stack:** `std::vector<Value> m_stack` acting as a LIFO structure.
* **Variable Array:** `std::vector<Value> m_vars` indexed directly by integer slot `[0, 1, 2...]`.
* **Instruction Pointer (IP):** Sequential integer index tracking the current instruction.
* **Execution Loop:**
  ```cpp
  size_t ip = 0;
  while (ip < prog.code.size()) {
      const Instruction& instr = prog.code[ip];
      switch (instr.op) {
          case Opcode::PUSH:   push(instr.value); ip++; break;
          case Opcode::LOAD:   push(m_vars[instr.slot]); ip++; break;
          case Opcode::STORE:  m_vars[instr.slot] = pop(); ip++; break;
          case Opcode::ADD: {
              Value b = pop(), a = pop();
              push(a + b);
              ip++;
              break;
          }
          case Opcode::JUMP:       ip = instr.jumpTarget; break;
          case Opcode::JUMP_FALSE: ip = isTruthy(pop()) ? ip + 1 : instr.jumpTarget; break;
          case Opcode::HALT:       return;
      }
  }
  ```

---

## 4. Data Structures & Algorithms (DSA) Mapping

| Data Structure / Algorithm | Location in MiniLang | C++ Implementation | Why Chosen? |
|---|---|---|---|
| **N-ary Tree** | AST Hierarchy | `std::unique_ptr<ASTNode>` (`ast.h`) | Encodes operator precedence and nested statement blocks. |
| **LIFO Stack** | VM Operand Stack | `std::vector<Value> m_stack` (`vm.cpp`) | Enables postfix expression evaluation without physical CPU registers. |
| **Hash Table** | Interpreter Symbol Table | `std::unordered_map<std::string, Value>` (`interpreter.h`) | Dynamic string-to-value variable resolution for tree-walking. |
| **Flat Dynamic Array** | Bytecode Buffer & VM Slots | `std::vector<Instruction>`, `std::vector<Value>` | Cache-coherent sequential memory; O(1) index-based variable access. |
| **Pratt Parsing Recursion** | Expression Precedence | Mutual recursion in `parseExpression()` (`parser.cpp`) | Computes precedence binding power in single-pass linear time. |
| **Backpatching Graph Jumps** | Control Flow (`if`, `while`) | `Instruction::jumpTarget` offsets (`compiler.cpp`) | Implements branching and looping without raw `goto`. |

---

## 5. Complexity Analysis

### Time Complexity

| Component | Time Complexity | Details |
|---|---|---|
| **Lexer** | $O(N)$ | Single-pass character scan where $N$ is character length of source code. |
| **Pratt Parser** | $O(T)$ | Single-pass token processing where $T$ is the number of tokens. Each token is consumed at most twice. |
| **Compiler** | $O(A)$ | Single-pass depth-first traversal of $A$ AST nodes to generate bytecode. |
| **Interpreter** | $O(E \cdot \log V)$ to $O(E)$ | $E$ is total node evaluations at runtime. Loops re-visit AST nodes. Each variable lookup averages $O(1)$ in hash map. |
| **Bytecode VM** | $O(I)$ | $I$ is total bytecode instructions executed. Variable accesses (`LOAD`, `STORE`) are strict $O(1)$ array lookups. |

### Space Complexity

| Component | Space Complexity | Details |
|---|---|---|
| **Lexer** | $O(T)$ | Stores linear vector of generated tokens. |
| **AST** | $O(A)$ | Heap-allocated `unique_ptr` node tree ($A \le T$). |
| **Interpreter** | $O(D + V)$ | $D$ is recursion stack depth (tree height); $V$ is number of unique variables stored in hash map. |
| **Compiler / VM** | $O(I + S + V)$ | $I$ bytecode instructions + $S$ maximum operand stack depth (tree height) + $V$ variable slots in flat array. |

---

## 6. Tree-Walk Interpreter vs. Stack VM: The Tradeoffs

| Feature | Tree-Walk Interpreter | Bytecode Virtual Machine |
|---|---|---|
| **Startup Latency** | Instant (runs AST immediately) | Small compilation overhead |
| **Loop Execution Speed** | Slower (re-traverses AST nodes on every loop) | **Faster** (loops execute sequential flat bytecode) |
| **Memory Locality** | Poor (nodes scattered across heap) | **High** (contiguous instruction vector in memory) |
| **Variable Access** | $O(1)$ avg, hash calculation + potential collisions | **Guaranteed $O(1)$** via integer array slot |
| **Call Stack Overhead** | Deep recursive C++ call stack | Single while-loop; explicit stack vector |
| **Portability** | Requires C++ AST classes to run | Bytecode can be serialized, saved, and executed on any VM |

---

## 7. Bytecode Instruction Set Architecture (ISA)

MiniLang's VM operates on the following 20 opcodes:

```
Stack manipulation:
  PUSH <value>         Push literal number, string, or boolean onto stack
  LOAD <slot>          Read variable from slot and push to stack
  STORE <slot>         Pop value from stack and write to variable slot
  STORE_LET <slot>     Declare and write variable to slot

Arithmetic (Pop 2, push 1 result):
  ADD                  Pop b, pop a, push (a + b)  [also supports string concatenation]
  SUB                  Pop b, pop a, push (a - b)
  MUL                  Pop b, pop a, push (a * b)
  DIV                  Pop b, pop a, push (a / b)  [checks for zero division]
  NEGATE               Pop a, push (-a)

Comparisons (Pop 2, push boolean):
  EQ                   Pop b, pop a, push (a == b)
  NEQ                  Pop b, pop a, push (a != b)
  LT                   Pop b, pop a, push (a < b)
  GT                   Pop b, pop a, push (a > b)
  LTE                  Pop b, pop a, push (a <= b)
  GTE                  Pop b, pop a, push (a >= b)

Logical:
  NOT                  Pop a, push (!isTruthy(a))

Control Flow:
  JUMP <target>        Set Instruction Pointer (IP) directly to target address
  JUMP_FALSE <target>  Pop condition; if falsy set IP = target, else IP++

I/O & Lifecycle:
  PRINT                Pop value and output to stdout
  ALERT                Pop value and output with [ALERT] severity tag
  HALT                 Stop VM execution
```

---

## 8. MiniLang Grammar Specification (EBNF)

```ebnf
program        = { statement } ;

statement      = let_decl
               | if_stmt
               | while_stmt
               | print_stmt
               | alert_stmt
               | block
               | expr_stmt ;

let_decl       = "let" , IDENT , "=" , expression , ";" ;
if_stmt        = "if" , "(" , expression , ")" , block , [ "else" , ( block | if_stmt ) ] ;
while_stmt     = "while" , "(" , expression , ")" , block ;
print_stmt     = "print" , expression , ";" ;
alert_stmt     = "alert" , expression , ";" ;
block          = "{" , { statement } , "}" ;
expr_stmt      = expression , ";" ;

expression     = assignment ;
assignment     = IDENT , "=" , expression | logical_or ;
logical_or     = logical_and , { "||" , logical_and } ;
logical_and    = equality , { "&&" , equality } ;
equality       = comparison , { ( "==" | "!=" ) , comparison } ;
comparison     = term , { ( "<" | ">" | "<=" | ">=" ) , term } ;
term           = factor , { ( "+" | "-" ) , factor } ;
factor         = unary , { ( "*" | "/" ) , unary } ;
unary          = ( "!" | "-" ) , unary | primary ;
primary        = NUMBER | STRING | "true" | "false" | IDENT | "(" , expression , ")" ;
```

---

## 9. Teacher Viva Questions & Technical Answers

#### Q1: What is a Pratt Parser and why was it chosen over standard recursive descent?
> **Answer:** A Pratt parser (Top-Down Operator Precedence) binds operators using numerical precedence values ("binding power"). Standard recursive descent requires writing separate functions for every single grammar tier (`parseTerm`, `parseFactor`, `parseEquality`, etc.), resulting in deep call stacks and maintenance overhead. Pratt parsing parses all binary and unary expressions in a single compact while-loop in $O(N)$ time with zero grammar ambiguity.

#### Q2: Why is the Bytecode VM faster than the Tree-Walk Interpreter?
> **Answer:** 
> 1. **Cache Locality:** The VM executes instructions stored in a contiguous `std::vector<Instruction>`, maximizing CPU L1/L2 cache hits. The interpreter traverses scattered pointer nodes across the heap.
> 2. **Loop Overhead:** The interpreter must re-traverse the AST on every loop cycle. The VM compiles once and executes flat linear jumps.
> 3. **Variable Access:** The interpreter performs string hash lookups (`std::unordered_map`) on every variable access. The VM accesses `vars[slot]` via direct integer array indexing in constant $O(1)$ time.

#### Q3: How does the VM evaluate `(x + 3) * 2` on a stack?
> **Answer:** The compiler outputs instructions in Postfix (Reverse Polish) order:
> 1. `LOAD 0` (pushes variable `x`)
> 2. `PUSH 3` (pushes literal `3`)
> 3. `ADD` (pops `3` and `x`, pushes `x + 3`)
> 4. `PUSH 2` (pushes literal `2`)
> 5. `MUL` (pops `2` and `x + 3`, pushes result)
> No CPU registers are required.

#### Q4: How is backpatching used for loops and conditionals?
> **Answer:** When the compiler emits `JUMP_FALSE` at the start of a `while` loop, the exit destination address is not yet known. The compiler emits a placeholder offset (`0`) and records its position. Once the loop body is fully compiled, the compiler updates ("backpatches") the placeholder with the exact instruction index immediately following the loop body.

#### Q5: How is division by zero handled?
> **Answer:** Before executing `Opcode::DIV` or AST binary `/`, the runtime verifies that the divisor is not `0`. If zero is detected, a custom exception is caught and formatted with source line numbers, halting execution cleanly without crashing the process.

---

## 10. CLI Usage & Verification

### Build
```bash
make
# Compiles src/*.cpp into the native binary 'minilang'
```

### Execution Modes
```bash
# 1. Tree-Walk Interpreter
./minilang examples/hello.ml

# 2. Stack Bytecode Virtual Machine
./minilang examples/loop.ml --vm

# 3. Dual Engine Comparison Mode
./minilang examples/sensor_rule.ml --both
```

### Interactive Web Playground
Launch the local web server:
```bash
python3 -m http.server 8080
```
Open **[http://localhost:8080](http://localhost:8080)** in any modern browser to explore:
* Visual Token Stream
* Interactive N-ary AST Tree
* Bytecode Disassembler
* Steppable VM Stack Debugger
* Dual-Engine Side-by-Side Comparison
* Viva & Teacher Presentation Guide

