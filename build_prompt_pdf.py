import os
import base64
import subprocess
import fitz

IMG_DIR = "report_figures/images"
OUT_PDF = "src/MiniLang_PPT_Generation_Prompt.pdf"
CHROME_BIN = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

def get_base64_img(filename):
    path = os.path.join(IMG_DIR, filename)
    if os.path.exists(path):
        with open(path, "rb") as f:
            data = base64.b64encode(f.read()).decode("utf-8")
            return f"data:image/png;base64,{data}"
    return ""

img_web_playground = get_base64_img("Figure_3_6_Tokens_Web_Playground.png")
img_ast_tree = get_base64_img("Figure_3_7_Interactive_AST_Visualisation.png")
img_vm_stack = get_base64_img("Figure_3_8_VM_Stack_Debugger.png")
img_pipeline_flow = get_base64_img("Figure_2_1_Overall_Architecture.png")
img_pratt_flow = get_base64_img("Figure_2_2_Pratt_Parsing_Flowchart.png")
img_vm_cycle = get_base64_img("Figure_2_5_VM_Fetch_Decode_Execute_Flowchart.png")
img_parity = get_base64_img("Figure_3_3_Both_Engines_Verification.png")

html_content = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>MiniLang: Master PPT Generation Prompt & Visual UI Reference</title>
<style>
  @page {{
    size: A4 portrait;
    margin: 10mm 14mm 12mm 14mm;
  }}

  *, *:before, *:after {{
    box-sizing: border-box;
  }}

  body {{
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    color: #1e293b;
    background-color: #ffffff;
    line-height: 1.45;
    font-size: 9.5pt;
    margin: 0;
    padding: 0;
  }}

  h1, h2, h3, h4 {{
    color: #0f172a;
    font-weight: 700;
    margin-top: 0;
  }}

  .doc-header {{
    border-bottom: 2px solid #0284c7;
    padding-bottom: 8px;
    margin-bottom: 12px;
  }}

  .doc-badge {{
    display: inline-block;
    background: #0284c7;
    color: #ffffff;
    font-size: 8pt;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    padding: 2px 8px;
    border-radius: 4px;
    margin-bottom: 4px;
  }}

  .doc-title {{
    font-size: 18pt;
    font-weight: 800;
    color: #0b1120;
    margin: 2px 0 4px 0;
    line-height: 1.2;
  }}

  .doc-sub {{
    font-size: 9.5pt;
    color: #475569;
    font-weight: 500;
    margin-bottom: 8px;
  }}

  .author-bar {{
    display: flex;
    justify-content: space-between;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-left: 4px solid #0284c7;
    padding: 6px 12px;
    border-radius: 4px;
    font-size: 8.5pt;
  }}

  .author-names {{
    font-weight: 700;
    color: #0284c7;
  }}

  .page-break {{
    page-break-before: always;
  }}

  .avoid-break {{
    break-inside: avoid;
    page-break-inside: avoid;
  }}

  /* Prompt Box Styling */
  .prompt-container {{
    background: #0b1120;
    border: 1px solid #1e293b;
    border-left: 4px solid #38bdf8;
    border-radius: 6px;
    padding: 10px 14px;
    margin: 8px 0 12px 0;
    color: #f1f5f9;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 7.6pt;
    line-height: 1.38;
    white-space: pre-wrap;
    word-break: break-word;
  }}

  .prompt-header {{
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: #1e293b;
    margin: -10px -14px 8px -14px;
    padding: 5px 12px;
    border-top-left-radius: 5px;
    border-top-right-radius: 5px;
    font-size: 7.5pt;
    font-family: -apple-system, sans-serif;
    color: #94a3b8;
    font-weight: 600;
    letter-spacing: 0.05em;
    text-transform: uppercase;
  }}

  .prompt-tag {{
    color: #38bdf8;
    font-weight: 700;
  }}

  /* Section Styling */
  .section-title {{
    font-size: 12.5pt;
    color: #0f172a;
    border-bottom: 1.5px solid #cbd5e1;
    padding-bottom: 4px;
    margin-top: 14px;
    margin-bottom: 10px;
    display: flex;
    align-items: center;
    gap: 8px;
  }}

  .section-num {{
    background: #0284c7;
    color: white;
    font-size: 8.5pt;
    font-weight: 800;
    padding: 2px 6px;
    border-radius: 3px;
  }}

  /* Image Showcase Box */
  .figure-card {{
    background: #ffffff;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    padding: 8px 10px;
    margin: 8px 0 10px 0;
    box-shadow: 0 1px 2px rgba(0,0,0,0.04);
  }}

  .figure-img {{
    width: 100%;
    max-height: 200px;
    object-fit: contain;
    border-radius: 4px;
    border: 1px solid #e2e8f0;
    background-color: #f8fafc;
    display: block;
    margin: 0 auto;
  }}

  .figure-caption {{
    margin-top: 6px;
    font-size: 8pt;
    color: #334155;
    line-height: 1.35;
  }}

  .figure-caption strong {{
    color: #0f172a;
  }}

  .prompt-hint {{
    background: #f0f9ff;
    border-left: 3px solid #0284c7;
    padding: 4px 8px;
    margin-top: 5px;
    font-size: 7.8pt;
    color: #0369a1;
  }}

  /* Slide Breakdown Cards */
  .slide-card {{
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    padding: 9px 12px;
    margin-bottom: 9px;
  }}

  .slide-head {{
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    border-bottom: 1px solid #e2e8f0;
    padding-bottom: 4px;
    margin-bottom: 6px;
  }}

  .slide-title {{
    font-size: 9.8pt;
    font-weight: 700;
    color: #0b1120;
  }}

  .slide-badge {{
    font-size: 7.2pt;
    font-weight: 700;
    text-transform: uppercase;
    background: #e0f2fe;
    color: #0369a1;
    padding: 1px 6px;
    border-radius: 3px;
  }}

  .slide-grid {{
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    font-size: 8.2pt;
  }}

  .slide-box {{
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 4px;
    padding: 6px 8px;
  }}

  .slide-box h5 {{
    margin: 0 0 3px 0;
    font-size: 7.8pt;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: #64748b;
  }}

  ul.clean-list {{
    margin: 0;
    padding-left: 12px;
  }}

  ul.clean-list li {{
    margin-bottom: 2px;
    color: #1e293b;
  }}

  .pill {{
    display: inline-block;
    background: #f1f5f9;
    color: #475569;
    font-weight: 600;
    font-size: 7.2pt;
    padding: 1px 5px;
    border-radius: 3px;
    margin-right: 3px;
  }}

  /* Tables */
  table.data-table {{
    width: 100%;
    border-collapse: collapse;
    margin: 8px 0;
    font-size: 8pt;
  }}

  table.data-table th {{
    background: #0f172a;
    color: #ffffff;
    text-align: left;
    padding: 5px 7px;
    font-weight: 600;
  }}

  table.data-table td {{
    padding: 4px 7px;
    border-bottom: 1px solid #e2e8f0;
  }}

  table.data-table tr:nth-child(even) td {{
    background: #f8fafc;
  }}
