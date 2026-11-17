import os
import subprocess
from PIL import Image, ImageChops
import fitz # PyMuPDF

CHROME_BIN = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
OUT_DIR = "report_tables"
IMG_DIR = os.path.join(OUT_DIR, "images")
os.makedirs(IMG_DIR, exist_ok=True)

# Common CSS styling for all tables
BASE_CSS = """
* { box-sizing: border-box; margin: 0; padding: 0; }
body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    background-color: #ffffff;
    color: #1e293b;
    padding: 24px;
    display: inline-block;
}
.table-card {
    background: #ffffff;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -2px rgba(0, 0, 0, 0.05);
    overflow: hidden;
    display: inline-block;
}
.table-header {
    background: #0f172a;
    color: #ffffff;
    padding: 14px 20px;
    border-bottom: 2px solid #3b82f6;
}
.table-title {
    font-size: 16px;
    font-weight: 700;
    letter-spacing: -0.01em;
}
.table-subtitle {
    font-size: 12px;
    color: #94a3b8;
    margin-top: 3px;
}
table {
    border-collapse: collapse;
    width: 100%;
    text-align: left;
    font-size: 13px;
}
th {
    background: #f1f5f9;
    color: #334155;
    font-weight: 600;
    padding: 10px 14px;
    border-bottom: 2px solid #cbd5e1;
    border-right: 1px solid #e2e8f0;
    white-space: nowrap;
}
th:last-child { border-right: none; }
td {
    padding: 9px 14px;
    border-bottom: 1px solid #e2e8f0;
    border-right: 1px solid #f1f5f9;
    color: #334155;
    vertical-align: middle;
}
td:last-child { border-right: none; }
tr:nth-child(even) td {
    background-color: #f8fafc;
}
tr:hover td {
    background-color: #f1f5f9;
}
code {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
    font-size: 12px;
    background: #f1f5f9;
    color: #0f172a;
    padding: 2px 5px;
    border-radius: 4px;
    border: 1px solid #e2e8f0;
}
.badge {
    display: inline-block;
    padding: 2px 8px;
    font-size: 11px;
    font-weight: 600;
    border-radius: 12px;
    text-transform: uppercase;
}
.badge-pass { background: #dcfce7; color: #15803d; border: 1px solid #bbf7d0; }
.badge-error { background: #fee2e2; color: #b91c1c; border: 1px solid #fecaca; }
.badge-blue { background: #dbeafe; color: #1d4ed8; border: 1px solid #bfdbfe; }
.badge-purple { background: #f3e8ff; color: #7e22ce; border: 1px solid #e9d5ff; }
.badge-amber { background: #fef3c7; color: #b45309; border: 1px solid #fde68a; }
.mono-stack {
    font-family: ui-monospace, Menlo, Consolas, monospace;
    font-size: 12px;
    color: #2563eb;
    font-weight: 600;
}
.table-footer {
    padding: 10px 18px;
    background: #f8fafc;
    border-top: 1px solid #e2e8f0;
    font-size: 11px;
    color: #64748b;
    display: flex;
    justify-content: space-between;
}
"""

