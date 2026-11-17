import React from "react";

export default function PipelineTab({ onSwitchTab, onSetMode }) {
  return (
<div className="tab-panel" id="panel-pipeline">
        <div className="pipeline-scroll">
          <div className="pipeline-flow">
            {/*  Source  */}
            <div className="pipeline-node">
              <div className="pipeline-box active-stage" id="ps-source">
                <div className="pipeline-box-header">
                  <div className="pipeline-step-num">✎</div>
                  <div className="pipeline-box-title">Source Code</div>
                </div>
                <div className="pipeline-box-sub">Your .ml program text</div>
                <div className="pipeline-box-desc">Raw text written in MiniLang. The entry point of the entire pipeline. e.g. <code style={{"color": "var(--accent-orange)"}}>let x = 10; print x;</code></div>
              </div>
            </div>
            <div className="pipeline-arrow"><div className="pipeline-arrow-line"></div><div className="pipeline-arrow-head">▼</div></div>
            {/*  Lexer  */}
            <div className="pipeline-node">
              <div className="pipeline-box" id="ps-lexer" onClick={() => onSwitchTab("tokens")}>
                <div className="pipeline-box-header">
                  <div className="pipeline-step-num">1</div>
                  <div className="pipeline-box-title">Lexer (Tokeniser)</div>
                </div>
                <div className="pipeline-box-sub">lexer.cpp → Token stream</div>
                <div className="pipeline-box-desc">Breaks the raw source text into meaningful <b>tokens</b> — the smallest meaningful units. Skips whitespace and comments. → Click to see Tokens tab.</div>
              </div>
            </div>
            <div className="pipeline-arrow"><div className="pipeline-arrow-line"></div><div className="pipeline-arrow-head">▼</div></div>
            {/*  Tokens  */}
            <div className="pipeline-node">
              <div className="pipeline-box" id="ps-tokens" onClick={() => onSwitchTab("tokens")} style={{"borderColor": "rgba(187,154,247,0.3)"}}>
                <div className="pipeline-box-header">
                  <div className="pipeline-step-num" style={{"color": "var(--accent-purple)"}}>◈</div>
                  <div className="pipeline-box-title">Token Stream</div>
                </div>
                <div className="pipeline-box-sub">[ LET, IDENT "x", ASSIGN, NUMBER "10", SEMICOLON, … ]</div>
                <div className="pipeline-box-desc">Each token has a <b>type</b> (keyword/ident/operator/literal) and a <b>value</b> (the actual text). Keywords: <code style={{"color": "var(--token-kw)"}}>let if while print alert</code>. Identifiers: <code style={{"color": "var(--token-ident)"}}>x myVar</code>.</div>
              </div>
            </div>
            <div className="pipeline-arrow"><div className="pipeline-arrow-line"></div><div className="pipeline-arrow-head">▼</div></div>
            {/*  Parser  */}
            <div className="pipeline-node">
              <div className="pipeline-box" id="ps-parser" onClick={() => onSwitchTab("ast")}>
                <div className="pipeline-box-header">
                  <div className="pipeline-step-num">2</div>
                  <div className="pipeline-box-title">Parser (Pratt Parser)</div>
                </div>
                <div className="pipeline-box-sub">parser.cpp → Abstract Syntax Tree</div>
                <div className="pipeline-box-desc">Arranges tokens into a <b>grammar</b>-based tree using <b>Pratt parsing</b> — a technique that handles operator precedence elegantly. e.g. <code style={{"color": "var(--accent-orange)"}}>10 + 20 * 3</code> becomes <code style={{"color": "var(--accent-cyan)"}}>10 + (20 * 3)</code>.</div>
              </div>
            </div>
            <div className="pipeline-arrow"><div className="pipeline-arrow-line"></div><div className="pipeline-arrow-head">▼</div></div>
            {/*  AST  */}
            <div className="pipeline-node">
              <div className="pipeline-box" id="ps-ast" onClick={() => onSwitchTab("ast")} style={{"borderColor": "rgba(224,175,104,0.3)"}}>
                <div className="pipeline-box-header">
                  <div className="pipeline-step-num" style={{"color": "var(--accent-yellow)"}}>⛉</div>
                  <div className="pipeline-box-title">Abstract Syntax Tree (AST)</div>
                </div>
                <div className="pipeline-box-sub">ast.h — tree of ASTNode structs</div>
                <div className="pipeline-box-desc">A tree representation of the <b>structure and meaning</b> of your code, with unnecessary details (whitespace, parens, semicolons) removed. Each node is a statement or expression.</div>
              </div>
            </div>
            {/*  Split  */}
            <div style={{"width": "100%", "padding": "0"}}>
              <div className="pipeline-split">
                <div className="pipeline-split-label">Choose execution path ↓</div>
                {/*  Interpreter path  */}
                <div className="pipeline-node">
                  <div className="pipeline-box interp" onClick={() => { onSetMode("interpreter"); onSwitchTab("output"); }}>
                    <div className="pipeline-box-header">
                      <div className="pipeline-step-num">3a</div>
                      <div className="pipeline-box-title">Tree-Walk Interpreter</div>
                    </div>
                    <div className="pipeline-box-sub">interpreter.cpp</div>
                    <div className="pipeline-box-desc">Directly walks the AST node-by-node and evaluates each one. <b>Simpler</b>, no compilation step. Variables stored in a hash map (name → value).</div>
                  </div>
                </div>
                {/*  VM path  */}
                <div className="pipeline-node">
                  <div className="pipeline-box vm" onClick={() => { onSetMode("vm"); onSwitchTab("bytecode"); }}>
                    <div className="pipeline-box-header">
                      <div className="pipeline-step-num">3b</div>
                      <div className="pipeline-box-title">Bytecode Compiler</div>
                    </div>
                    <div className="pipeline-box-sub">compiler.cpp</div>
                    <div className="pipeline-box-desc">Traverses the AST and <b>compiles</b> it into a flat list of bytecode instructions (opcodes). Variables get integer slot indices instead of string names.</div>
                  </div>
                </div>
                {/*  Bytecode  */}
                <div style={{"display": "none"}}></div>
                <div className="pipeline-node" style={{"marginTop": "8px"}}>
                  <div className="pipeline-box vm" onClick={() => onSwitchTab("bytecode")}>
                    <div className="pipeline-box-header">
                      <div className="pipeline-step-num">≡</div>
                      <div className="pipeline-box-title">Bytecode</div>
                    </div>
                    <div className="pipeline-box-sub">[ PUSH 10, STORE_LET [0], LOAD [0], PRINT, HALT ]</div>
                    <div className="pipeline-box-desc">Set of low-level opcodes the VM understands: PUSH, LOAD, STORE, ADD, JUMP, etc. The Instruction Pointer (IP) tracks which instruction runs next.</div>
                  </div>
                </div>
                {/*  Stack VM  */}
                <div style={{"display": "none"}}></div>
                <div className="pipeline-node" style={{"marginTop": "8px"}}>
                  <div className="pipeline-box vm" onClick={() => onSwitchTab("vm")}>
                    <div className="pipeline-box-header">
                      <div className="pipeline-step-num">4b</div>
                      <div className="pipeline-box-title">Stack-Based VM</div>
                    </div>
                    <div className="pipeline-box-sub">vm.cpp</div>
                    <div className="pipeline-box-desc">Executes bytecode using an <b>operand stack</b>. e.g. <code style={{"color": "var(--accent-cyan)"}}>10+20</code>: PUSH 10 → PUSH 20 → ADD → stack has 30. <b>Faster</b>: O(1) variable access via slots.</div>
                  </div>
                </div>
              </div>
            </div>
            <div className="pipeline-arrow"><div className="pipeline-arrow-line"></div><div className="pipeline-arrow-head">▼</div></div>
            <div className="pipeline-output-node">
              🖨 Output — <code style={{"color": "var(--accent-green)"}}>print</code> and <code style={{"color": "var(--accent-yellow)"}}>alert</code> results
            </div>
          </div>
        </div>
      </div>
  );
}