</style>
</head>
<body>

<!-- ═══════════════════════════════════════════════════════════ -->
<!-- PAGE 1: COVER & MASTER PROMPT                               -->
<!-- ═══════════════════════════════════════════════════════════ -->
<div class="doc-header">
  <div class="doc-badge">JIIT DSA Design Lab • Course 25B17CI578</div>
  <div class="doc-title">MiniLang: Master PPT Generation Prompt</div>
  <div class="doc-sub">Comprehensive Visual UI Guide, Exact Directives, and High-Resolution Image Reference for PowerPoint / AI Presentation Engines</div>
  
  <div class="author-bar">
    <div><strong>Project:</strong> MiniLang (Lightweight Compiler & Bytecode VM in C++17)</div>
    <div><strong>Presented By:</strong> <span class="author-names">Shresth Mishra</span> & <span class="author-names">Arushi Jain</span></div>
    <div><strong>Institute:</strong> Jaypee Institute of Information Technology (JIIT)</div>
  </div>
</div>

<div class="section-title">
  <span class="section-num">01</span> Master One-Shot AI Prompt (Copy-Paste Ready)
</div>
<p style="font-size:8.6pt; color:#475569; margin:2px 0 6px 0;">
  Copy and paste the exact prompt below into <strong>Gamma.app, Tome.app, Claude 3.7 Vision, ChatGPT-4o, SlidesAI, or Microsoft Copilot</strong>:
</p>

<div class="prompt-container">
<div class="prompt-header">
  <span>System / User Master Prompt</span>
  <span class="prompt-tag">COPY TO AI PPT BUILDER</span>
</div>
Create an executive 10-slide PowerPoint presentation (16:9 widescreen) for "MiniLang: A Lightweight Compiler & Bytecode Virtual Machine in C++17" engineered by Shresth Mishra and Arushi Jain for the JIIT DSA Design Lab.