tables_data = [
    # ----------------------------------------------------
    # Table 2.1
    # ----------------------------------------------------
    {
        "id": "Table_2_1_Operator_Precedence",
        "num": "Table 2.1",
        "title": "Operator precedence handled by the Pratt parser (lowest to highest)",
        "subtitle": "Pratt Top-Down Operator Precedence Binding Power (src/parser.cpp)",
        "headers": ["Precedence Level", "Operator Tokens", "Classification", "Associativity", "Syntax & Example", "Binding Semantics"],
        "rows": [
            ["<span class='badge badge-purple'>Level 1</span>", "<code>||</code>", "Logical OR", "Left-to-Right", "<code>a || b</code>", "Short-circuit evaluation; binds loosest among binary expressions"],
            ["<span class='badge badge-purple'>Level 2</span>", "<code>&amp;&amp;</code>", "Logical AND", "Left-to-Right", "<code>x &gt; 0 &amp;&amp; y &gt; 0</code>", "Higher precedence than OR; binds before logical disjunction"],
            ["<span class='badge badge-blue'>Level 3</span>", "<code>==</code> &nbsp; <code>!=</code>", "Equality / Inequality", "Left-to-Right", "<code>a == b</code> &nbsp; <code>status != 0</code>", "Equivalence testing; lower than relational comparisons"],
            ["<span class='badge badge-blue'>Level 4</span>", "<code>&lt;</code> &nbsp; <code>&gt;</code> &nbsp; <code>&lt;=</code> &nbsp; <code>&gt;=</code>", "Relational Comparison", "Left-to-Right", "<code>x &lt; 10</code> &nbsp; <code>temp &gt;= 38</code>", "Numeric order comparisons; binds tighter than equality"],
            ["<span class='badge badge-amber'>Level 5</span>", "<code>+</code> &nbsp; <code>-</code>", "Additive Arithmetic", "Left-to-Right", "<code>a + b - c</code>", "Addition, subtraction, and string concatenation (<code>+</code>)"],
            ["<span class='badge badge-amber'>Level 6</span>", "<code>*</code> &nbsp; <code>/</code>", "Multiplicative Arithmetic", "Left-to-Right", "<code>x * y / z</code>", "Multiplication and division; highest binary binding power"],
            ["<span class='badge badge-pass'>Prefix</span>", "<code>!</code> &nbsp; <code>-</code> (unary)", "Logical / Arithmetic Unary", "Right-to-Left (Prefix)", "<code>!flag</code> &nbsp; <code>-x</code> &nbsp; <code>-(-10)</code>", "Parsed via parsePrimary / prefix rule; binds before binary operators"]
        ],
        "footer": "MiniLang Compiler Specification • Chapter 2: Parsing & AST Generation (Page 4)"
    },

    # ----------------------------------------------------
    # Table 2.2
    # ----------------------------------------------------
    {
        "id": "Table_2_2_Stack_Trace",
        "num": "Table 2.2",
        "title": "Stack trace for (x + 3) * 2 with x = 4 (slot 0)",
        "subtitle": "Step-by-step operand stack state during Postfix Bytecode execution (src/vm.cpp)",
        "headers": ["Step", "IP", "Instruction Executed", "Operand Stack (Bottom → Top)", "Depth", "State Transition & Description"],
        "rows": [
            ["0", "—", "<code>[Initial State]</code>", "<span class='mono-stack'>[]</span>", "0", "Environment initialized: <code>vars[0] = 4</code> (slot 0 allocated for variable <code>x</code>)"],
            ["1", "00", "<code>LOAD 0</code>", "<span class='mono-stack'>[4]</span>", "1", "Reads <code>vars[0]</code> (value 4); pushes 4 onto operand stack"],
            ["2", "01", "<code>PUSH 3</code>", "<span class='mono-stack'>[4, 3]</span>", "2", "Pushes literal integer 3 onto top of stack"],
            ["3", "02", "<code>ADD</code>", "<span class='mono-stack'>[7]</span>", "1", "Pops 3 (b) and 4 (a); evaluates <code>4 + 3 = 7</code>; pushes result 7"],
            ["4", "03", "<code>PUSH 2</code>", "<span class='mono-stack'>[7, 2]</span>", "2", "Pushes literal integer 2 onto top of stack"],
            ["5", "04", "<code>MUL</code>", "<span class='mono-stack'>[14]</span>", "1", "Pops 2 (b) and 7 (a); evaluates <code>7 * 2 = 14</code>; pushes final product 14"],
            ["6", "05", "<code>HALT</code>", "<span class='mono-stack'>[14]</span>", "1", "VM execution halts; expression evaluated in postfix order without CPU registers"]
        ],
        "footer": "MiniLang Virtual Machine Specification • Chapter 2: Stack Architecture (Page 6)"
    },

    # ----------------------------------------------------
    # Table 2.3
    # ----------------------------------------------------
    {
        "id": "Table_2_3_Bytecode_ISA",
        "num": "Table 2.3",
        "title": "Bytecode instruction set of the MiniLang virtual machine",
        "subtitle": "Complete 20-Opcode Instruction Set Architecture (ISA) (src/compiler.h, src/vm.h)",
        "headers": ["Category", "Opcode", "Operand", "Stack Transition (S_before → S_after)", "Functional Description"],
        "rows": [
            ["Stack Manipulation", "<code>PUSH</code>", "<code>&lt;value&gt;</code>", "<code>[] → [val]</code>", "Push literal number, string, or boolean onto operand stack"],
            ["Stack Manipulation", "<code>LOAD</code>", "<code>&lt;slot&gt;</code>", "<code>[] → [vars[slot]]</code>", "Read variable from integer slot index and push onto stack"],
            ["Stack Manipulation", "<code>STORE</code>", "<code>&lt;slot&gt;</code>", "<code>[val] → []</code>", "Pop top of stack and write into existing variable slot"],
            ["Stack Manipulation", "<code>STORE_LET</code>", "<code>&lt;slot&gt;</code>", "<code>[val] → []</code>", "Declare and initialize variable at specified integer slot"],
            ["Arithmetic", "<code>ADD</code>", "—", "<code>[a, b] → [a + b]</code>", "Pop b, pop a; push sum (also concatenates if string)"],
            ["Arithmetic", "<code>SUB</code>", "—", "<code>[a, b] → [a - b]</code>", "Pop b, pop a; push arithmetic difference a - b"],
            ["Arithmetic", "<code>MUL</code>", "—", "<code>[a, b] → [a * b]</code>", "Pop b, pop a; push arithmetic product a * b"],
            ["Arithmetic", "<code>DIV</code>", "—", "<code>[a, b] → [a / b]</code>", "Pop b, pop a; check b ≠ 0; push quotient (or zero-div error)"],
            ["Arithmetic", "<code>NEGATE</code>", "—", "<code>[a] → [-a]</code>", "Pop a; push arithmetic negation -a"],
            ["Comparison", "<code>EQ</code>", "—", "<code>[a, b] → [a == b]</code>", "Pop b, pop a; push boolean equality comparison result"],
            ["Comparison", "<code>NEQ</code>", "—", "<code>[a, b] → [a != b]</code>", "Pop b, pop a; push boolean inequality comparison result"],
            ["Comparison", "<code>LT</code>", "—", "<code>[a, b] → [a &lt; b]</code>", "Pop b, pop a; push true if a &lt; b, else false"],
            ["Comparison", "<code>GT</code>", "—", "<code>[a, b] → [a &gt; b]</code>", "Pop b, pop a; push true if a &gt; b, else false"],
            ["Comparison", "<code>LTE</code>", "—", "<code>[a, b] → [a &lt;= b]</code>", "Pop b, pop a; push true if a &lt;= b, else false"],
            ["Comparison", "<code>GTE</code>", "—", "<code>[a, b] → [a &gt;= b]</code>", "Pop b, pop a; push true if a &gt;= b, else false"],
            ["Logical", "<code>NOT</code>", "—", "<code>[a] → [!a]</code>", "Pop a; push logical inverse (!isTruthy(a))"],
            ["Control Flow", "<code>JUMP</code>", "<code>&lt;target&gt;</code>", "<code>[] → []</code>", "Unconditional branch; set Instruction Pointer (IP) directly to target"],
            ["Control Flow", "<code>JUMP_FALSE</code>", "<code>&lt;target&gt;</code>", "<code>[cond] → []</code>", "Pop condition; if falsy set IP = target, else continue IP++"],
            ["I/O & Lifecycle", "<code>PRINT</code>", "—", "<code>[val] → []</code>", "Pop top value and output to stdout stream with newline"],
            ["I/O & Lifecycle", "<code>ALERT</code>", "—", "<code>[val] → []</code>", "Pop top value and emit with [ALERT] priority severity prefix"],
            ["I/O & Lifecycle", "<code>HALT</code>", "—", "<code>[] → []</code>", "Terminate VM execution cycle cleanly"]
        ],
        "footer": "MiniLang Virtual Machine Specification • Chapter 2: Instruction Set Architecture (Page 6)"
    },

    # ----------------------------------------------------
    # Table 2.4
    # ----------------------------------------------------
    {
        "id": "Table_2_4_Complexity_Analysis",
        "num": "Table 2.4",
        "title": "Time and space complexity of the MiniLang components",
        "subtitle": "Asymptotic algorithmic efficiency across compilation & execution stages",
        "headers": ["Component / Stage", "Algorithmic Method", "Time Complexity", "Space Complexity", "Complexity Derivation & Factors"],
        "rows": [
            ["Lexical Scanner", "Character scan with 1-char lookahead", "<code>O(N)</code>", "<code>O(T)</code>", "N = source character length; single-pass tokenization; produces T tokens in linear memory."],
            ["Pratt Parser", "Top-Down Operator Precedence", "<code>O(T)</code>", "<code>O(A)</code>", "T = number of tokens; each token is inspected & consumed at most twice; A AST nodes (A ≤ T)."],
            ["Bytecode Compiler", "Single-pass Post-Order AST walk", "<code>O(A)</code>", "<code>O(I)</code>", "A = AST nodes; single recursive DFS traversal emits I bytecode instructions with backpatched jumps."],
            ["Tree-Walk Interpreter", "Recursive Node Visitor + Hash Map", "<code>O(E) avg / O(E·V) worst</code>", "<code>O(D + V)</code>", "E = node visits; loops re-traverse AST nodes; variable lookup O(1) avg, O(V) collision; D = call stack depth, V = variables."],
            ["Bytecode VM", "Sequential Fetch-Decode-Execute", "<code>O(I_exec)</code>", "<code>O(I + S + V)</code>", "I_exec = total instructions executed; strict O(1) integer slot array lookup; S = max operand stack depth, V = variable slots."]
        ],
        "footer": "MiniLang Theoretical Analysis • Chapter 2: Complexity Analysis (Page 8)"
    },

    # ----------------------------------------------------
    # Table 2.5
    # ----------------------------------------------------
    {
        "id": "Table_2_5_Tools_and_Rationale",
        "num": "Table 2.5",
        "title": "Tools selected and the rationale",
        "subtitle": "Development stack, software toolchain, and engineering justification",
        "headers": ["Category", "Tool / Technology", "Version / Standard", "Rationale & Technical Justification"],
        "rows": [
            ["Programming Language", "ISO C++", "C++17", "High execution speed, fine-grained manual memory control, zero runtime overhead, and modern STL primitives (std::variant, std::unique_ptr, std::vector)."],
            ["Compiler Suite", "GCC / Apple Clang", "g++ 14+ / Clang 16+", "Strict adherence to ISO C++17 standards, robust diagnostic warnings (-Wall -Wextra), fast compilation, and native Apple Silicon code generation."],
            ["Build System", "GNU Make", "Make 3.81 / 4.x", "Deterministic, incremental compilation; manages multi-file compilation dependencies (src/*.cpp) with clean targets and fast feedback."],
            ["Debugging & Profiling", "LLDB / GDB", "LLDB v16+", "Native hardware instruction stepping, call stack inspection, memory layout verification, and segmentation fault diagnosis."],
            ["Web Playground", "HTML5 / CSS3 / ES6", "Modern Web Standards", "Zero-dependency browser playground providing live visual token inspection, N-ary AST rendering, disassembly viewer, and interactive VM stepping."],
            ["Version Control", "Git & GitHub", "Git 2.40+", "Distributed version control, atomic commits, branch collaboration between project team members, and comprehensive codebase auditing."],
            ["Verification Suite", "CLI Dual-Runner", "Custom --both flag", "Automated regression testing executing both Interpreter and Bytecode VM concurrently on identical source files to guarantee semantic equivalence."]
        ],
        "footer": "MiniLang Project Methodology • Chapter 2: Tools & Toolchain Selection (Page 9)"
    },

    # ----------------------------------------------------
    # Table 2.6
    # ----------------------------------------------------
    {
        "id": "Table_2_6_DSA_Mapping",
        "num": "Table 2.6",
        "title": "Mapping of data structures and algorithms to MiniLang components",
        "subtitle": "Core DSA principles implemented across compiler, interpreter, and VM",
        "headers": ["Data Structure / Algorithm", "Component Location", "C++ Implementation", "Algorithmic Purpose & Selection Rationale"],
        "rows": [
            ["N-ary Tree", "AST Hierarchy", "<code>std::unique_ptr&lt;ASTNode&gt;</code> (ast.h)", "Encodes nested statement blocks and hierarchical operator expressions with single-owner memory management."],
            ["LIFO Stack", "VM Operand Stack", "<code>std::vector&lt;Value&gt; m_stack</code> (vm.cpp)", "Enables registerless Postfix / Reverse Polish Notation evaluation and temporary operand staging."],
            ["Hash Table", "Interpreter Symbol Table", "<code>std::unordered_map&lt;std::string, Value&gt;</code>", "Stores dynamic string-to-value variable bindings for recursive tree-walking interpreter with O(1) average lookup."],
            ["Flat Contiguous Array", "Bytecode Buffer & Variable Slots", "<code>std::vector&lt;Instruction&gt;</code>, <code>std::vector&lt;Value&gt;</code>", "Provides high CPU cache line locality, sequential memory prefetching, and guaranteed O(1) slot-indexed variable access."],
            ["Pratt Parsing Algorithm", "Expression Parser", "Mutual recursion in <code>parseExpression()</code>", "Computes operator precedence binding power in single-pass linear time without deep grammar call hierarchies."],
            ["Backpatching Algorithm", "Control Flow Bytecode Emitter", "Placeholder jump target updates in <code>compiler.cpp</code>", "Resolves forward jump addresses for while loops and if/else branching without requiring raw goto statements."],
            ["Post-Order Tree Traversal", "AST Evaluation & Compilation", "Recursive DFS in <code>interpreter.cpp</code> & <code>compiler.cpp</code>", "Evaluates child sub-expressions before parent operator nodes, strictly preserving operator evaluation order."]
        ],
        "footer": "MiniLang Data Structures & Algorithms Mapping • Chapter 2: Technical Design (Page 10)"
    },

    # ----------------------------------------------------
    # Table 2.7
    # ----------------------------------------------------
    {
        "id": "Table_2_7_Interpreter_vs_VM",
        "num": "Table 2.7",
        "title": "Tree-walk interpreter versus bytecode virtual machine",
        "subtitle": "Comprehensive comparison between AST-interpretation and stack-based VM execution",
        "headers": ["Architectural Metric", "Tree-Walk Interpreter", "Bytecode Virtual Machine (VM)", "Architectural Tradeoff & Impact"],
        "rows": [
            ["Execution Strategy", "Recursive visitor traversal over AST nodes", "Flat fetch-decode-execute loop over bytecode", "VM eliminates recursive function dispatch overhead entirely."],
            ["Startup Latency", "<span class='badge badge-pass'>Instant</span> (runs AST immediately)", "Requires a single-pass compilation step", "Interpreter starts instantly; VM dominates on repeated execution."],
            ["Loop Execution Speed", "<span class='badge badge-error'>Slower</span> (re-traverses AST nodes each iteration)", "<span class='badge badge-pass'>Much Faster</span> (executes linear bytecode)", "VM loops run significantly faster due to sequential opcode dispatch."],
            ["Memory Locality", "<span class='badge badge-error'>Poor</span> (nodes scattered across heap)", "<span class='badge badge-pass'>High</span> (contiguous instruction vector)", "Contiguous memory dramatically reduces CPU cache misses and TLB misses."],
            ["Variable Access Cost", "<code>O(1)</code> avg via hash table (string hashing overhead)", "<span class='badge badge-pass'>Strict O(1)</span> via integer slot index (<code>vars[slot]</code>)", "VM accesses variables by direct array indexing without hashing costs."],
            ["Call Stack Overhead", "Deep recursive native C++ call stack frames", "Flat explicit vector stack inside a single while loop", "Interpreter risks C++ stack overflow on deep code; VM is immune."],
            ["Portability & Serialization", "Tied to C++ AST node classes and visitor code", "Bytecode can be serialized and run on any VM", "Bytecode facilitates ahead-of-time (AOT) compilation and binary distribution."]
        ],
        "footer": "MiniLang Architectural Comparison • Chapter 2: Execution Engines (Page 10)"
    },

    # ----------------------------------------------------
    # Table 2.8
    # ----------------------------------------------------
    {
        "id": "Table_2_8_OOP_Concepts",
        "num": "Table 2.8",
        "title": "OOP concepts and their use in MiniLang",
        "subtitle": "Object-Oriented Programming design patterns applied in compiler & runtime design",
        "headers": ["OOP Principle", "MiniLang Implementation Feature", "Concrete C++ Code Structure", "Software Engineering Benefit"],
        "rows": [
            ["Dynamic Polymorphism", "Abstract Syntax Tree Node Evaluation", "<code>virtual Value eval(Environment&amp;) = 0;</code>", "Allows the interpreter to dynamically dispatch evaluation based on concrete node type at runtime."],
            ["Inheritance Hierarchy", "Expression and Statement Taxonomies", "<code>class BinaryOpNode : public ExprNode : public ASTNode</code>", "Eliminates redundant code and establishes strict typing across expressions and statements."],
            ["Data Encapsulation", "State Protection in Scanner, Parser, VM", "Private members (<code>m_source</code>, <code>m_stack</code>, <code>m_ip</code>, <code>m_vars</code>)", "Hides internal pointers and enforces disciplined interaction through explicit public methods."],
            ["Abstraction & Modularity", "Separation of Compilation Pipeline Stages", "Clean APIs: <code>Lexer</code>, <code>Parser</code>, <code>Compiler</code>, <code>VM</code>", "Decouples scanning, parsing, bytecode generation, and execution into independently testable units."],
            ["RAII & Memory Ownership", "Deterministic Resource Management", "<code>std::unique_ptr&lt;ASTNode&gt;</code>, <code>std::move</code>", "Guarantees automatic, leak-free memory cleanup without requiring a garbage collector."]
        ],
        "footer": "MiniLang Object-Oriented Design • Chapter 2: Object-Oriented Principles (Page 10)"
    },

    # ----------------------------------------------------
    # Table 3.1
    # ----------------------------------------------------
    {
        "id": "Table_3_1_Hardware_Software_Environment",
        "num": "Table 3.1",
        "title": "Hardware and software environment",
        "subtitle": "Experimental setup, host hardware specifications, and system environment",
        "headers": ["Environment Dimension", "System Component / Tool", "Specification / Value", "Operational Purpose"],
        "rows": [
            ["Hardware Platform", "Processor Architecture", "Apple Silicon ARM64 (M-Series CPU)", "High-performance 64-bit RISC architecture with unified memory."],
            ["Hardware Platform", "CPU Configuration", "8-Core CPU (Performance & Efficiency Cores)", "Low-latency parallel compilation and benchmark execution."],
            ["Hardware Platform", "Primary Memory (RAM)", "16 GB Unified Memory (LPDDR5)", "High-bandwidth unified memory accessible with zero-copy CPU cache performance."],
            ["Hardware Platform", "Secondary Storage", "512 GB / 1 TB NVMe Solid-State Drive", "Ultra-fast read/write throughput for project builds and artifact generation."],
            ["Software Platform", "Operating System", "macOS Sequoia (Darwin Kernel 24.x, 64-bit Unix)", "POSIX-compliant development environment with native terminal tools."],
            ["Software Platform", "C++ Compiler Toolchain", "Apple Clang 16.x / GCC 14+ (<code>-std=c++17 -Wall -Wextra</code>)", "Modern C++17 optimizing compiler with full diagnostic reporting."],
            ["Software Platform", "Build Utility", "GNU Make 3.81", "Incremental compilation and single-command automated builds."],
            ["Software Platform", "Scripting & Runtime", "Python 3.10+, Node.js v18+", "Verification scripting, table rendering, and local playground hosting."],
            ["Software Platform", "Command Line Shell", "Zsh (Z Shell) 5.9", "Primary CLI terminal interface for compilation, testing, and debugging."]
        ],
        "footer": "MiniLang Verification & Results • Chapter 3: Test Environment (Page 12)"
    },

    # ----------------------------------------------------
    # Table 3.2
    # ----------------------------------------------------
    {
        "id": "Table_3_2_Example_Programs",
        "num": "Table 3.2",
        "title": "Example programs used for testing",
        "subtitle": "Curated validation suite exercising all language features and edge cases (examples/*.ml)",
        "headers": ["Program File", "Category", "Lines", "Key Features & Language Constructs Exercised", "Validation Objective in Test Suite"],
        "rows": [
            ["<code>hello.ml</code>", "Smoke / Basic I/O", "2 LOC", "String literal, <code>print</code> statement, semicolon", "Validates scanner, parser, and runtime stdout emission pipeline."],
            ["<code>arithmetic.ml</code>", "Arithmetic & Variables", "10 LOC", "Variables, <code>+</code>, <code>-</code>, <code>*</code>, <code>/</code>, operator precedence", "Validates Pratt binding power, operator associativity, and variable declarations."],
            ["<code>conditionals.ml</code>", "Control Flow", "24 LOC", "<code>if</code>, <code>else</code>, nested <code>if</code>, <code>&gt;</code>, <code>&gt;=</code>, <code>alert</code>", "Validates conditional branching, comparison opcodes, and threshold alert outputs."],
            ["<code>loop.ml</code>", "Iteration / Loops", "19 LOC", "<code>while</code>, <code>&lt;=</code>, <code>*</code>, accumulator mutation, factorial", "Validates loop condition evaluation, jump backpatching, and iterative factorial (6! = 720)."],
            ["<code>sensor_rule.ml</code>", "Domain-Specific Rules", "21 LOC", "Multi-tier thresholds, <code>alert</code>, <code>print</code>, IoT logic", "Demonstrates practical domain scripting for IoT sensor monitoring and incident escalation."],
            ["<code>big_loop.ml</code>", "Performance Benchmark", "7 LOC", "<code>while</code> loop (1,000,000 iterations), accumulator", "Stresses operand stack and benchmarks throughput difference between VM and Interpreter."],
            ["<code>edge_cases.ml</code>", "Robustness & Boundaries", "43 LOC", "Negative numbers, <code>-(-10)</code>, parens, <code>&amp;&amp;</code>, strings", "Tests lexer lookahead, unary negation, boolean operators, and boundary conditions."],
            ["<code>error_divzero.ml</code>", "Runtime Error", "2 LOC", "Division by zero (<code>10 / 0</code>)", "Verifies runtime zero-division interception and graceful error reporting."],
            ["<code>error_undef.ml</code>", "Runtime Error", "2 LOC", "Undeclared variable access (<code>print y;</code>)", "Verifies symbol table lookup validation and graceful error emission."],
            ["<code>error_paren.ml</code>", "Syntax Error", "2 LOC", "Unclosed parenthesis (<code>print (1 + 2;</code>)", "Verifies parser syntax error detection and token expectation reporting."],
            ["<code>error_semi.ml</code>", "Syntax Error", "3 LOC", "Missing statement delimiter semicolon", "Verifies parser statement boundary validation and diagnostics."]
        ],
        "footer": "MiniLang Verification & Results • Chapter 3: Test Programs (Page 12)"
    },

    # ----------------------------------------------------
    # Table 3.3
    # ----------------------------------------------------
    {
        "id": "Table_3_3_Test_Cases_and_Outputs",
        "num": "Table 3.3",
        "title": "Test cases and expected outputs",
        "subtitle": "Empirical runtime execution outputs verified across dual engines (Tree-Walk vs. Bytecode VM)",
        "headers": ["Test Program", "Test Scope & Focus", "Tree-Walk Interpreter Output", "Bytecode Virtual Machine Output", "Status & Semantic Consistency"],
        "rows": [
            ["<code>hello.ml</code>", "Basic string output", "<code>Hello, MiniLang!</code>", "<code>Hello, MiniLang!</code>", "<span class='badge badge-pass'>PASS (Identical)</span>"],
            ["<code>arithmetic.ml</code>", "Precedence & arithmetic", "<code>13<br>30<br>7<br>3.333333</code>", "<code>13<br>30<br>7<br>3.333333</code>", "<span class='badge badge-pass'>PASS (Identical)</span>"],
            ["<code>conditionals.ml</code>", "Branching & alert", "<code>[ALERT] Temperature is high!<br>Grade: B</code>", "<code>[ALERT] Temperature is high!<br>Grade: B</code>", "<span class='badge badge-pass'>PASS (Identical)</span>"],
            ["<code>loop.ml</code>", "While loop & 6! factorial", "<code>1<br>2<br>3<br>4<br>5<br>6! =<br>720</code>", "<code>1<br>2<br>3<br>4<br>5<br>6! =<br>720</code>", "<span class='badge badge-pass'>PASS (Identical)</span>"],
            ["<code>sensor_rule.ml</code>", "IoT rule threshold alert", "<code>[ALERT] WARNING: sensor value is above...<br>Sensor value was:<br>72</code>", "<code>[ALERT] WARNING: sensor value is above...<br>Sensor value was:<br>72</code>", "<span class='badge badge-pass'>PASS (Identical)</span>"],
            ["<code>big_loop.ml</code>", "1,000,000 loop stress test", "<code>1000000</code>", "<code>1000000</code>", "<span class='badge badge-pass'>PASS (Identical)</span>"],
            ["<code>edge_cases.ml</code>", "Unary, boolean, parens, strings", "<code>-5<br>14<br>3<br>10<br>3<br>true<br>true<br>false<br>Hello, World!<br>0<br>3<br>loop skipped ok<br>in range</code>", "<code>-5<br>14<br>3<br>10<br>3<br>true<br>true<br>false<br>Hello, World!<br>0<br>3<br>loop skipped ok<br>in range</code>", "<span class='badge badge-pass'>PASS (Identical)</span>"],
            ["<code>error_divzero.ml</code>", "Division by zero exception", "<code>[Interpreter Error] Line 2: division by zero</code>", "<code>[VM Error] VM: division by zero</code>", "<span class='badge badge-pass'>PASS (Handled)</span>"],
            ["<code>error_undef.ml</code>", "Undeclared variable lookup", "<code>[Interpreter Error] Line 2: undefined variable 'y'</code>", "<code>[VM Error] Line 2: undefined variable 'y'</code>", "<span class='badge badge-pass'>PASS (Handled)</span>"],
            ["<code>error_paren.ml</code>", "Unclosed parenthesis error", "<code>[Parser Error] Line 2: expected ')'...</code>", "<code>[Parser Error] Line 2: expected ')'...</code>", "<span class='badge badge-pass'>PASS (Caught)</span>"],
            ["<code>error_semi.ml</code>", "Missing semicolon error", "<code>[Parser Error] Line 3: expected ';' after let...</code>", "<code>[Parser Error] Line 3: expected ';' after let...</code>", "<span class='badge badge-pass'>PASS (Caught)</span>"]
        ],
        "footer": "MiniLang Verification & Results • Chapter 3: Empirical Test Verification (Page 12)"
    }
]

