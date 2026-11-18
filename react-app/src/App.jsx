import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  TT,
  TOKEN_CLASS,
  OP,
  EXAMPLES,
  tokenize,
  parse,
  compile,
  createInterpreter,
  createVM,
  NODE_TAGS,
  astNodeClass,
  astNodeDetail,
  getBranchLabelClass,
  countASTNodes,
  renderASTText,
  renderASTNode,
  opcodeClass,
  instrArg,
  escHtml
} from './engine.js';
import PipelineTab from './PipelineTab.jsx';
import ReferenceTab from './ReferenceTab.jsx';
import Terminal from './Terminal.jsx';
import './App.css';

export default function App() {
  // ─── State ────────────────────────────────────────────────────────
  const [code, setCode] = useState(EXAMPLES.hello);
  const [mode, setMode] = useState('interpreter'); // 'interpreter' | 'vm' | 'both'
  const [theme, setTheme] = useState('dark');
  const [activeTab, setActiveTab] = useState('tokens');
  const [status, setStatus] = useState({ state: 'ready', msg: 'Ready' });
  const [activeExample, setActiveExample] = useState('hello');

  // Terminal state
  const [isTerminalOpen, setIsTerminalOpen] = useState(false);
  const [isTerminalMinimized, setIsTerminalMinimized] = useState(false);
  const [isTerminalMaximized, setIsTerminalMaximized] = useState(false);
  const [terminalHeight, setTerminalHeight] = useState(250);
  const [terminalSessions, setTerminalSessions] = useState([]);
  const isResizingRef = useRef(false);

  // Tokens state
  const [tokens, setTokens] = useState([]);
  const [tokenViewMode, setTokenViewMode] = useState('unique'); // 'unique' | 'stream'

  // AST state
  const [ast, setAst] = useState(null);
  const [astError, setAstError] = useState(null);
  const [astViewMode, setAstViewMode] = useState('tree'); // 'tree' | 'text'

  // Bytecode state
  const [compiledProg, setCompiledProg] = useState(null);
  const [bytecodeError, setBytecodeError] = useState(null);

  // VM state
  const [vmInstance, setVmInstance] = useState(null);
  const [vmState, setVmState] = useState({ ip: 0, stack: [], vars: [], done: false });
  const [vmExplain, setVmExplain] = useState({
    op: '—',
    text: 'Load a program and click Step to begin'
  });

  // Output state
  const [outputLines, setOutputLines] = useState([]);
  const [outputFilter, setOutputFilter] = useState('all');

  // Compare state
  const [compareResult, setCompareResult] = useState({
    interpLines: [],
    vmLines: [],
    hasRun: false
  });

  // Explain Modal state
  const [explainModalOpen, setExplainModalOpen] = useState(false);
  const [explainData, setExplainData] = useState({
    tokenCount: 0,
    uniqueVars: [],
    hasLoops: false,
    hasConds: false,
    hasArithmetic: false,
    hasAlerts: false,
    hasPrints: false,
    parseErr: null
  });

  // ─── Refs ─────────────────────────────────────────────────────────
  const editorRef = useRef(null);
  const lineNumbersRef = useRef(null);
  const vmInstrListRef = useRef(null);
  const bytecodeListRef = useRef(null);
  const outputScrollRef = useRef(null);
  const stackVisualRef = useRef(null);

  // ─── Theme Management ─────────────────────────────────────────────
  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // ─── Line Numbers & Sync Scroll ───────────────────────────────────
  const lineCount = (code.match(/\n/g) || []).length + 1;
  const lineNumbersText = Array.from({ length: lineCount }, (_, i) => i + 1).join('\n');

  const syncScroll = () => {
    if (editorRef.current && lineNumbersRef.current) {
      lineNumbersRef.current.scrollTop = editorRef.current.scrollTop;
    }
  };

  const handleEditorKeyDown = (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const ta = editorRef.current;
      if (!ta) return;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const nextCode = code.substring(0, start) + '  ' + code.substring(end);
      setCode(nextCode);
      setTimeout(() => {
        ta.selectionStart = ta.selectionEnd = start + 2;
      }, 0);
    }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      runProgram(undefined, { openTerminal: true });
    }
  };

  // ─── Update VM Explain Box ────────────────────────────────────────
  const getInstrExplanation = (instr, varNames) => {
    if (!instr) return { op: 'READY', text: 'Step to execute instruction' };
    let desc = '';
    switch (instr.op) {
      case OP.PUSH:
        desc = `Pushed value ${JSON.stringify(instr.value)} onto the stack.`;
        break;
      case OP.LOAD: {
        const vName = varNames[instr.slot] || `slot ${instr.slot}`;
        desc = `Loaded variable '${vName}' (slot [${instr.slot}]) onto the stack.`;
        break;
      }
      case OP.STORE:
      case OP.STORE_LET: {
        const vName = varNames[instr.slot] || `slot ${instr.slot}`;
        desc = `Popped top of stack and saved to variable '${vName}' (slot [${instr.slot}]).`;
        break;
      }
      case OP.ADD:
        desc = 'Popped 2 values, added them, and pushed the sum back onto stack.';
        break;
      case OP.SUB:
        desc = 'Popped 2 values, subtracted (left - right), and pushed result.';
        break;
      case OP.MUL:
        desc = 'Popped 2 values, multiplied them, and pushed product.';
        break;
      case OP.DIV:
        desc = 'Popped 2 values, divided (left / right), and pushed result.';
        break;
      case OP.NEGATE:
        desc = 'Popped top value, negated it (-value), and pushed back.';
        break;
      case OP.EQ:
        desc = 'Popped 2 values, checked equality (==), pushed boolean.';
        break;
      case OP.NEQ:
        desc = 'Popped 2 values, checked inequality (!=), pushed boolean.';
        break;
      case OP.LT:
        desc = 'Popped 2 values, checked less-than (<), pushed boolean.';
        break;
      case OP.GT:
        desc = 'Popped 2 values, checked greater-than (>), pushed boolean.';
        break;
      case OP.LTE:
        desc = 'Popped 2 values, checked <=, pushed boolean.';
        break;
      case OP.GTE:
        desc = 'Popped 2 values, checked >=, pushed boolean.';
        break;
      case OP.NOT:
        desc = 'Popped top value, inverted truthiness (!), pushed boolean.';
        break;
      case OP.AND:
        desc = 'Popped 2 values, evaluated logical AND (&&), pushed boolean.';
        break;
      case OP.OR:
        desc = 'Popped 2 values, evaluated logical OR (||), pushed boolean.';
        break;
      case OP.JUMP:
        desc = `Unconditional jump: set Instruction Pointer (IP) directly to ${instr.jumpTarget}.`;
        break;
      case OP.JUMP_FALSE:
        desc = `Popped condition: if falsy, jump to ${instr.jumpTarget}; otherwise continue to next instruction.`;
        break;
      case OP.PRINT:
        desc = 'Popped top value from stack and printed to output.';
        break;
      case OP.ALERT:
        desc = 'Popped top value from stack and printed with [ALERT] prefix.';
        break;
      case OP.HALT:
        desc = 'Program execution halted. Stack machine finished.';
        break;
      default:
        desc = `Executed opcode ${instr.op}.`;
    }
    return { op: instr.op, text: desc };
  };

  // ─── Setup VM ─────────────────────────────────────────────────────
  const setupVMInstance = (prog) => {
    const inst = createVM(prog, (msg) => {
      setOutputLines((prev) => [...prev, msg]);
      setTerminalSessions((prev) => {
        if (prev.length === 0) {
          return [
            {
              id: Date.now(),
              timestamp: new Date().toLocaleTimeString(),
              command: 'minilang vm --step',
              mode: 'vm',
              lines: [msg],
              duration: 0.1,
              success: true
            }
          ];
        }
        const last = prev[prev.length - 1];
        const updatedLast = {
          ...last,
          lines: [...(last.lines || []), msg]
        };
        return [...prev.slice(0, -1), updatedLast];
      });
    });
    setVmInstance(inst);
    setVmState({
      ip: 0,
      stack: [],
      vars: new Array(prog.varNames.length).fill(0),
      done: false
    });
    setVmExplain({
      op: 'READY',
      text: 'Click "Step" to execute the first instruction (IP=0)'
    });
  };

  const recordSession = (runMode, lines, success, startTime) => {
    const elapsed = Math.max(Math.round((performance.now() - startTime) * 10) / 10, 0.1);
    setTerminalSessions((prev) => [
      ...prev,
      {
        id: Date.now() + Math.random(),
        timestamp: new Date().toLocaleTimeString(),
        command: `minilang run --mode=${runMode}`,
        mode: runMode,
        lines: [...lines],
        duration: elapsed,
        success
      }
    ]);
  };

  const addCustomTerminalSession = (cmd, lines, success) => {
    setTerminalSessions((prev) => [
      ...prev,
      {
        id: Date.now() + Math.random(),
        timestamp: new Date().toLocaleTimeString(),
        command: cmd,
        mode,
        lines,
        duration: 0.1,
        success
      }
    ]);
  };

  const handleTerminalCommand = (cmdStr) => {
    const raw = cmdStr.trim();
    if (!raw) return;
    const [cmd, ...args] = raw.split(/\s+/);
    const lowerCmd = cmd.toLowerCase();

    if (lowerCmd === 'clear' || lowerCmd === 'cls') {
      setTerminalSessions([]);
      setOutputLines([]);
      return;
    }

    if (lowerCmd === 'run') {
      runProgram(undefined, { openTerminal: true });
      return;
    }

    if (lowerCmd === 'exit' || lowerCmd === 'close' || lowerCmd === 'quit') {
      setIsTerminalOpen(false);
      return;
    }

    if (lowerCmd === 'mode') {
      const targetMode = (args[0] || '').toLowerCase();
      if (['interpreter', 'vm', 'both'].includes(targetMode)) {
        setMode(targetMode);
        addCustomTerminalSession(`mode ${targetMode}`, [
          { type: 'system', text: `Switched execution mode to '${targetMode}'.` }
        ], true);
      } else {
        addCustomTerminalSession(raw, [
          { type: 'error', text: `Unknown mode '${args[0]}'. Choose: interpreter, vm, both` }
        ], false);
      }
      return;
    }

    if (lowerCmd === 'example') {
      const exName = (args[0] || '').toLowerCase();
      if (EXAMPLES[exName]) {
        loadExample(exName);
        addCustomTerminalSession(`example ${exName}`, [
          { type: 'system', text: `Loaded '${exName}' example code.` }
        ], true);
      } else {
        addCustomTerminalSession(raw, [
          { type: 'error', text: `Unknown example '${args[0]}'. Options: ${Object.keys(EXAMPLES).join(', ')}` }
        ], false);
      }
      return;
    }

    if (lowerCmd === 'step') {
      if (mode !== 'vm') {
        setMode('vm');
      }
      stepVM();
      addCustomTerminalSession('step', [
        { type: 'system', text: 'Stepped 1 VM instruction.' }
      ], true);
      return;
    }

    if (lowerCmd === 'help') {
      addCustomTerminalSession('help', [
        { type: 'system', text: 'MiniLang Terminal Commands:' },
        { type: 'print', text: '  run                  - Compile and execute the editor code' },
        { type: 'print', text: '  clear                - Clear terminal history' },
        { type: 'print', text: '  mode <mode>          - Set mode: interpreter | vm | both' },
        { type: 'print', text: '  example <name>       - Load example (hello, arithmetic, conditionals, loop, sensor, error)' },
        { type: 'print', text: '  step                 - Step one VM instruction' },
        { type: 'print', text: '  exit                 - Close terminal drawer' }
      ], true);
      return;
    }

    addCustomTerminalSession(raw, [
      { type: 'error', text: `Command not found: ${raw}. Type 'help' for available commands.` }
    ], false);
  };

  const handleTerminalResizeStart = (e) => {
    e.preventDefault();
    isResizingRef.current = true;
    const startY = e.clientY;
    const startHeight = terminalHeight;

    const handleMouseMove = (moveEvent) => {
      if (!isResizingRef.current) return;
      const deltaY = startY - moveEvent.clientY;
      const newHeight = Math.min(
        Math.max(startHeight + deltaY, 130),
        window.innerHeight * 0.82
      );
      setTerminalHeight(newHeight);
    };

    const handleMouseUp = () => {
      isResizingRef.current = false;
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  // ─── Run Program ──────────────────────────────────────────────────
  const runProgram = (sourceCode, { openTerminal = true } = {}) => {
    const src = (sourceCode !== undefined ? sourceCode : code).trim();
    if (!src) return;

    if (openTerminal) {
      setIsTerminalOpen(true);
      setIsTerminalMinimized(false);
    }

    const startTime = performance.now();
    const currentSessionLines = [];
    let isSuccess = true;

    setOutputLines([]);
    setVmInstance(null);
    setAst(null);
    setAstError(null);
    setCompiledProg(null);
    setBytecodeError(null);

    // 1. Lex
    let curTokens;
    try {
      curTokens = tokenize(src);
      setTokens(curTokens);
    } catch (e) {
      isSuccess = false;
      setStatus({ state: 'err', msg: 'Lexer error' });
      const errLine = { type: 'error', text: '[Lexer Error] ' + e.message };
      setOutputLines([errLine]);
      currentSessionLines.push(errLine);
      setTokens([]);
      recordSession(mode, currentSessionLines, isSuccess, startTime);
      return;
    }

    // 2. Parse
    let curAst;
    try {
      curAst = parse(curTokens);
      setAst(curAst);
    } catch (e) {
      isSuccess = false;
      setStatus({ state: 'err', msg: 'Parse error' });
      const errLine = { type: 'error', text: '[Parser Error] ' + e.message };
      setOutputLines([errLine]);
      currentSessionLines.push(errLine);
      setAstError(e);
      recordSession(mode, currentSessionLines, isSuccess, startTime);
      return;
    }

    // 3. Execution based on mode
    if (mode === 'interpreter') {
      try {
        const outList = [];
        const interp = createInterpreter((item) => {
          outList.push(item);
        });
        interp.run(curAst);
        outList.push({ type: 'system', text: '— execution complete —' });
        setOutputLines(outList);
        currentSessionLines.push(...outList);
        setStatus({ state: 'ok', msg: 'Interpreter — OK' });

        // Also compile for bytecode and VM tab viewing
        try {
          const prog = compile(curAst);
          setCompiledProg(prog);
          setupVMInstance(prog);
        } catch (ce) {
          setBytecodeError(ce);
        }
      } catch (e) {
        isSuccess = false;
        setStatus({ state: 'err', msg: e.message });
        const errLine = { type: 'error', text: '[Runtime Error] ' + e.message };
        setOutputLines([errLine]);
        currentSessionLines.push(errLine);
      }
    } else if (mode === 'vm') {
      try {
        const prog = compile(curAst);
        setCompiledProg(prog);
        setupVMInstance(prog);
        setStatus({ state: 'ok', msg: 'Compiled — use Step or Run All' });
        const sysLine = {
          type: 'system',
          text: '— VM ready — use Step or Run All in Stack Debugger tab —'
        };
        setOutputLines([sysLine]);
        currentSessionLines.push(sysLine);
        setActiveTab('vm');
      } catch (e) {
        isSuccess = false;
        setStatus({ state: 'err', msg: 'Compiler error' });
        const errLine = { type: 'error', text: '[Compiler Error] ' + e.message };
        setOutputLines([errLine]);
        currentSessionLines.push(errLine);
        setBytecodeError(e);
      }
    } else if (mode === 'both') {
      const interpLines = [];
      const vmLines = [];
      try {
        const interp = createInterpreter((msg) => {
          interpLines.push(msg);
        });
        interp.run(curAst);
        interpLines.push({ type: 'system', text: '— Interpreter complete —' });
      } catch (e) {
        isSuccess = false;
        interpLines.push({ type: 'error', text: '[Interpreter Error] ' + e.message });
      }

      try {
        const prog = compile(curAst);
        setCompiledProg(prog);
        const vmInst = createVM(prog, (msg) => {
          vmLines.push(msg);
        });
        let guard = 0;
        while (!vmInst.isDone() && guard++ < 100000) {
          vmInst.step();
        }
        const state = vmInst.getState();
        setVmState(state);
        vmLines.push({ type: 'system', text: '— VM halted —' });
        setupVMInstance(prog);
      } catch (e) {
        isSuccess = false;
        vmLines.push({ type: 'error', text: '[VM Error] ' + e.message });
      }

      setCompareResult({ interpLines, vmLines, hasRun: true });
      const combined = [...interpLines, ...vmLines];
      setOutputLines(combined);
      currentSessionLines.push(...combined);
      setStatus({ state: isSuccess ? 'ok' : 'err', msg: isSuccess ? 'Both — complete' : 'Errors encountered' });
      setActiveTab('compare');
    }

    recordSession(mode, currentSessionLines, isSuccess, startTime);
  };

  // ─── VM Step ──────────────────────────────────────────────────────
  const stepVM = () => {
    if (!vmInstance) return;
    try {
      const curIP = vmInstance.getState().ip;
      const curInstr =
        compiledProg && curIP < compiledProg.code.length ? compiledProg.code[curIP] : null;

      const state = vmInstance.step();
      setVmState(state);

      if (curInstr) {
        setVmExplain(getInstrExplanation(curInstr, compiledProg.varNames));
      }

      if (state.done) {
        setVmExplain({
          op: 'HALT',
          text: 'Program finished execution.'
        });
        setStatus({ state: 'ok', msg: 'VM — halted' });
        setOutputLines((prev) => [...prev, { type: 'system', text: '— VM halted —' }]);
      }
    } catch (e) {
      setStatus({ state: 'err', msg: e.message });
      setOutputLines((prev) => [...prev, { type: 'error', text: '[VM Error] ' + e.message }]);
    }
  };

  // ─── VM Run All ───────────────────────────────────────────────────
  const runAllVM = () => {
    if (!vmInstance) return;
    try {
      let guard = 0;
      while (!vmInstance.isDone() && guard++ < 100000) {
        vmInstance.step();
      }
      const state = vmInstance.getState();
      setVmState(state);
      setVmExplain({
        op: 'HALT',
        text: 'Program finished execution.'
      });
      setOutputLines((prev) => [...prev, { type: 'system', text: '— VM halted —' }]);
      setStatus({ state: 'ok', msg: 'VM — complete' });
    } catch (e) {
      setStatus({ state: 'err', msg: e.message });
      setOutputLines((prev) => [...prev, { type: 'error', text: '[VM Error] ' + e.message }]);
    }
  };

  // ─── VM Reset ─────────────────────────────────────────────────────
  const resetVM = () => {
    if (!compiledProg) return;
    setOutputLines([]);
    setupVMInstance(compiledProg);
    setStatus({ state: 'ok', msg: 'VM reset — step to execute' });
  };

  // ─── Example Loading ──────────────────────────────────────────────
  const loadExample = (name) => {
    const exCode = EXAMPLES[name] || '';
    setCode(exCode);
    setActiveExample(name);
    setStatus({ state: 'ready', msg: 'Ready' });
    runProgram(exCode, { openTerminal: isTerminalOpen });
  };

  const clearEditor = () => {
    setCode('');
    setTokens([]);
    setAst(null);
    setCompiledProg(null);
    setVmInstance(null);
    setOutputLines([]);
    setStatus({ state: 'ready', msg: 'Ready' });
  };

  const clearOutput = () => {
    setOutputLines([]);
    setTerminalSessions([]);
  };

  // ─── Explain Code ─────────────────────────────────────────────────
  const handleExplain = () => {
    const src = code.trim();
    if (!src) {
      setExplainData({
        tokenCount: 0,
        uniqueVars: [],
        hasLoops: false,
        hasConds: false,
        hasArithmetic: false,
        hasAlerts: false,
        hasPrints: false,
        parseErr: 'Empty program'
      });
      setExplainModalOpen(true);
      return;
    }

    let curTokens = [], curAst = null, parseErr = null;
    try {
      curTokens = tokenize(src);
      curAst = parse(curTokens);
    } catch (e) {
      parseErr = e.message;
    }

    const varsDeclared = [];
    let hasLoops = false;
    let hasConds = false;
    let hasAlerts = false;
    let hasPrints = false;
    let hasArithmetic = false;

    curTokens.forEach((t, i) => {
      if (t.type === 'LET' && curTokens[i + 1] && curTokens[i + 1].type === 'IDENT') {
        varsDeclared.push(curTokens[i + 1].value);
      }
      if (t.type === 'WHILE') hasLoops = true;
      if (t.type === 'IF') hasConds = true;
      if (t.type === 'ALERT') hasAlerts = true;
      if (t.type === 'PRINT') hasPrints = true;
      if (['PLUS', 'MINUS', 'STAR', 'SLASH'].includes(t.type)) hasArithmetic = true;
    });

    setExplainData({
      tokenCount: curTokens.length > 0 ? curTokens.length - 1 : 0,
      uniqueVars: Array.from(new Set(varsDeclared)),
      hasLoops,
      hasConds,
      hasArithmetic,
      hasAlerts,
      hasPrints,
      parseErr
    });
    setExplainModalOpen(true);
  };

  // ─── Run Once On Mount ────────────────────────────────────────────
  useEffect(() => {
    runProgram(EXAMPLES.hello, { openTerminal: false });
  }, []);

  // ─── Compute Unique Tokens ────────────────────────────────────────
  const validTokens = tokens.filter((t) => t.type !== 'END_OF_FILE');
  const uniqueTokenMap = new Map();
  validTokens.forEach((t) => {
    const key = `${t.type}:${t.value}`;
    if (!uniqueTokenMap.has(key)) {
      uniqueTokenMap.set(key, {
        type: t.type,
        value: t.value,
        lines: [t.line],
        count: 1
      });
    } else {
      const entry = uniqueTokenMap.get(key);
      entry.count++;
      if (!entry.lines.includes(t.line)) entry.lines.push(t.line);
    }
  });
  const uniqueTokensList = Array.from(uniqueTokenMap.values());

  // ─── Filtered Output ──────────────────────────────────────────────
  const filteredOutput =
    outputFilter === 'all'
      ? outputLines
      : outputLines.filter((l) => l.type === outputFilter);

  const prefixMap = {
    print: 'OUT',
    alert: '⚠ ALERT',
    error: '✕ ERR',
    info: 'ℹ',
    system: 'SYS'
  };

  // ─── Compare Calculations ─────────────────────────────────────────
  const interpReal = (compareResult.interpLines || []).filter(
    (l) => l.type === 'print' || l.type === 'alert'
  );
  const vmReal = (compareResult.vmLines || []).filter(
    (l) => l.type === 'print' || l.type === 'alert'
  );
  const compareHasError =
    (compareResult.interpLines || []).some((l) => l.type === 'error') ||
    (compareResult.vmLines || []).some((l) => l.type === 'error');
  const compareIsMatch =
    !compareHasError &&
    interpReal.length > 0 &&
    interpReal.length === vmReal.length &&
    interpReal.every(
      (l, i) => l.type === vmReal[i].type && String(l.text).trim() === String(vmReal[i].text).trim()
    );

  return (
    <>
      {/* ══════════════════════ TOP BAR ══════════════════════ */}
      <header className="topbar">
        <div className="topbar-left">
          <div className="logo">
            <img src="/logo-icon.png" alt="MiniLang" className="logo-icon" />
            <span className="logo-name">MiniLang</span>
            <span className="logo-tag">— Interactive Playground</span>
          </div>
          <div className="divider-v"></div>
          <span className="badge">v1.0</span>
        </div>
        <div className="topbar-right">
          <div className="mode-toggle">
            <button
              className={`mode-btn ${mode === 'interpreter' ? 'active' : ''}`}
              id="modeInterpreter"
              onClick={() => setMode('interpreter')}
            >
              <span className="dot"></span>Interpreter
            </button>
            <button
              className={`mode-btn ${mode === 'vm' ? 'active' : ''}`}
              id="modeVM"
              onClick={() => setMode('vm')}
            >
              <span className="dot"></span>VM
            </button>
            <button
              className={`mode-btn ${mode === 'both' ? 'active' : ''}`}
              id="modeBoth"
              onClick={() => {
                setMode('both');
                runProgram(undefined, { openTerminal: true });
              }}
            >
              <span className="dot"></span>Both
            </button>
          </div>
          <button className="theme-btn" id="themeBtn" onClick={toggleTheme} title="Toggle theme">
            {theme === 'dark' ? '🌙' : '☀️'}
          </button>
          <button
            className={`terminal-toggle-btn ${isTerminalOpen ? 'active' : ''}`}
            onClick={() => {
              setIsTerminalOpen((prev) => !prev);
              setIsTerminalMinimized(false);
            }}
            title="Toggle Terminal panel"
            id="terminalToggleBtn"
          >
            <span className="term-btn-icon">&gt;_</span>
            <span>Terminal</span>
          </button>
          <button className="run-btn" onClick={() => runProgram(undefined, { openTerminal: true })} id="runBtn">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
              <path d="M2 1.5l9 4.5-9 4.5V1.5z" />
            </svg>
            Run
          </button>
        </div>
      </header>

      {/* ══════════════════════ WORKSPACE ══════════════════════ */}
      <div className="workspace">
        {/* Left: Editor Panel */}
        <div className="editor-panel">
          <div className="panel-header">
            <div className="panel-title">
              <span className="icon">✎</span> Editor
            </div>
            <div className="panel-actions">
              <button
                className="explain-btn"
                title="Analyze current program structure and execution pipeline"
                onClick={handleExplain}
              >
                💡 Explain Code
              </button>
              <button className="icon-btn" title="Clear editor" onClick={clearEditor}>
                ✕
              </button>
            </div>
          </div>
          <div className="editor-wrap">
            <div className="line-numbers" id="lineNumbers" ref={lineNumbersRef}>
              {lineNumbersText}
            </div>
            <textarea
              id="editor"
              ref={editorRef}
              spellCheck="false"
              autoComplete="off"
              autoCorrect="off"
              placeholder="// Write your MiniLang program here&#10;let x = 10;&#10;print x;"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onScroll={syncScroll}
              onKeyDown={handleEditorKeyDown}
            />
          </div>
          <div className="examples-bar">
            <span className="examples-label">Examples</span>
            <button
              className={`example-chip ${activeExample === 'hello' ? 'active' : ''}`}
              onClick={() => loadExample('hello')}
            >
              hello
            </button>
            <button
              className={`example-chip ${activeExample === 'arithmetic' ? 'active' : ''}`}
              onClick={() => loadExample('arithmetic')}
            >
              arithmetic
            </button>
            <button
              className={`example-chip ${activeExample === 'conditionals' ? 'active' : ''}`}
              onClick={() => loadExample('conditionals')}
            >
              conditionals
            </button>
            <button
              className={`example-chip ${activeExample === 'loop' ? 'active' : ''}`}
              onClick={() => loadExample('loop')}
            >
              loop
            </button>
            <button
              className={`example-chip ${activeExample === 'sensor' ? 'active' : ''}`}
              onClick={() => loadExample('sensor')}
            >
              sensor rule
            </button>
            <button
              className={`example-chip ${activeExample === 'error' ? 'active' : ''}`}
              onClick={() => loadExample('error')}
            >
              error demo
            </button>
          </div>
        </div>

        {/* Right: Tab Panels */}
        <div className="right-side">
          <div className="tab-bar">
            <div
              className={`tab ${activeTab === 'tokens' ? 'active' : ''}`}
              onClick={() => setActiveTab('tokens')}
              id="tab-tokens"
            >
              <span className="tab-icon">◈</span> Tokens
              <span className="tab-badge" id="tbadge-tokens">
                {validTokens.length}
              </span>
            </div>
            <div
              className={`tab ${activeTab === 'ast' ? 'active' : ''}`}
              onClick={() => setActiveTab('ast')}
              id="tab-ast"
            >
              <span className="tab-icon">⛉</span> AST
            </div>
            <div
              className={`tab ${activeTab === 'bytecode' ? 'active' : ''}`}
              onClick={() => setActiveTab('bytecode')}
              id="tab-bytecode"
            >
              <span className="tab-icon">≡</span> Bytecode
              <span className="tab-badge" id="tbadge-bytecode">
                {compiledProg ? compiledProg.code.length : 0}
              </span>
            </div>
            <div
              className={`tab ${activeTab === 'vm' ? 'active' : ''}`}
              onClick={() => setActiveTab('vm')}
              id="tab-vm"
            >
              <span className="tab-icon">▶</span> Stack Debugger
            </div>
            <div
              className={`tab ${activeTab === 'output' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('output');
                setIsTerminalOpen(true);
                setIsTerminalMinimized(false);
              }}
              id="tab-output"
            >
              <span className="tab-icon">❯</span> Output
              <span className="tab-badge" id="tbadge-output">
                {outputLines.length}
              </span>
            </div>
            <div
              className={`tab ${activeTab === 'compare' ? 'active' : ''}`}
              onClick={() => setActiveTab('compare')}
              id="tab-compare"
            >
              <span className="tab-icon">⇄</span> Compare
            </div>
            <div
              className={`tab ${activeTab === 'pipeline' ? 'active' : ''}`}
              onClick={() => setActiveTab('pipeline')}
              id="tab-pipeline"
            >
              <span className="tab-icon">⟶</span> Pipeline
            </div>
            <div
              className={`tab ${activeTab === 'reference' ? 'active' : ''}`}
              onClick={() => setActiveTab('reference')}
              id="tab-reference"
            >
              <span className="tab-icon">📖</span> Reference
            </div>
          </div>

          <div className="tab-panels">
            {/* 1. TOKENS PANEL */}
            <div className={`tab-panel ${activeTab === 'tokens' ? 'visible' : ''}`} id="panel-tokens">
              <div className="tokens-panel-container">
                <div className="tokens-toolbar">
                  <div className="tokens-toolbar-left">
                    <span className="tokens-badge" id="tokensCountBadge">
                      {validTokens.length} tokens
                    </span>
                    <span className="tokens-unique-badge" id="tokensUniqueBadge">
                      {uniqueTokensList.length} unique
                    </span>
                  </div>
                  <div className="tokens-toolbar-right">
                    <div className="token-view-toggle">
                      <button
                        className={`token-toggle-btn ${tokenViewMode === 'unique' ? 'active' : ''}`}
                        id="btnTokensUnique"
                        onClick={() => setTokenViewMode('unique')}
                      >
                        Unique Tokens (No Repeats)
                      </button>
                      <button
                        className={`token-toggle-btn ${tokenViewMode === 'stream' ? 'active' : ''}`}
                        id="btnTokensStream"
                        onClick={() => setTokenViewMode('stream')}
                      >
                        Full Stream
                      </button>
                    </div>
                  </div>
                </div>

                <div
                  className={`tokens-header-bar ${tokenViewMode === 'stream' ? 'stream-mode' : ''}`}
                  id="tokensHeaderBar"
                >
                  {tokenViewMode === 'unique' ? (
                    <>
                      <span className="th-val">TOKEN VALUE</span>
                      <span className="th-type">TOKEN TYPE</span>
                      <span className="th-lines">OCCURRENCES (LINES)</span>
                      <span className="th-count">COUNT</span>
                    </>
                  ) : (
                    <>
                      <span className="th-val">LINE</span>
                      <span className="th-type">TOKEN VALUE</span>
                      <span className="th-lines" style={{ textAlign: 'right' }}>
                        TOKEN TYPE
                      </span>
                    </>
                  )}
                </div>

                <div className="tokens-grid" id="tokensGrid">
                  {validTokens.length === 0 ? (
                    <div className="placeholder">
                      <div className="placeholder-icon">◈</div>
                      <div className="placeholder-text">Token stream will appear here</div>
                      <div className="placeholder-hint">Click Run to tokenise your code</div>
                    </div>
                  ) : tokenViewMode === 'unique' ? (
                    uniqueTokensList.map((entry, idx) => {
                      const cls = TOKEN_CLASS[entry.type] || 'tt-eof';
                      const display =
                        entry.type === 'STRING'
                          ? `"${entry.value}"`
                          : entry.value || '(empty)';
                      const lineStr =
                        entry.lines.length === 1
                          ? `Line ${entry.lines[0]}`
                          : `Lines ${entry.lines.join(', ')}`;
                      return (
                        <div className="token-row-unique" key={idx}>
                          <span className={`token-value ${cls}`}>{display}</span>
                          <span className={`token-type ${cls}`}>{entry.type}</span>
                          <span className="token-lines-tag">{lineStr}</span>
                          <span className="token-count-pill">{entry.count}×</span>
                        </div>
                      );
                    })
                  ) : (
                    tokens.map((t, idx) => {
                      const cls = TOKEN_CLASS[t.type] || 'tt-eof';
                      const display =
                        t.type === 'STRING' ? `"${t.value}"` : t.value || '(empty)';
                      return (
                        <div className="token-row" key={idx}>
                          <span className="token-line">{t.line}</span>
                          <span className={`token-value ${cls}`}>{display}</span>
                          <span className={`token-type ${cls}`}>{t.type}</span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            {/* 2. AST PANEL */}
            <div className={`tab-panel ${activeTab === 'ast' ? 'visible' : ''}`} id="panel-ast">
              <div className="ast-panel-container">
                <div className="ast-toolbar">
                  <div className="ast-toolbar-left">
                    <span className="ast-badge" id="astStatsBadge">
                      N-ary Syntax Tree
                    </span>
                    <span className="ast-meta-item" id="astNodeCount">
                      {ast ? `${countASTNodes(ast)} nodes` : '0 nodes'}
                    </span>
                  </div>
                  <div className="ast-view-toggle">
                    <button
                      className={`ast-toggle-btn ${astViewMode === 'tree' ? 'active' : ''}`}
                      id="btnAstTree"
                      onClick={() => setAstViewMode('tree')}
                    >
                      Tree View
                    </button>
                    <button
                      className={`ast-toggle-btn ${astViewMode === 'text' ? 'active' : ''}`}
                      id="btnAstText"
                      onClick={() => setAstViewMode('text')}
                    >
                      Text Outline
                    </button>
                  </div>
                  <div className="ast-legend">
                    <span className="ast-legend-item" style={{ color: 'var(--token-kw)' }}>
                      ● Let
                    </span>
                    <span className="ast-legend-item" style={{ color: 'var(--accent-orange)' }}>
                      ● BinaryOp
                    </span>
                    <span className="ast-legend-item" style={{ color: 'var(--accent-cyan)' }}>
                      ● Control Flow
                    </span>
                    <span className="ast-legend-item" style={{ color: 'var(--token-num)' }}>
                      ● Literals
                    </span>
                  </div>
                </div>
                <div className="ast-scroll" id="astScroll">
                  {astError ? (
                    <div className="error-banner">
                      <span className="error-banner-icon">✕</span>
                      <span>{astError.message}</span>
                    </div>
                  ) : !ast ? (
                    <div className="placeholder">
                      <div className="placeholder-icon">⛉</div>
                      <div className="placeholder-text">Abstract Syntax Tree will appear here</div>
                      <div className="placeholder-hint">Click Run to parse your code</div>
                    </div>
                  ) : astViewMode === 'text' ? (
                    <pre className="ast-text-tree-pre">{renderASTText(ast)}</pre>
                  ) : (
                    <div
                      className="ast-tree"
                      dangerouslySetInnerHTML={{ __html: renderASTNode(ast, 0) }}
                    />
                  )}
                </div>
                <div className="ast-footer-hint">
                  <span>
                    💡 <b>Compiler Architecture:</b> Pratt parsing converts flat tokens into this hierarchical syntax tree preserving operator precedence. Evaluated recursively by Interpreter &bull; Compiled to bytecode by VM.
                  </span>
                </div>
              </div>
            </div>

            {/* 3. BYTECODE PANEL */}
            <div
              className={`tab-panel ${activeTab === 'bytecode' ? 'visible' : ''}`}
              id="panel-bytecode"
            >
              <div className="bytecode-list" id="bytecodeList" ref={bytecodeListRef}>
                {bytecodeError ? (
                  <div className="error-banner">
                    <span className="error-banner-icon">✕</span>
                    <span>{bytecodeError.message}</span>
                  </div>
                ) : !compiledProg ? (
                  <div className="placeholder">
                    <div className="placeholder-icon">≡</div>
                    <div className="placeholder-text">Bytecode instructions will appear here</div>
                    <div className="placeholder-hint">Click Run with VM mode to compile</div>
                  </div>
                ) : (
                  compiledProg.code.map((instr, idx) => {
                    const curIP = vmState.done ? -1 : vmState.ip;
                    let rowCls = 'bc-row';
                    if (idx === curIP) rowCls += ' current';
                    else if (curIP > 0 && idx < curIP) rowCls += ' past';
                    const arg = instrArg(instr, compiledProg.varNames);
                    return (
                      <div className={rowCls} id={`bc-row-${idx}`} key={idx}>
                        <span className="bc-idx">{idx}</span>
                        <span className={`bc-op ${opcodeClass(instr.op)}`}>{instr.op}</span>
                        <span className="bc-arg">{arg}</span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* 4. VM / STACK DEBUGGER PANEL */}
            <div className={`tab-panel ${activeTab === 'vm' ? 'visible' : ''}`} id="panel-vm">
              <div className="vm-panel">
                <div className="vm-controls">
                  <button
                    className="step-btn primary"
                    id="stepBtn"
                    onClick={stepVM}
                    disabled={!vmInstance || vmState.done}
                  >
                    ⇥ Step
                  </button>
                  <button
                    className="step-btn"
                    id="runAllBtn"
                    onClick={runAllVM}
                    disabled={!vmInstance || vmState.done}
                  >
                    ▶ Run All
                  </button>
                  <button
                    className="step-btn"
                    id="resetVMBtn"
                    onClick={resetVM}
                    disabled={!compiledProg}
                  >
                    ↺ Reset
                  </button>
                  <span className="vm-status">
                    IP: <span className="ip-val">{vmState.done ? 'HALT' : vmState.ip}</span>
                    &nbsp;Stack: <span className="ip-val">{vmState.stack.length}</span>
                  </span>
                </div>
                <div className="vm-explain-box" id="vmExplainBox">
                  <span className="vm-explain-op">{vmExplain.op}</span>
                  <span className="vm-explain-text">{vmExplain.text}</span>
                </div>
                <div className="vm-body">
                  {/* Col 1: Instructions */}
                  <div className="vm-col instructions-col">
                    <div className="stack-label-row">
                      <span>Instructions</span>
                      <span className="col-count-badge">
                        {compiledProg ? `${compiledProg.code.length} instrs` : '0 instrs'}
                      </span>
                    </div>
                    <div className="vm-instr-scroll" id="vmInstrList" ref={vmInstrListRef}>
                      {!compiledProg ? (
                        <div className="vm-instr-empty">
                          Run in VM mode to view bytecode instructions
                        </div>
                      ) : (
                        compiledProg.code.map((instr, idx) => {
                          const curIP = vmState.done ? -1 : vmState.ip;
                          let rowCls = 'vm-instr-row';
                          if (idx === curIP) rowCls += ' current';
                          else if (curIP > 0 && idx < curIP) rowCls += ' past';
                          const arg = instrArg(instr, compiledProg.varNames);
                          return (
                            <div className={rowCls} id={`vm-instr-${idx}`} key={idx}>
                              <span className="vm-instr-ptr">▶</span>
                              <span className="vm-instr-ip">{String(idx).padStart(2, '0')}</span>
                              <span className={`vm-instr-op ${opcodeClass(instr.op)}`}>
                                {instr.op}
                              </span>
                              <span className="vm-instr-arg">{arg}</span>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Col 2: Operand Stack */}
                  <div className="vm-col stack-col">
                    <div className="stack-label-row">
                      <span>Operand Stack (LIFO)</span>
                      <span className="col-count-badge">
                        {vmState.stack.length} item{vmState.stack.length !== 1 ? 's' : ''}
                      </span>
                    </div>
                    <div className="stack-visual-wrapper">
                      <div
                        className="stack-top-badge"
                        style={{ visibility: vmState.stack.length > 0 ? 'visible' : 'hidden' }}
                      >
                        TOP OF STACK ▲
                      </div>
                      <div className="stack-visual" id="stackVisual" ref={stackVisualRef}>
                        {vmState.stack.length === 0 ? (
                          <div className="stack-empty-msg">Stack is empty (depth: 0)</div>
                        ) : (
                          vmState.stack.map((v, i) => {
                            const isTop = i === vmState.stack.length - 1;
                            const typeStr = typeof v;
                            let typeClass = 'val-num';
                            if (typeStr === 'string') typeClass = 'val-str';
                            else if (typeStr === 'boolean') typeClass = 'val-bool';
                            const display = typeStr === 'string' ? `"${v}"` : String(v);
                            return (
                              <div
                                className={`stack-frame ${isTop ? 'top-of-stack' : ''}`}
                                key={i}
                              >
                                <span className="stack-idx">[{i}]</span>
                                <span className={`stack-val ${typeClass}`}>{display}</span>
                                <span className="stack-type-badge">{typeStr}</span>
                                {isTop && <span className="stack-top-flag">TOP ▲</span>}
                              </div>
                            );
                          })
                        )}
                      </div>
                      <div className="stack-base-plate">STACK BASE [0]</div>
                    </div>
                  </div>

                  {/* Col 3: Variables */}
                  <div className="vm-col vars-col">
                    <div className="stack-label-row">
                      <span>Variables / Slots</span>
                      <span className="col-count-badge">
                        {compiledProg ? `${compiledProg.varNames.length} vars` : '0 vars'}
                      </span>
                    </div>
                    <div className="vars-scroll" id="varsTable">
                      {!compiledProg || compiledProg.varNames.length === 0 ? (
                        <div className="vars-empty">No variables yet</div>
                      ) : (
                        compiledProg.varNames.map((name, i) => {
                          const v = vmState.vars[i];
                          const display = typeof v === 'string' ? `"${v}"` : String(v);
                          const typeStr = typeof v;
                          return (
                            <div className="var-row" key={i}>
                              <div>
                                <span className="var-name">{name}</span>
                                <span className="var-slot">[{i}]</span>
                              </div>
                              <div>
                                <span className="var-value">{display}</span>
                                <span className="var-type">{typeStr}</span>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 5. OUTPUT PANEL */}
            <div
              className={`tab-panel ${activeTab === 'output' ? 'visible' : ''}`}
              id="panel-output"
            >
              <div className="output-panel">
                <div className="output-toolbar">
                  <span
                    style={{
                      fontSize: '11px',
                      color: 'var(--text-muted)',
                      fontWeight: 600,
                      letterSpacing: '0.5px',
                      textTransform: 'uppercase'
                    }}
                  >
                    Filter
                  </span>
                  <button
                    className={`output-filter-btn ${outputFilter === 'all' ? 'active' : ''}`}
                    data-filter="all"
                    onClick={() => setOutputFilter('all')}
                  >
                    All
                  </button>
                  <button
                    className={`output-filter-btn ${outputFilter === 'print' ? 'active' : ''}`}
                    data-filter="print"
                    onClick={() => setOutputFilter('print')}
                  >
                    Print
                  </button>
                  <button
                    className={`output-filter-btn ${outputFilter === 'alert' ? 'active' : ''}`}
                    data-filter="alert"
                    onClick={() => setOutputFilter('alert')}
                  >
                    Alert
                  </button>
                  <button
                    className={`output-filter-btn ${outputFilter === 'error' ? 'active' : ''}`}
                    data-filter="error"
                    onClick={() => setOutputFilter('error')}
                  >
                    Errors
                  </button>
                  <button
                    className="icon-btn"
                    style={{ marginLeft: 'auto' }}
                    title="Clear output"
                    onClick={clearOutput}
                  >
                    ✕
                  </button>
                </div>
                <div className="output-scroll" id="outputScroll" ref={outputScrollRef}>
                  {filteredOutput.length === 0 ? (
                    <div className="output-empty" id="outputEmpty">
                      No output yet — click Run to execute your program.
                    </div>
                  ) : (
                    filteredOutput.map((line, idx) => (
                      <div className={`out-line out-${line.type}`} key={idx}>
                        <span className="out-prefix">{prefixMap[line.type] || ''}</span>
                        <span className="out-text">{line.text}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* 6. COMPARE PANEL */}
            <div
              className={`tab-panel ${activeTab === 'compare' ? 'visible' : ''}`}
              id="panel-compare"
            >
              <div className="compare-container">
                <div className="compare-header-bar">
                  <div className="compare-header-title">
                    <span className="compare-header-icon">⇄</span>
                    <span>Dual Engine Side-by-Side Comparison</span>
                  </div>
                  <div className="compare-header-actions">
                    <span
                      className={`cmp-status-badge ${
                        compareHasError
                          ? 'mismatch'
                          : compareIsMatch
                          ? 'match'
                          : compareResult.hasRun
                          ? 'mismatch'
                          : ''
                      }`}
                      id="cmpStatusBadge"
                    >
                      {compareHasError
                        ? 'Runtime / Syntax Error'
                        : compareIsMatch
                        ? '✓ Verified Match'
                        : compareResult.hasRun
                        ? 'Outputs Differ'
                        : 'Ready'}
                    </span>
                    <button
                      className="run-both-action-btn"
                      onClick={() => {
                        setMode('both');
                        runProgram(undefined, { openTerminal: true });
                      }}
                    >
                      <svg width="10" height="10" viewBox="0 0 12 12" fill="currentColor">
                        <path d="M2 1.5l9 4.5-9 4.5V1.5z" />
                      </svg>
                      Run Both &amp; Compare
                    </button>
                  </div>
                </div>

                {compareIsMatch && (
                  <div className="compare-match-banner" style={{ display: 'flex' }}>
                    <span className="cmp-match-icon">✓</span>
                    <span className="cmp-match-text">
                      Outputs are 100% identical across both execution engines ({interpReal.length}{' '}
                      value{interpReal.length > 1 ? 's' : ''}).
                    </span>
                  </div>
                )}

                <div className="compare-panel">
                  <div className="compare-col">
                    <div className="compare-col-header">
                      <div className="col-dot" style={{ background: 'var(--accent-green)' }}></div>
                      <span>Tree-Walk Interpreter</span>
                      <span className="col-tag">Recursive AST</span>
                    </div>
                    <div className="compare-col-sub">
                      Direct tree traversal &bull; std::unordered_map
                    </div>
                    <div className="compare-scroll" id="compareInterpScroll">
                      {compareResult.interpLines.length === 0 ? (
                        <div className="cmp-empty-box">
                          <div className="cmp-empty-icon">🌳</div>
                          <div className="cmp-empty-title">Interpreter output will appear here</div>
                          <div className="cmp-empty-desc">
                            Recursively walks AST nodes and evaluates expressions dynamically.
                          </div>
                        </div>
                      ) : (
                        compareResult.interpLines.map((l, i) => {
                          let cls = 'cmp-line';
                          let pfx = '';
                          if (l.type === 'alert') {
                            cls += ' alert-line';
                            pfx = '[ALERT] ';
                          } else if (l.type === 'error') {
                            cls += ' error-line';
                          } else if (l.type === 'system') {
                            cls += ' sys-line';
                          }
                          return (
                            <div className={cls} key={i}>
                              {pfx}
                              {l.text}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  <div className="compare-col">
                    <div className="compare-col-header">
                      <div className="col-dot" style={{ background: 'var(--accent-blue)' }}></div>
                      <span>Stack Bytecode VM</span>
                      <span className="col-tag">Linear Bytecode</span>
                    </div>
                    <div className="compare-col-sub">
                      Stack machine &bull; O(1) indexed variable slots
                    </div>
                    <div className="compare-scroll" id="compareVMScroll">
                      {compareResult.vmLines.length === 0 ? (
                        <div className="cmp-empty-box">
                          <div className="cmp-empty-icon">⚡</div>
                          <div className="cmp-empty-title">Bytecode VM output will appear here</div>
                          <div className="cmp-empty-desc">
                            Compiles AST to flat bytecode instructions and evaluates on operand
                            stack.
                          </div>
                        </div>
                      ) : (
                        compareResult.vmLines.map((l, i) => {
                          let cls = 'cmp-line';
                          let pfx = '';
                          if (l.type === 'alert') {
                            cls += ' alert-line';
                            pfx = '[ALERT] ';
                          } else if (l.type === 'error') {
                            cls += ' error-line';
                          } else if (l.type === 'system') {
                            cls += ' sys-line';
                          }
                          return (
                            <div className={cls} key={i}>
                              {pfx}
                              {l.text}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 7. PIPELINE PANEL */}
            <div
              className={`tab-panel ${activeTab === 'pipeline' ? 'visible' : ''}`}
              id="panel-pipeline"
            >
              <PipelineTab onSwitchTab={setActiveTab} onSetMode={setMode} />
            </div>

            {/* 8. REFERENCE PANEL */}
            <div
              className={`tab-panel ${activeTab === 'reference' ? 'visible' : ''}`}
              id="panel-reference"
            >
              <ReferenceTab />
            </div>
          </div>
        </div>
      </div>

      {/* ══════════════════════ TERMINAL DRAWER ══════════════════════ */}
      <Terminal
        isOpen={isTerminalOpen}
        isMinimized={isTerminalMinimized}
        isMaximized={isTerminalMaximized}
        height={terminalHeight}
        onClose={() => setIsTerminalOpen(false)}
        onToggleMinimize={() => setIsTerminalMinimized((prev) => !prev)}
        onToggleMaximize={() => {
          setIsTerminalMaximized((prev) => !prev);
          setIsTerminalMinimized(false);
        }}
        onClear={() => {
          setTerminalSessions([]);
          setOutputLines([]);
        }}
        onReRun={() => runProgram(undefined, { openTerminal: true })}
        onResizeStart={handleTerminalResizeStart}
        sessions={terminalSessions}
        currentMode={mode}
        onExecuteCommand={handleTerminalCommand}
        status={status}
      />

      {/* ══════════════════════ EXPLAIN CODE MODAL ══════════════════════ */}
      <div
        className={`explain-modal-backdrop ${explainModalOpen ? 'show' : ''}`}
        id="explainModal"
        onClick={() => setExplainModalOpen(false)}
      >
        <div className="explain-modal-content" onClick={(e) => e.stopPropagation()}>
          <div className="explain-modal-header">
            <div className="explain-modal-title">
              <span>💡 Code Analysis &amp; Execution Walkthrough</span>
            </div>
            <button className="icon-btn" onClick={() => setExplainModalOpen(false)}>
              ✕
            </button>
          </div>
          <div className="explain-modal-body" id="explainModalBody">
            <div className="explain-sec">
              <div className="explain-sec-title">📌 Executive Program Summary</div>
              <div style={{ fontSize: '12.5px', color: 'var(--text-primary)', lineHeight: 1.6 }}>
                This MiniLang program contains <b>{explainData.tokenCount} tokens</b>.{' '}
                {explainData.uniqueVars.length ? (
                  <>
                    It declares variable(s):{' '}
                    <code style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>
                      {explainData.uniqueVars.join(', ')}
                    </code>
                    .
                  </>
                ) : (
                  'No persistent variable declarations were found.'
                )}
                {explainData.hasLoops && ' It uses while loops to perform iterative logic.'}
                {explainData.hasConds && ' It uses conditional branching (if/else).'}
                {explainData.hasArithmetic &&
                  ' It executes mathematical expressions using Pratt operator precedence.'}
                {explainData.hasAlerts &&
                  ' It issues rule-based diagnostic alerts using alert.'}
                {explainData.hasPrints && ' It displays runtime results to stdout using print.'}
              </div>
            </div>

            <div className="explain-sec">
              <div className="explain-sec-title">⚙️ Execution Pipeline Walkthrough</div>
              <div className="explain-script-box">
                <b>1. Lexical Analysis:</b> The lexer scans raw source code, strips whitespace and
                comments, and converts keywords, identifiers, and literals into a strongly-typed token
                stream.
                <br />
                <br />
                <b>2. Pratt Parsing:</b> The parser uses top-down operator precedence (binding power)
                to construct the Abstract Syntax Tree (AST), ensuring mathematical and logical
                precedence are strictly respected without ambiguous grammar rules.
                <br />
                <br />
                {explainData.hasLoops && (
                  <>
                    <b>3. Loop Control Flow:</b> In the VM, the while loop is compiled with a{' '}
                    <code>JUMP_FALSE</code> opcode that exits the loop when the condition evaluates
                    to false, and an unconditional <code>JUMP</code> opcode at the end of the block
                    that jumps back to the loop start (using backpatching).
                    <br />
                    <br />
                  </>
                )}
                {explainData.hasArithmetic && (
                  <>
                    <b>4. Stack Evaluation:</b> In the Stack VM, binary operations are evaluated in
                    postfix order by pushing operands onto the LIFO stack, popping the top two operands
                    on <code>ADD/SUB/MUL/DIV</code>, and pushing the computed result back.
                    <br />
                    <br />
                  </>
                )}
                <b>5. Dual Engine Execution:</b> Running with <b>Both</b> mode demonstrates that the
                recursive Tree-Walk Interpreter (using hash table environment) and the Bytecode VM
                (using flat memory slots and an operand stack) produce the exact same deterministic
                results.
              </div>
            </div>

            <div className="explain-sec">
              <div className="explain-sec-title">🗂️ Data Structures &amp; Algorithms Exercised</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                <span className="explain-tag">
                  <b>N-ary Tree:</b> AST Representation
                </span>
                {explainData.hasArithmetic && (
                  <span className="explain-tag">
                    <b>Recursion:</b> Pratt Precedence Binding
                  </span>
                )}
                {explainData.hasLoops && (
                  <span className="explain-tag">
                    <b>Graph/Control Flow:</b> JUMP Backpatching
                  </span>
                )}
                {explainData.uniqueVars.length > 0 && (
                  <span className="explain-tag">
                    <b>Hash Table:</b> Interpreter Symbol Table
                  </span>
                )}
                <span className="explain-tag">
                  <b>LIFO Stack:</b> VM Expression Evaluation
                </span>
                <span className="explain-tag">
                  <b>Flat Vector:</b> Bytecode Instruction Array
                </span>
              </div>
            </div>

            {explainData.parseErr && (
              <div className="explain-sec" style={{ borderColor: 'rgba(247,118,142,0.4)' }}>
                <div className="explain-sec-title" style={{ color: 'var(--accent-red)' }}>
                  ⚠️ Syntax Notice
                </div>
                <div style={{ fontSize: '12px', color: 'var(--accent-red)' }}>
                  {explainData.parseErr}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ══════════════════════ STATUS BAR ══════════════════════ */}
      <div className="statusbar">
        <div className="sb-item">
          <div className={`sb-dot ${status.state === 'err' ? 'red' : ''}`} id="sbDot"></div>
          <span id="sbStatus">{status.msg}</span>
        </div>
        <span className="sb-sep">·</span>
        <span id="sbMode">
          {mode === 'interpreter'
            ? 'Interpreter'
            : mode === 'vm'
            ? 'VM'
            : 'Both'}
        </span>
        <span className="sb-sep">·</span>
        <span id="sbLines">
          {lineCount} line{lineCount !== 1 ? 's' : ''}
        </span>
        <span className="sb-sep">·</span>
        <span id="sbTokens">
          {validTokens.length} token{validTokens.length !== 1 ? 's' : ''}
        </span>
        <span className="sb-sep">·</span>
        <div
          className="sb-item sb-terminal-btn"
          onClick={() => {
            setIsTerminalOpen((prev) => !prev);
            setIsTerminalMinimized(false);
          }}
          title="Toggle Terminal panel"
        >
          <span className="sb-term-icon">&gt;_</span>
          <span>Terminal {isTerminalOpen ? (isTerminalMinimized ? '▲' : '▼') : '▲'}</span>
        </div>
      </div>
    </>
  );
}