DESIGN RULES (STRICT):
1. COLOR PALETTE: Dark Slate Theme. Background #0B1120, Card surface #141D2F, Borders #334155, Accent Cyan #38BDF8, Violet #A855F7, Highlight Green #4ADE80, Bright White #F8FAFC text.
2. MINIMAL TEXT: Use concise bullet items (max 3-4 per card), bold label callouts, and clean card containers. No walls of text.
3. FONT SIZING: Titles 32-44pt bold, Card headers 20-24pt bold, body text 16-18pt with high contrast.
4. FRONT PAGE (SLIDE 1): Display title "MiniLang", subtitle "A Lightweight Compiler & Bytecode Virtual Machine in C++17", and prominently feature creators "Shresth Mishra & Arushi Jain".
5. FLOWCHARTS TO INCLUDE:
   - Slide 3: Overall Compilation Pipeline Flowchart (Source -> Lexer -> Pratt Parser -> Dual Engine).
   - Slide 4: Pratt Operator Precedence Algorithm Flowchart (Binding powers, single-loop expression parsing).
   - Slide 5: Virtual Machine Fetch-Decode-Execute Flowchart (Opcode fetch, stack execution, jump backpatching).
6. UI SCREENSHOTS TO INCLUDE:
   - Slide 8: Interactive Web IDE & Token Stream Visualizer (Figure_3_6_Tokens_Web_Playground.png).
   - Slide 9: Interactive AST Tree Explorer & VM Stack Debugger (Figure_3_7_Interactive_AST_Visualisation.png).
7. DUAL-ENGINE EMPHASIS: Contrast the Tree-Walk Interpreter (std::unordered_map dynamic symbol table, direct AST walk) against the Bytecode Virtual Machine (LIFO operand stack, O(1) flat slot array, linear bytecodes).

SLIDE DECK OUTLINE:
- Slide 1: Title Slide (MiniLang, Shresth Mishra & Arushi Jain, JIIT DSA Lab).
- Slide 2: What is MiniLang? (Zero dependencies, C++17, dual execution engines, IoT rule scripting).
- Slide 3: Overall Compiler Pipeline (Architecture Flowchart + 4 clear pipeline steps).
- Slide 4: Pratt Parsing & Precedence (Pratt Algorithm Flowchart + binding power explanation).
- Slide 5: Virtual Machine Execution Cycle (VM Engine Flowchart + Fetch-Decode-Execute loop).
- Slide 6: Dual Execution Engines Comparison (Tree-Walk Interpreter vs. Stack Bytecode VM).
- Slide 7: Core Data Structures in Action (N-ary AST Tree, LIFO Stack, Hash Table, Contiguous Array).
- Slide 8: Interactive Web Playground (Screenshot of live code editor and color-coded token stream).
- Slide 9: Interactive AST & VM Debugger (Screenshot of interactive tree explorer and stack debugger).
- Slide 10: Summary & Key Takeaways (100% handcrafted C++17, dual engine parity, viva discussion).
</div>

<!-- ═══════════════════════════════════════════════════════════ -->
<!-- PAGE 2: UI SCREENSHOTS REFERENCE                            -->
<!-- ═══════════════════════════════════════════════════════════ -->
<div class="page-break"></div>

<div class="section-title">
  <span class="section-num">02</span> Visual UI Screenshots & Prompt Attachment Library
</div>

<!-- UI IMAGE 1: WEB PLAYGROUND -->
<div class="figure-card avoid-break">
  <img class="figure-img" src="{img_web_playground}" alt="Figure 3.6 Web Playground" />
  <div class="figure-caption">
    <strong>Figure 1 (Slide 8): Interactive Web IDE & Lexical Token Playground</strong><br>
    <em>Source File:</em> <code>report_figures/images/Figure_3_6_Tokens_Web_Playground.png</code> (2760 × 1640 px retina)<br>
    <strong>UI Features:</strong> Live in-browser code editor, execution control toolbar, and color-coded lexical token stream categorized into Keywords (pink), Operators (cyan), Identifiers (yellow), and Literals (green).
  </div>
  <div class="prompt-hint">
    <strong>Slide 8 Prompt:</strong> "Place this UI screenshot on the right 60% of Slide 8 with rounded border. On the left 40%, display 3 bullet points highlighting: (1) Live In-Browser Execution, (2) Real-Time Lexical Token Stream, (3) Precise Line-Numbered Error Diagnostics."
  </div>
</div>