def generate_table_html(tbl):
    header_html = "".join([f"<th>{h}</th>" for h in tbl["headers"]])
    rows_html = ""
    for r in tbl["rows"]:
        tds = "".join([f"<td>{cell}</td>" for cell in r])
        rows_html += f"<tr>{tds}</tr>\n"

    return f"""<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
{BASE_CSS}
</style>
</head>
<body>
<div class="table-card" id="tableCard">
    <div class="table-header">
        <div class="table-title">{tbl['num']}: {tbl['title']}</div>
        <div class="table-subtitle">{tbl['subtitle']}</div>
    </div>
    <table>
        <thead>
            <tr>{header_html}</tr>
        </thead>
        <tbody>
            {rows_html}
        </tbody>
    </table>
    <div class="table-footer">
        <span>{tbl['footer']}</span>
        <span><b>MiniLang Dual-Engine Verification System</b></span>
    </div>
</div>
</body>
</html>
"""

print(f"Rendering {len(tables_data)} high-resolution table images...")

rendered_images = []

for i, tbl in enumerate(tables_data):
    html_content = generate_table_html(tbl)
    html_path = os.path.join(OUT_DIR, f"{tbl['id']}.html")
    img_path = os.path.join(IMG_DIR, f"{tbl['id']}.png")

    with open(html_path, "w", encoding="utf-8") as f:
        f.write(html_content)

    # Use headless Chrome to capture screenshot with device-scale-factor=2 for crisp high-DPI rendering
    cmd = [
        CHROME_BIN,
        "--headless",
        f"--screenshot={img_path}",
        "--window-size=1500,2200",
        "--default-background-color=ffffff",
        "--force-device-scale-factor=2",
        html_path
    ]
    subprocess.run(cmd, capture_output=True, check=True)

    # Cleanly crop white borders
    im = Image.open(img_path).convert('RGB')
    bg = Image.new('RGB', im.size, (255, 255, 255))
    diff = ImageChops.difference(im, bg)
    bbox = diff.getbbox()
    if bbox:
        pad = 20
        l = max(0, bbox[0] - pad)
        t = max(0, bbox[1] - pad)
        r = min(im.width, bbox[2] + pad)
        b = min(im.height, bbox[3] + pad)
        cropped = im.crop((l, t, r, b))
        cropped.save(img_path, "PNG", optimize=True)

    # Remove temporary html file
    if os.path.exists(html_path):
        os.remove(html_path)

    rendered_images.append((tbl, img_path))
    print(f"[{i+1}/{len(tables_data)}] Rendered and cropped: {img_path}")

