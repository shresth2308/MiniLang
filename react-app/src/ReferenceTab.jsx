import React from "react";

export default function ReferenceTab() {
  return (

        <div className="reference-scroll">

          {/*  Interpreter vs VM  */}
          <div className="ref-section">
            <div className="ref-section-title">🔀 Interpreter vs VM — What's the Difference?</div>
            <div style={{"display": "grid", "gridTemplateColumns": "1fr 1fr", "gap": "8px"}}>
              <div className="ref-card" style={{"borderColor": "rgba(154,206,106,0.3)", "flexDirection": "column", "gap": "6px"}}>
                <div style={{"fontSize": "12px", "fontWeight": "700", "color": "var(--accent-green)"}}>🌿 Tree-Walk Interpreter</div>
                <div style={{"fontSize": "12px", "color": "var(--text-secondary)", "lineHeight": "1.6"}}>
                  Walks the AST directly and evaluates each node recursively.<br /><br />
                  ✔ Simpler, no compile step<br />
                  ✔ Easier to implement & debug<br />
                  ✗ Slower — re-traverses tree on every loop<br />
                  ✗ Variables stored in hash map (slower lookup)<br /><br />
                  <span style={{"color": "var(--text-muted)", "fontFamily": "var(--font-mono)", "fontSize": "11px"}}>Source → AST → eval()</span>
                </div>
              </div>
              <div className="ref-card" style={{"borderColor": "rgba(122,162,247,0.3)", "flexDirection": "column", "gap": "6px"}}>
                <div style={{"fontSize": "12px", "fontWeight": "700", "color": "var(--accent-blue)"}}>⚡ Bytecode VM</div>
                <div style={{"fontSize": "12px", "color": "var(--text-secondary)", "lineHeight": "1.6"}}>
                  Compiles AST to flat bytecode, then runs on a stack machine.<br /><br />
                  ✔ Faster execution (O(1) slot access)<br />
                  ✔ Steppable — watch every instruction<br />
                  ✔ Instruction Pointer (IP) tracks position<br />
                  ✗ Extra compile step needed first<br /><br />
                  <span style={{"color": "var(--text-muted)", "fontFamily": "var(--font-mono)", "fontSize": "11px"}}>Source → AST → Bytecode → VM</span>
                </div>
              </div>
            </div>
          </div>

          {/*  19 Concepts  */}
          <div className="ref-section">
            <div className="ref-section-title">📝 Core Concepts (from your notes)</div>
            <div className="ref-card"><div className="ref-card-num">1</div><div className="ref-card-body"><div className="ref-card-title">Lexer</div><div className="ref-card-desc">Breaks source code into meaningful pieces called tokens. Skips whitespace and comments. First stage of the pipeline.</div><div className="ref-card-example">let x = 10 + 20;  →  [LET, IDENT "x", ASSIGN, NUMBER "10", PLUS, NUMBER "20", SEMICOLON]</div></div></div>
            <div className="ref-card"><div className="ref-card-num">2</div><div className="ref-card-body"><div className="ref-card-title">Token</div><div className="ref-card-desc">The smallest meaningful unit of source code. Has a type and a value. e.g. a number, keyword, operator, or identifier.</div></div></div>
            <div className="ref-card"><div className="ref-card-num">3</div><div className="ref-card-body"><div className="ref-card-title">Keyword</div><div className="ref-card-desc">A reserved word with special meaning in the language. Cannot be used as a variable name.</div><div className="ref-card-example">let  if  else  while  print  alert  true  false</div></div></div>
            <div className="ref-card"><div className="ref-card-num">4</div><div className="ref-card-body"><div className="ref-card-title">Identifier</div><div className="ref-card-desc">A variable or name chosen by the programmer. Must start with a letter or underscore.</div><div className="ref-card-example">x   myVar   temperature   result_1</div></div></div>
            <div className="ref-card"><div className="ref-card-num">5</div><div className="ref-card-body"><div className="ref-card-title">Parser (Pratt Parser)</div><div className="ref-card-desc">Arranges tokens according to the grammar rules of MiniLang. Uses a Pratt parser (top-down operator precedence) to handle expressions correctly.</div></div></div>
            <div className="ref-card"><div className="ref-card-num">6</div><div className="ref-card-body"><div className="ref-card-title">Grammar</div><div className="ref-card-desc">A set of rules that define what is valid in MiniLang. e.g. a let declaration must be: <code>let &lt;name&gt; = &lt;expr&gt; ;</code></div><div className="ref-card-example">stmt  → let IDENT = expr ;
       → if ( expr ) block [ else block ]
       → while ( expr ) block
       → print expr ;
expr  → expr OP expr | IDENT | NUMBER | STRING | bool</div></div></div>
            <div className="ref-card"><div className="ref-card-num">7</div><div className="ref-card-body"><div className="ref-card-title">Expression</div><div className="ref-card-desc">A piece of code that evaluates to a value. Can be nested. An expression is a combination of values, operators, and identifiers.</div><div className="ref-card-example">x + 3     x &gt; 10     !flag     "hello"     (a + b) * c</div></div></div>
            <div className="ref-card"><div className="ref-card-num">8</div><div className="ref-card-body"><div className="ref-card-title">Pratt Parser</div><div className="ref-card-desc">A parsing technique where each operator has a "binding power" (precedence). The parser reads left-to-right and decides how tightly each operator binds to its operands. Handles precedence naturally without complex grammar rules.</div></div></div>
            <div className="ref-card"><div className="ref-card-num">9</div><div className="ref-card-body"><div className="ref-card-title">Operator Precedence</div><div className="ref-card-desc">Rules that determine which operator is evaluated first when there are multiple operators in an expression. Higher precedence = evaluated first.</div><div className="ref-card-example">1 + 2 * 3  →  1 + (2 * 3)  =  7   (not (1+2)*3 = 9)</div></div></div>
            <div className="ref-card"><div className="ref-card-num">10</div><div className="ref-card-body"><div className="ref-card-title">AST — Abstract Syntax Tree</div><div className="ref-card-desc">A tree that represents the structure and meaning of your code, removing unnecessary details (parentheses, semicolons, whitespace). Each node is a statement or sub-expression.</div><div className="ref-card-example">10 + 20 * 3  →      +
                       /   \
                     10     *
                           / \
                          20   3</div></div></div>
            <div className="ref-card"><div className="ref-card-num">11</div><div className="ref-card-body"><div className="ref-card-title">Tree-Walk Interpreter</div><div className="ref-card-desc">Executes a program by recursively traversing the AST. For each node, it performs the appropriate action (add two numbers, store a variable, loop, etc.). No compilation needed.</div></div></div>
            <div className="ref-card"><div className="ref-card-num">12</div><div className="ref-card-body"><div className="ref-card-title">Bytecode</div><div className="ref-card-desc">A set of low-level instructions for a virtual machine. More compact and faster to execute than an AST. Similar to assembly language but platform-independent.</div><div className="ref-card-example">PUSH 10        // push 10 onto stack
PUSH 20        // push 20 onto stack
ADD            // pop both, push 30
STORE_LET [0]  // store into slot 0 (variable x)</div></div></div>
            <div className="ref-card"><div className="ref-card-num">13</div><div className="ref-card-body"><div className="ref-card-title">Compiler</div><div className="ref-card-desc">Converts code from one representation to another. Here: MiniLang AST → Bytecode. The compiler traverses the AST and emits corresponding bytecode instructions.</div><div className="ref-card-example">Source Code  →  Compiler  →  Bytecode</div></div></div>
            <div className="ref-card"><div className="ref-card-num">14</div><div className="ref-card-body"><div className="ref-card-title">Op-Code (Opcode)</div><div className="ref-card-desc">A single instruction that the VM understands. Each opcode does exactly one thing.</div><div className="ref-card-example">PUSH  LOAD  STORE  ADD  SUB  MUL  DIV  EQ  LT  JUMP  JUMP_FALSE  PRINT  HALT</div></div></div>
            <div className="ref-card"><div className="ref-card-num">15</div><div className="ref-card-body"><div className="ref-card-title">Virtual Machine (VM)</div><div className="ref-card-desc">A software program that understands and executes bytecode. MiniLang's VM is stack-based: it uses a stack to hold temporary values during computation.</div><div className="ref-card-example">Bytecode  →  VM  →  Execution  →  Output</div></div></div>
            <div className="ref-card"><div className="ref-card-num">16</div><div className="ref-card-body"><div className="ref-card-title">Stack-Based VM</div><div className="ref-card-desc">Uses a stack to perform calculations. Values are pushed on and popped off. No named registers needed — all arithmetic goes through the stack.</div><div className="ref-card-example">10 + 20:
  PUSH 10  → stack: [10]
  PUSH 20  → stack: [10, 20]
  ADD      → pops 10 &amp; 20, pushes 30 → stack: [30]</div></div></div>
            <div className="ref-card"><div className="ref-card-num">17</div><div className="ref-card-body"><div className="ref-card-title">Environment / Variable Storage</div><div className="ref-card-desc">In the Interpreter: an unordered_map (hash table) stores name → value pairs. In the VM: a flat array indexed by slot number for O(1) access.</div><div className="ref-card-example">Interpreter: &#123; "x": 10, "y": 20 &#125;
VM:          vars[0]=10, vars[1]=20   // faster!</div></div></div>
            <div className="ref-card"><div className="ref-card-num">18</div><div className="ref-card-body"><div className="ref-card-title">Instruction Pointer (IP)</div><div className="ref-card-desc">The VM keeps track of which instruction it is currently executing using an integer index called the Instruction Pointer. It increments by 1 after each instruction, except during jumps.</div><div className="ref-card-example">IP=0  PUSH 10
IP=1  PUSH 20
IP=2  ADD
IP=3  STORE_LET [0]
IP=4  HALT</div></div></div>
            <div className="ref-card"><div className="ref-card-num">19</div><div className="ref-card-body"><div className="ref-card-title">Control Flow</div><div className="ref-card-desc">The order in which instructions execute. Normally sequential (IP++), but JUMP and JUMP_FALSE opcodes change the IP to implement if/else and while loops.</div><div className="ref-card-example">JUMP       → IP = target  (unconditional)
JUMP_FALSE → if top-of-stack is falsy: IP = target
             else: IP++  (continue normally)</div></div></div>
          </div>

          {/*  Operator Precedence  */}
          <div className="ref-section">
            <div className="ref-section-title">⬆ Operator Precedence Table (highest binds tightest)</div>
            <table className="prec-table">
              <thead><tr><th>Level</th><th>Operators</th><th>Name</th><th>Example</th></tr></thead>
              <tbody>
                <tr><td className="prec-level">6</td><td className="prec-ops">* /</td><td className="prec-desc">Multiplication / Division</td><td><code style={{"fontFamily": "var(--font-mono)", "fontSize": "11px", "color": "var(--accent-orange)"}}>x * y / z</code></td></tr>
                <tr><td className="prec-level">5</td><td className="prec-ops">+ -</td><td className="prec-desc">Addition / Subtraction</td><td><code style={{"fontFamily": "var(--font-mono)", "fontSize": "11px", "color": "var(--accent-orange)"}}>a + b - c</code></td></tr>
                <tr><td className="prec-level">4</td><td className="prec-ops">&lt; &gt; &lt;= &gt;=</td><td className="prec-desc">Comparison</td><td><code style={{"fontFamily": "var(--font-mono)", "fontSize": "11px", "color": "var(--accent-yellow)"}}>x &lt; 10</code></td></tr>
                <tr><td className="prec-level">3</td><td className="prec-ops">== !=</td><td className="prec-desc">Equality</td><td><code style={{"fontFamily": "var(--font-mono)", "fontSize": "11px", "color": "var(--accent-yellow)"}}>a == b</code></td></tr>
                <tr><td className="prec-level">2</td><td className="prec-ops">&amp;&amp;</td><td className="prec-desc">Logical AND</td><td><code style={{"fontFamily": "var(--font-mono)", "fontSize": "11px", "color": "var(--token-kw)"}}>x &gt; 0 &amp;&amp; y &gt; 0</code></td></tr>
                <tr><td className="prec-level">1</td><td className="prec-ops">||</td><td className="prec-desc">Logical OR</td><td><code style={{"fontFamily": "var(--font-mono)", "fontSize": "11px", "color": "var(--token-kw)"}}>a || b</code></td></tr>
              </tbody>
            </table>
          </div>

          {/*  MiniLang Syntax Quick Reference  */}
          <div className="ref-section">
            <div className="ref-section-title">⌨ MiniLang Syntax Quick Reference</div>
            <div className="ref-card"><div className="ref-card-num">var</div><div className="ref-card-body"><div className="ref-card-title">Variable Declaration</div><div className="ref-card-example">let x = 10;
let name = "Alice";
let flag = true;</div></div></div>
            <div className="ref-card"><div className="ref-card-num">if</div><div className="ref-card-body"><div className="ref-card-title">Conditional</div><div className="ref-card-example">if (x &gt; 10) &#123;
    print "big";
&#125; else &#123;
    print "small";
&#125;</div></div></div>
            <div className="ref-card"><div className="ref-card-num">loop</div><div className="ref-card-body"><div className="ref-card-title">While Loop</div><div className="ref-card-example">let i = 0;
while (i &lt; 5) &#123;
    print i;
    i = i + 1;
&#125;</div></div></div>
            <div className="ref-card"><div className="ref-card-num">out</div><div className="ref-card-body"><div className="ref-card-title">Output</div><div className="ref-card-example">print "Hello!";     // normal output
alert "Danger!";    // [ALERT] prefix output</div></div></div>
            <div className="ref-card"><div className="ref-card-num">//</div><div className="ref-card-body"><div className="ref-card-title">Comments</div><div className="ref-card-example">// This is a comment — ignored by the lexer</div></div></div>
          </div>

        </div>
      
  );
}