<!-- UI IMAGE 2: INTERACTIVE AST -->
<div class="figure-card avoid-break">
  <img class="figure-img" src="{img_ast_tree}" alt="Figure 3.7 Interactive AST" />
  <div class="figure-caption">
    <strong>Figure 2 (Slide 9): Interactive N-ary AST Tree Explorer</strong><br>
    <em>Source File:</em> <code>report_figures/images/Figure_3_7_Interactive_AST_Visualisation.png</code> (2760 × 1640 px retina)<br>
    <strong>UI Features:</strong> Interactive hierarchical node tree rendered via D3.js/SVG. Allows interactive node expanding/collapsing, expression branch visualization, and operator precedence inspection directly in the browser.
  </div>
  <div class="prompt-hint">
    <strong>Slide 9 Prompt:</strong> "Embed this visual AST hierarchy screenshot on Slide 9. Add callout labels for 'BinaryOpNode (*)', 'VariableNode (count)', and 'BlockNode', proving clean hierarchical syntax tree generation from the Pratt parser."
  </div>
</div>

<!-- ═══════════════════════════════════════════════════════════ -->
<!-- PAGE 3: VM STACK DEBUGGER & PIPELINE FLOWCHART              -->
<!-- ═══════════════════════════════════════════════════════════ -->
<div class="page-break"></div>

<div class="section-title">
  <span class="section-num">03</span> VM Debugger UI & Pipeline Architecture Flowchart
</div>

<!-- UI IMAGE 3: VM STACK DEBUGGER -->
<div class="figure-card avoid-break">
  <img class="figure-img" src="{img_vm_stack}" alt="Figure 3.8 VM Stack Debugger" />
  <div class="figure-caption">
    <strong>Figure 3 (Supplementary / Slide 9): Steppable Bytecode VM Stack Debugger</strong><br>
    <em>Source File:</em> <code>report_figures/images/Figure_3_8_VM_Stack_Debugger.png</code> (2760 × 1640 px retina)<br>
    <strong>UI Features:</strong> Live bytecode disassembler showing raw opcodes (<code>LOAD_CONST</code>, <code>STORE_FAST</code>, <code>JUMP_FALSE</code>), steppable instruction pointer controls, and live LIFO operand stack visualizer.
  </div>
  <div class="prompt-hint">
    <strong>VM Debugger Prompt:</strong> "Use to demonstrate hardware-level stack machine operation. Call attention to how values are loaded onto the LIFO stack and resolved into flat numeric local variable slots."
  </div>
</div>

<!-- FLOWCHART 1: ARCHITECTURE -->
<div class="figure-card avoid-break">
  <img class="figure-img" src="{img_pipeline_flow}" alt="Figure 2.1 Architecture Flowchart" />
  <div class="figure-caption">
    <strong>Figure 4 (Slide 3): Complete MiniLang End-to-End Pipeline Flowchart</strong><br>
    <em>Source File:</em> <code>report_figures/images/Figure_2_1_Overall_Architecture.png</code> (2112 × 1952 px)<br>
    <strong>Flow Shown:</strong> Source (.ml) $\rightarrow$ Lexer (Tokens) $\rightarrow$ Pratt Parser $\rightarrow$ N-ary AST $\rightarrow$ Fork to (A) Tree-Walk Interpreter via Visitor Pattern or (B) Compiler to Bytecode Array $\rightarrow$ Stack VM Engine.
  </div>
  <div class="prompt-hint">
    <strong>Slide 3 Flowchart Prompt:</strong> "Display this flowchart on the right half of Slide 3. Use high-contrast white card container with dark arrows showing data progression from raw source code to dual execution output."
  </div>
</div>

<!-- ═══════════════════════════════════════════════════════════ -->
<!-- PAGE 4: PRATT & VM CYCLE FLOWCHARTS                         -->
<!-- ═══════════════════════════════════════════════════════════ -->
<div class="page-break"></div>

<div class="section-title">
  <span class="section-num">04</span> Core Algorithm Flowcharts
</div>

<!-- FLOWCHART 2: PRATT PARSING -->
<div class="figure-card avoid-break">
  <img class="figure-img" src="{img_pratt_flow}" alt="Figure 2.2 Pratt Parsing Flowchart" />
  <div class="figure-caption">
    <strong>Figure 5 (Slide 4): Pratt Operator Precedence Algorithm Flowchart</strong><br>
    <em>Source File:</em> <code>report_figures/images/Figure_2_2_Pratt_Parsing_Flowchart.png</code> (2052 × 1638 px)<br>
    <strong>Flow Shown:</strong> <code>parseExpression(precedence)</code> $\rightarrow$ parse prefix $\rightarrow$ while loop testing <code>next_token.binding_power > current_precedence</code> $\rightarrow$ parse infix $\rightarrow$ assemble binary node $\rightarrow$ return AST root.
  </div>
  <div class="prompt-hint">
    <strong>Slide 4 Flowchart Prompt:</strong> "Centerpiece for Slide 4. Explains how Pratt parsing collapses 10+ layers of grammar rules into a single elegant numerical binding power comparison loop."
  </div>