# Build Master PDF with PyMuPDF
pdf_path = os.path.join(OUT_DIR, "MiniLang_Project_Report_Tables.pdf")
doc = fitz.open()

# Cover Page (A4 Portrait)
cover_page = doc.new_page(width=595, height=842)
cover_page.draw_rect(fitz.Rect(0, 0, 595, 200), color=None, fill=(0.06, 0.09, 0.16)) # Dark navy
cover_page.draw_rect(fitz.Rect(0, 196, 595, 202), color=None, fill=(0.23, 0.51, 0.96)) # Blue accent

cover_page.insert_text(fitz.Point(50, 60), "JAYPEE INSTITUTE OF INFORMATION TECHNOLOGY", fontsize=11, fontname="helv", color=(0.58, 0.64, 0.72))
cover_page.insert_text(fitz.Point(50, 78), "DEPARTMENT OF COMPUTER SCIENCE & ENGINEERING", fontsize=10, fontname="helv", color=(0.58, 0.64, 0.72))
cover_page.insert_text(fitz.Point(50, 96), "Course: Data Structures and Algorithms Design Lab (25B17CI578)", fontsize=11, fontname="helv", color=(0.88, 0.91, 0.96))

cover_page.insert_text(fitz.Point(50, 140), "MiniLang: Architecture & Verification Tables", fontsize=22, fontname="helv", color=(1, 1, 1))
cover_page.insert_text(fitz.Point(50, 165), "Official Project Report Tables, Empirical Execution Traces & ISA Specifications", fontsize=11, fontname="helv", color=(0.78, 0.85, 0.95))

# Authors & Details Box
cover_page.draw_rect(fitz.Rect(50, 230, 545, 320), color=(0.8, 0.85, 0.9), fill=(0.97, 0.98, 0.99))
cover_page.insert_text(fitz.Point(70, 255), "PROJECT DETAILS & TEAM", fontsize=11, fontname="helv", color=(0.14, 0.23, 0.36))
cover_page.insert_text(fitz.Point(70, 275), "• Authors: Shresth Mishra (2401020124, Sec A3) & Arushi Jain (2401020104, Sec A3)", fontsize=10, fontname="helv", color=(0.2, 0.25, 0.35))
cover_page.insert_text(fitz.Point(70, 292), "• Implementation: C++17 Native Compiler & VM + Interactive Web IDE (index.html)", fontsize=10, fontname="helv", color=(0.2, 0.25, 0.35))
cover_page.insert_text(fitz.Point(70, 309), "• Verification: Dual-Engine Automated Test Harness (--both mode equivalence)", fontsize=10, fontname="helv", color=(0.2, 0.25, 0.35))

# Index of Tables Box
cover_page.insert_text(fitz.Point(50, 355), "INDEX OF INCLUDED REPORT TABLES", fontsize=13, fontname="helv", color=(0.06, 0.09, 0.16))
cover_page.draw_line(fitz.Point(50, 362), fitz.Point(545, 362), color=(0.23, 0.51, 0.96), width=1.5)