</div>

<!-- FLOWCHART 3: VM CYCLE -->
<div class="figure-card avoid-break">
  <img class="figure-img" src="{img_vm_cycle}" alt="Figure 2.5 VM Execution Flowchart" />
  <div class="figure-caption">
    <strong>Figure 6 (Slide 5): Bytecode Virtual Machine Fetch-Decode-Execute Flowchart</strong><br>
    <em>Source File:</em> <code>report_figures/images/Figure_2_5_VM_Fetch_Decode_Execute_Flowchart.png</code> (2112 × 1840 px)<br>
    <strong>Flow Shown:</strong> IP fetch instruction $\rightarrow$ opcode switch table $\rightarrow$ Stack operations $\rightarrow$ Local slot indexing $\rightarrow$ IP increment / Jump address offset $\rightarrow$ Halt check.
  </div>
  <div class="prompt-hint">
    <strong>Slide 5 Flowchart Prompt:</strong> "Embed on Slide 5 alongside the VM explanation. Shows the high-performance linear execution loop of the custom virtual machine."
  </div>
</div>

<!-- ═══════════════════════════════════════════════════════════ -->
<!-- PAGE 5: DUAL-ENGINE VERIFICATION & COMPARISON               -->
<!-- ═══════════════════════════════════════════════════════════ -->
<div class="page-break"></div>

<div class="section-title">
  <span class="section-num">05</span> Dual-Engine Parity Verification & Architecture Matrix
</div>

<!-- PARITY VERIFICATION IMAGE -->
<div class="figure-card avoid-break">
  <img class="figure-img" src="{img_parity}" alt="Figure 3.3 Engine Verification" />
  <div class="figure-caption">
    <strong>Figure 7: Dual Engine Side-by-Side Verification Terminal Output</strong><br>
    <em>Source File:</em> <code>report_figures/images/Figure_3_3_Both_Engines_Verification.png</code> (1792 × 1661 px)<br>
    <strong>CLI Demonstration:</strong> Running <code>./minilang program.ml --both</code> executes both engines simultaneously and automatically compares output streams to verify deterministic semantic equivalence.
  </div>
  <div class="prompt-hint">
    <strong>Viva Defense Prompt:</strong> "Highlight that MiniLang has built-in automated verification proving the Bytecode VM produces 100% identical computational results to the Tree-Walk Interpreter."
  </div>
</div>

<table class="data-table">
  <thead>
    <tr>
      <th>Feature</th>
      <th>Tree-Walk Interpreter</th>
      <th>Bytecode Virtual Machine</th>
      <th>Winner / Trade-off</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>Execution Method</strong></td>
      <td>Recursive AST Visitor Traversal</td>
      <td>Linear Bytecode Instruction Loop</td>
      <td>VM has higher throughput & memory locality</td>
    </tr>
    <tr>
      <td><strong>Variable Storage</strong></td>
      <td>Dynamic <code>std::unordered_map&lt;string, Value&gt;</code></td>
      <td>Flat Array Slots <code>std::vector&lt;Value&gt;</code></td>
      <td>VM achieves guaranteed O(1) slot indexing</td>
    </tr>
    <tr>
      <td><strong>Expression Math</strong></td>
      <td>Recursive function evaluation</td>
      <td>LIFO Operand Stack (push/pop)</td>
      <td>Stack avoids CPU register allocation complexity</td>
    </tr>
    <tr>
      <td><strong>Control Flow</strong></td>
      <td>Conditional AST branch evaluation</td>
      <td>Direct Address Backpatching Jumps</td>
      <td>VM executes loops with minimal branching overhead</td>
    </tr>
    <tr>
      <td><strong>Startup Latency</strong></td>
      <td>Instant (0 compile overhead)</td>
      <td>Requires brief bytecode compilation</td>
      <td>Interpreter is faster for small single-run scripts</td>
    </tr>
  </tbody>
</table>