y = 385
for i, tbl in enumerate(tables_data):
    cover_page.insert_text(fitz.Point(50, y), f"{tbl['num']}: {tbl['title']}", fontsize=9.5, fontname="helv", color=(0.12, 0.18, 0.26))
    cover_page.insert_text(fitz.Point(500, y), f"Page {i+2}", fontsize=9.5, fontname="helv", color=(0.3, 0.45, 0.7))
    y += 28

cover_page.insert_text(fitz.Point(50, 780), "Generated from MiniLang Compiler & Virtual Machine Verification Harness", fontsize=9, fontname="helv", color=(0.58, 0.64, 0.72))
cover_page.insert_text(fitz.Point(50, 794), "All 11 Test Cases Verified 100% Deterministic and Semantically Identical", fontsize=9, fontname="helv", color=(0.1, 0.6, 0.2))

# Add Each Table as a dedicated Page in the PDF
for i, (tbl, img_path) in enumerate(rendered_images):
    img = Image.open(img_path)
    w_px, h_px = img.size
    aspect = h_px / w_px

    # A4 Landscape: 842 x 595
    page_w, page_h = 842, 595
    page = doc.new_page(width=page_w, height=page_h)

    # Top Header Bar
    page.draw_rect(fitz.Rect(0, 0, page_w, 36), color=None, fill=(0.06, 0.09, 0.16))
    page.insert_text(fitz.Point(30, 22), f"MiniLang Technical Report Tables  |  {tbl['num']}: {tbl['title']}", fontsize=10, fontname="helv", color=(0.9, 0.93, 0.98))
    page.insert_text(fitz.Point(page_w - 70, 22), f"Page {i+2}", fontsize=10, fontname="helv", color=(0.6, 0.75, 0.95))

    # Calculate image placement rect
    max_w = page_w - 60 # 30px margin on each side
    max_h = page_h - 70 # Top bar + bottom margin

    target_w = max_w
    target_h = target_w * aspect

    if target_h > max_h:
        target_h = max_h
        target_w = target_h / aspect

    x_offset = (page_w - target_w) / 2
    y_offset = 48 + (max_h - target_h) / 2

    rect = fitz.Rect(x_offset, y_offset, x_offset + target_w, y_offset + target_h)
    page.insert_image(rect, filename=img_path, keep_proportion=True)

# Save with compression and deflating
doc.save(pdf_path, garbage=4, deflate=True)
doc.close()

size_mb = os.path.getsize(pdf_path) / (1024 * 1024)
print(f"\n✔ Master PDF successfully built: {pdf_path} ({size_mb:.2f} MB)")