<!-- ═══════════════════════════════════════════════════════════ -->
<!-- PAGE 6: SLIDES 1 TO 5 DETAILED SPECIFICATIONS               -->
<!-- ═══════════════════════════════════════════════════════════ -->
<div class="page-break"></div>

<div class="section-title">
  <span class="section-num">06</span> Slide-by-Slide Directives (Slides 1 to 5)
</div>

<!-- SLIDE 1 -->
<div class="slide-card avoid-break">
  <div class="slide-head">
    <div class="slide-title">Slide 1: Title & Authorship</div>
    <div class="slide-badge">Title Slide</div>
  </div>
  <div class="slide-grid">
    <div class="slide-box">
      <h5>Visual & Card Layout</h5>
      <span class="pill">Dark Slate #0B1120</span> <span class="pill">Cyan Glow #38BDF8</span>
      <p style="margin:4px 0 0 0;">Centered card layout with badge <code>DSA DESIGN LAB • 25B17CI578</code>, massive title <code>MiniLang</code> (56pt), subtitle, and clear author banner.</p>
    </div>
    <div class="slide-box">
      <h5>Exact Text & Copy</h5>
      <ul class="clean-list">
        <li><strong>Title:</strong> MiniLang</li>
        <li><strong>Subtitle:</strong> A Lightweight Compiler & Bytecode VM in C++17</li>
        <li><strong>Presented by:</strong> Shresth Mishra & Arushi Jain</li>
        <li><strong>Department:</strong> CSE, Jaypee Institute of Information Technology</li>
      </ul>
    </div>
  </div>
</div>

<!-- SLIDE 2 -->
<div class="slide-card avoid-break">
  <div class="slide-head">
    <div class="slide-title">Slide 2: What is MiniLang? (Executive Summary)</div>
    <div class="slide-badge">Overview</div>
  </div>
  <div class="slide-grid">
    <div class="slide-box">
      <h5>Visual & Card Layout</h5>
      <span class="pill">3 Horizontal Cards</span> <span class="pill">Accent Borders</span>
      <p style="margin:4px 0 0 0;">Three equal-width cards across the slide with distinct border highlights: Cyan (Zero Deps), Violet (Dual Engines), and Green (Use Case).</p>
    </div>
    <div class="slide-box">
      <h5>Card Headlines & Bullets</h5>
      <ul class="clean-list">
        <li><strong>100% Handcrafted:</strong> Pure C++17; zero external dependencies (no Lex/Bison/LLVM).</li>
        <li><strong>Dual Engines:</strong> Tree-Walk Interpreter + Stack-based Bytecode VM.</li>
        <li><strong>Rule-Based Scripting:</strong> Math expressions, conditionals, loops, and IoT telemetry alerts.</li>
      </ul>
    </div>
  </div>
</div>

<!-- SLIDE 3 -->
<div class="slide-card avoid-break">
  <div class="slide-head">
    <div class="slide-title">Slide 3: End-to-End Compiler Pipeline</div>
    <div class="slide-badge">Architecture Flowchart</div>
  </div>
  <div class="slide-grid">
    <div class="slide-box">
      <h5>Visual Layout & Attached Image</h5>
      <span class="pill">Split 40/60</span> <span class="pill">Flowchart Card</span>
      <p style="margin:4px 0 0 0;"><strong>Attached Image:</strong> <code>Figure_2_1_Overall_Architecture.png</code> on right card. Left side shows 4-step sequence card.</p>
    </div>
    <div class="slide-box">
      <h5>4-Step Sequence Copy</h5>
      <ul class="clean-list">
        <li><strong>1. Lexer:</strong> Scans raw code into typed token stream.</li>
        <li><strong>2. Pratt Parser:</strong> Generates N-ary Abstract Syntax Tree (AST).</li>
        <li><strong>3. Dual Fork:</strong> Direct AST walk OR bytecode compilation.</li>
        <li><strong>4. Execution:</strong> Interpreter or Stack VM with 100% parity.</li>
      </ul>
    </div>
  </div>
</div>

<!-- SLIDE 4 -->
<div class="slide-card avoid-break">
  <div class="slide-head">
    <div class="slide-title">Slide 4: Pratt Parsing & Operator Precedence</div>
    <div class="slide-badge">Algorithm Flowchart</div>
  </div>
  <div class="slide-grid">
    <div class="slide-box">
      <h5>Visual Layout & Attached Image</h5>
      <span class="pill">Split 40/60</span> <span class="pill">Flowchart Card</span>
      <p style="margin:4px 0 0 0;"><strong>Attached Image:</strong> <code>Figure_2_2_Pratt_Parsing_Flowchart.png</code> on right card. Left side outlines why Pratt was chosen.</p>
    </div>
    <div class="slide-box">
      <h5>Key Bullet Points</h5>
      <ul class="clean-list">
        <li><strong>Binding Powers:</strong> Numerical priorities resolve precedence cleanly (e.g. '*' = 7 vs '+' = 5).</li>
        <li><strong>Single Loop:</strong> Replaces 10+ nested grammar functions.</li>
        <li><strong>Linear Time:</strong> O(T) complexity with zero backtracking.</li>
      </ul>
    </div>
  </div>
</div>

<!-- SLIDE 5 -->
<div class="slide-card avoid-break">
  <div class="slide-head">
    <div class="slide-title">Slide 5: Virtual Machine Execution Cycle</div>
    <div class="slide-badge">VM Flowchart</div>
  </div>
  <div class="slide-grid">
    <div class="slide-box">
      <h5>Visual Layout & Attached Image</h5>
      <span class="pill">Split 40/60</span> <span class="pill">Flowchart Card</span>
      <p style="margin:4px 0 0 0;"><strong>Attached Image:</strong> <code>Figure_2_5_VM_Fetch_Decode_Execute_Flowchart.png</code> on right card. Left side breaks down the VM cycle.</p>
    </div>
    <div class="slide-box">
      <h5>Key Bullet Points</h5>
      <ul class="clean-list">
        <li><strong>Fetch:</strong> Reads next 8-bit opcode via Instruction Pointer (IP).</li>
        <li><strong>Decode:</strong> Fast switch dispatch across compact opcode table.</li>
        <li><strong>Execute:</strong> Pushes/pops LIFO operand stack; updates local variable slots in O(1) time.</li>
      </ul>
    </div>
  </div>
</div>

<!-- ═══════════════════════════════════════════════════════════ -->
<!-- PAGE 7: SLIDES 6 TO 10 DETAILED SPECIFICATIONS              -->
<!-- ═══════════════════════════════════════════════════════════ -->
<div class="page-break"></div>

<div class="section-title">
  <span class="section-num">07</span> Slide-by-Slide Directives (Slides 6 to 10)
</div>

<!-- SLIDE 6 -->
<div class="slide-card avoid-break">
  <div class="slide-head">
    <div class="slide-title">Slide 6: Dual Execution Engines Head-to-Head</div>
    <div class="slide-badge">Comparison</div>
  </div>
  <div class="slide-grid">
    <div class="slide-box">
      <h5>Tree-Walk Interpreter (Arushi)</h5>
      <span class="pill">Cyan Border</span> <span class="pill">AST Traversal</span>
      <ul class="clean-list" style="margin-top:4px;">
        <li>Recursively evaluates AST nodes via Visitor pattern.</li>
        <li>Symbol table in <code>std::unordered_map</code> (avg O(1)).</li>
        <li>Zero compile time; ideal for quick scripts & REPL.</li>
      </ul>
    </div>
    <div class="slide-box">
      <h5>Bytecode Virtual Machine (Shresth & Arushi)</h5>
      <span class="pill">Violet Border</span> <span class="pill">Stack Machine</span>
      <ul class="clean-list" style="margin-top:4px;">
        <li>Flattens AST into compact 8-bit linear instructions.</li>
        <li>LIFO stack operand evaluation without CPU registers.</li>
        <li>Guaranteed O(1) variable slot lookup in flat array.</li>
      </ul>
    </div>
  </div>
</div>

<!-- SLIDE 7 -->
<div class="slide-card avoid-break">
  <div class="slide-head">
    <div class="slide-title">Slide 7: Core Data Structures in Action</div>
    <div class="slide-badge">DSA Lab Focus</div>
  </div>
  <div class="slide-grid">
    <div class="slide-box">
      <h5>Trees & Stacks</h5>
      <ul class="clean-list">
        <li><strong>N-ary Tree (AST):</strong> <code>std::unique_ptr&lt;ASTNode&gt;</code> encodes expression hierarchy and blocks.</li>
        <li><strong>LIFO Stack:</strong> <code>std::vector&lt;Value&gt;</code> evaluates postfix expressions without CPU registers.</li>
      </ul>
    </div>
    <div class="slide-box">
      <h5>Hash Tables & Arrays</h5>
      <ul class="clean-list">
        <li><strong>Hash Table:</strong> <code>std::unordered_map&lt;string, Value&gt;</code> symbol table for fast dynamic lookup.</li>
        <li><strong>Flat Array:</strong> <code>std::vector&lt;Instruction&gt;</code> bytecode cache locality with instant O(1) slot indexing.</li>
      </ul>
    </div>
  </div>
</div>

<!-- SLIDE 8 -->
<div class="slide-card avoid-break">
  <div class="slide-head">
    <div class="slide-title">Slide 8: Interactive Web IDE & Token Playground</div>
    <div class="slide-badge">Screenshot 1</div>
  </div>
  <div class="slide-grid">
    <div class="slide-box">
      <h5>Visual Layout & Attached Image</h5>
      <span class="pill">Split 35/65</span> <span class="pill">Screenshot Card</span>
      <p style="margin:4px 0 0 0;"><strong>Attached Image:</strong> <code>Figure_3_6_Tokens_Web_Playground.png</code> on right card. Left side details IDE tooling features.</p>
    </div>
    <div class="slide-box">
      <h5>Key Bullet Points</h5>
      <ul class="clean-list">
        <li><strong>In-Browser Execution:</strong> Full MiniLang compiler running locally via web frontend.</li>
        <li><strong>Color-Coded Token Stream:</strong> Highlights Keywords, Literals, Operators, Identifiers.</li>
        <li><strong>Diagnostic Console:</strong> Instant syntax and runtime error feedback.</li>
      </ul>
    </div>
  </div>
</div>

<!-- SLIDE 9 -->
<div class="slide-card avoid-break">
  <div class="slide-head">
    <div class="slide-title">Slide 9: Interactive AST & VM Stack Debugger</div>
    <div class="slide-badge">Screenshot 2</div>
  </div>
  <div class="slide-grid">
    <div class="slide-box">
      <h5>Visual Layout & Attached Image</h5>
      <span class="pill">Split 35/65</span> <span class="pill">Screenshot Card</span>
      <p style="margin:4px 0 0 0;"><strong>Attached Image:</strong> <code>Figure_3_7_Interactive_AST_Visualisation.png</code> on right card. Demonstrates AST and VM stack visualizers.</p>
    </div>
    <div class="slide-box">
      <h5>Key Bullet Points</h5>
      <ul class="clean-list">
        <li><strong>Interactive AST Visualizer:</strong> Collapsible and expandable syntax tree nodes.</li>
        <li><strong>Live Disassembler:</strong> Opcodes inspected side-by-side with source lines.</li>
        <li><strong>Step Debugger:</strong> Step instruction-by-instruction to watch LIFO stack frames in real time.</li>
      </ul>
    </div>
  </div>
</div>

<!-- SLIDE 10 -->
<div class="slide-card avoid-break">
  <div class="slide-head">
    <div class="slide-title">Slide 10: Summary & Viva Discussion</div>
    <div class="slide-badge">Conclusion</div>
  </div>
  <div class="slide-grid">
    <div class="slide-box">
      <h5>Key Achievements</h5>
      <ul class="clean-list">
        <li><strong>Zero Dependencies:</strong> 100% C++17 implementation.</li>
        <li><strong>Dual-Engine Parity:</strong> Built-in <code>--both</code> verification guarantees identical outputs.</li>
        <li><strong>DSA Mastery:</strong> Practical deployment of Trees, Stacks, Hash Tables, and Arrays.</li>
      </ul>
    </div>
    <div class="slide-box">
      <h5>Viva Questions Ready to Address</h5>
      <ul class="clean-list">
        <li>Why choose Pratt parsing over standard recursive descent?</li>
        <li>How does bytecode backpatching resolve forward loop jumps?</li>
        <li>Why does the VM run faster than the Tree-Walk Interpreter?</li>
      </ul>
    </div>
  </div>
</div>

</body>
</html>
"""

tmp_html_path = "src/MiniLang_PPT_Prompt_Temp.html"
with open(tmp_html_path, "w", encoding="utf-8") as f:
    f.write(html_content)

cmd = [
    CHROME_BIN,
    "--headless",
    "--disable-gpu",
    f"--print-to-pdf={OUT_PDF}",
    "--no-pdf-header-footer",
    "file://" + os.path.abspath(tmp_html_path)
]

res = subprocess.run(cmd, capture_output=True, text=True)
if res.returncode == 0:
    print(f"✔ Successfully created PDF: {OUT_PDF} ({os.path.getsize(OUT_PDF)} bytes)")
    if os.path.exists(tmp_html_path):
        os.remove(tmp_html_path)
else:
    print("Error rendering PDF:", res.stderr)
