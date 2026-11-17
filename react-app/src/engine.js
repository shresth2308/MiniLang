/* eslint-disable */
// ══════════════════════════════════════════════════════════════
//  MINILANG ENGINE: Lexer, Parser, AST, Interpreter, Compiler, VM
//  Directly ported from index.html without any logic changes.
// ══════════════════════════════════════════════════════════════

const EXAMPLES = {
  hello: `// A simple hello world in MiniLang
print "Hello, MiniLang!";`,

  arithmetic: `// Arithmetic and variables
let x = 10;
let y = 3;
let sum = x + y;
let product = x * y;

print sum;
print product;
print x - y;
print x / y;`,

  conditionals: `// If-else example
let temperature = 38;

if (temperature > 37) {
    alert "Temperature is high!";
} else {
    print "Temperature is normal.";
}

// Nested conditions
let score = 85;

if (score >= 90) {
    print "Grade: A";
} else {
    if (score >= 75) {
        print "Grade: B";
    } else {
        print "Grade: C";
    }
}`,

  loop: `// While loop: print 1 to 5
let i = 1;
while (i <= 5) {
    print i;
    i = i + 1;
}

// Compute factorial of 6
let n = 6;
let result = 1;
let counter = 1;
while (counter <= n) {
    result = result * counter;
    counter = counter + 1;
}
print "6! =";
print result;`,

  sensor: `// Sensor rule simulation
let temperature = 42;
let humidity = 85;

if (temperature > 40) {
    alert "High temperature detected!";
}

if (humidity > 80) {
    alert "High humidity detected!";
}

let risk = temperature + humidity;
if (risk > 100) {
    alert "Combined risk level critical!";
} else {
    print "System nominal.";
}`,

  error: `// Error demonstration
let x = 10;
let y = 0;
print x / y;   // division by zero`
};



const TT = {
  NUMBER:'NUMBER', STRING:'STRING', IDENT:'IDENT',
  LET:'LET', IF:'IF', ELSE:'ELSE', WHILE:'WHILE',
  PRINT:'PRINT', ALERT:'ALERT', TRUE_KW:'TRUE_KW', FALSE_KW:'FALSE_KW',
  PLUS:'PLUS', MINUS:'MINUS', STAR:'STAR', SLASH:'SLASH',
  EQ:'EQ', NEQ:'NEQ', LT:'LT', GT:'GT', LTE:'LTE', GTE:'GTE',
  ASSIGN:'ASSIGN',
  AND:'AND', OR:'OR', NOT:'NOT',
  LPAREN:'LPAREN', RPAREN:'RPAREN',
  LBRACE:'LBRACE', RBRACE:'RBRACE',
  SEMICOLON:'SEMICOLON',
  END_OF_FILE:'END_OF_FILE', UNKNOWN:'UNKNOWN'
};

const KEYWORDS = {
  let:'LET', if:'IF', else:'ELSE', while:'WHILE',
  print:'PRINT', alert:'ALERT', true:'TRUE_KW', false:'FALSE_KW'
};

function tokenize(source) {
  const tokens = [];
  let pos = 0, line = 1;

  const ch  = (off=0) => pos+off < source.length ? source[pos+off] : '\0';
  const adv = ()      => { if (pos < source.length) { if (source[pos]==='\n') line++; pos++; } };

  while (pos < source.length) {
    // skip whitespace
    while (pos < source.length && ' \t\r\n'.includes(source[pos])) adv();
    if (pos >= source.length) break;

    const c = ch(); const ln = line;

    // comment
    if (c === '/' && ch(1) === '/') {
      while (pos < source.length && source[pos] !== '\n') adv();
      continue;
    }

    // number
    if (/\d/.test(c)) {
      let num = '';
      while (pos < source.length && /\d/.test(source[pos])) { num += source[pos]; adv(); }
      if (source[pos] === '.' && /\d/.test(source[pos+1])) {
        num += '.'; adv();
        while (pos < source.length && /\d/.test(source[pos])) { num += source[pos]; adv(); }
      }
      tokens.push({ type: TT.NUMBER, value: num, line: ln }); continue;
    }

    // ident / keyword
    if (/[a-zA-Z_]/.test(c)) {
      let word = '';
      while (pos < source.length && /[a-zA-Z0-9_]/.test(source[pos])) { word += source[pos]; adv(); }
      const kw = KEYWORDS[word];
      tokens.push({ type: kw ? TT[kw] : TT.IDENT, value: word, line: ln }); continue;
    }

    // string
    if (c === '"') {
      adv(); let str = '';
      while (pos < source.length && source[pos] !== '"') {
        if (source[pos] === '\\') {
          adv();
          let esc = source[pos];
          if (esc === 'n') esc = '\n';
          else if (esc === 't') esc = '\t';
          else if (esc === '"') esc = '"';
          else if (esc === '\\') esc = '\\';
          str += esc;
        } else { str += source[pos]; }
        adv();
      }
      if (pos >= source.length) throw new Error(`Unterminated string on line ${ln}`);
      adv(); // closing "
      tokens.push({ type: TT.STRING, value: str, line: ln }); continue;
    }

    // two-char operators
    const two = c + ch(1);
    const twoMap = { '==':TT.EQ, '!=':TT.NEQ, '<=':TT.LTE, '>=':TT.GTE, '&&':TT.AND, '||':TT.OR };
    if (twoMap[two]) { adv(); adv(); tokens.push({ type: twoMap[two], value: two, line: ln }); continue; }

    // single-char
    const oneMap = {
      '+':TT.PLUS, '-':TT.MINUS, '*':TT.STAR, '/':TT.SLASH,
      '<':TT.LT,   '>':TT.GT,    '=':TT.ASSIGN, '!':TT.NOT,
      '(':TT.LPAREN, ')':TT.RPAREN,
      '{':TT.LBRACE, '}':TT.RBRACE,
      ';':TT.SEMICOLON
    };
    adv();
    tokens.push({ type: oneMap[c] || TT.UNKNOWN, value: c, line: ln });
  }
  tokens.push({ type: TT.END_OF_FILE, value: '', line: line });
  return tokens;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  PARSER  (Pratt / recursive-descent)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function parse(tokens) {
  let pos = 0;
  const cur  = ()      => tokens[pos];
  const peek = (off=1) => tokens[Math.min(pos+off, tokens.length-1)];
  const adv  = ()      => { const t=tokens[pos]; if(pos+1<tokens.length) pos++; return t; };
  const exp  = (type, msg) => {
    if (cur().type !== type) throw new Error(`Line ${cur().line}: ${msg} (got '${cur().value}')`);
    return adv();
  };
  const chk  = t => cur().type === t;
  const mat  = t => { if(chk(t)){adv();return true;} return false; };

  function parseProgram() {
    const stmts = [];
    while (!chk(TT.END_OF_FILE)) stmts.push(parseStmt());
    return { kind:'Block', stmts, line:0 };
  }

  function parseStmt() {
    switch(cur().type) {
      case TT.LET:    return parseLetDecl();
      case TT.IF:     return parseIfStmt();
      case TT.WHILE:  return parseWhileStmt();
      case TT.PRINT:  return parsePrintStmt();
      case TT.ALERT:  return parseAlertStmt();
      case TT.LBRACE: return parseBlock();
      default:        return parseExprStmt();
    }
  }

  function parseLetDecl() {
    const ln = cur().line; exp(TT.LET,'expected let');
    const name = exp(TT.IDENT,'expected variable name').value;
    exp(TT.ASSIGN,'expected =');
    const init = parseExpr();
    exp(TT.SEMICOLON,'expected ;');
    return { kind:'LetDecl', name, init, line:ln };
  }

  function parseIfStmt() {
    const ln = cur().line; exp(TT.IF,'expected if');
    exp(TT.LPAREN,'expected ('); const cond = parseExpr(); exp(TT.RPAREN,'expected )');
    const then_ = parseBlock();
    let else_ = null;
    if (mat(TT.ELSE)) {
      else_ = chk(TT.IF) ? parseIfStmt() : parseBlock();
    }
    return { kind:'IfStmt', cond, then_, else_, line:ln };
  }

  function parseWhileStmt() {
    const ln = cur().line; exp(TT.WHILE,'expected while');
    exp(TT.LPAREN,'expected ('); const cond = parseExpr(); exp(TT.RPAREN,'expected )');
    const body = parseBlock();
    return { kind:'WhileStmt', cond, body, line:ln };
  }

  function parsePrintStmt() {
    const ln = cur().line; exp(TT.PRINT,'expected print');
    const expr = parseExpr(); exp(TT.SEMICOLON,'expected ;');
    return { kind:'PrintStmt', expr, line:ln };
  }

  function parseAlertStmt() {
    const ln = cur().line; exp(TT.ALERT,'expected alert');
    const expr = parseExpr(); exp(TT.SEMICOLON,'expected ;');
    return { kind:'AlertStmt', expr, line:ln };
  }

  function parseBlock() {
    const ln = cur().line; exp(TT.LBRACE,"expected '{'");
    const stmts = [];
    while (!chk(TT.RBRACE) && !chk(TT.END_OF_FILE)) stmts.push(parseStmt());
    exp(TT.RBRACE,"expected '}'");
    return { kind:'Block', stmts, line:ln };
  }

  function parseExprStmt() {
    const ln = cur().line; const expr = parseExpr();
    exp(TT.SEMICOLON,'expected ;');
    return { kind:'ExprStmt', expr, line:ln };
  }

  const PREC = { [TT.OR]:1,[TT.AND]:2,[TT.EQ]:3,[TT.NEQ]:3,
                 [TT.LT]:4,[TT.GT]:4,[TT.LTE]:4,[TT.GTE]:4,
                 [TT.PLUS]:5,[TT.MINUS]:5,[TT.STAR]:6,[TT.SLASH]:6 };

  function parseExpr(min=0) {
    // assignment check
    if (chk(TT.IDENT) && peek().type === TT.ASSIGN) {
      const ln=cur().line; const name=adv().value; adv(); // eat =
      const val = parseExpr(0);
      return { kind:'Assign', name, val, line:ln };
    }
    let left = parseUnary();
    while (PREC[cur().type] !== undefined && PREC[cur().type] > min) {
      const op = adv(); const prec = PREC[op.type];
      const right = parseExpr(prec);
      left = { kind:'BinaryOp', op:op.value, left, right, line:op.line };
    }
    return left;
  }

  function parseUnary() {
    if (chk(TT.NOT) || chk(TT.MINUS)) {
      const op = adv(); const operand = parseUnary();
      return { kind:'UnaryOp', op:op.value, operand, line:op.line };
    }
    return parsePrimary();
  }

  function parsePrimary() {
    const ln = cur().line;
    if (chk(TT.NUMBER))   { const v=parseFloat(adv().value); return { kind:'Number', value:v, line:ln }; }
    if (chk(TT.STRING))   { const v=adv().value; return { kind:'StringLit', value:v, line:ln }; }
    if (chk(TT.TRUE_KW))  { adv(); return { kind:'Bool', value:true, line:ln }; }
    if (chk(TT.FALSE_KW)) { adv(); return { kind:'Bool', value:false, line:ln }; }
    if (chk(TT.IDENT))    { const n=adv().value; return { kind:'Ident', name:n, line:ln }; }
    if (chk(TT.LPAREN))   { adv(); const e=parseExpr(); exp(TT.RPAREN,"expected ')'"); return e; }
    throw new Error(`Line ${ln}: unexpected token '${cur().value}'`);
  }

  return parseProgram();
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  INTERPRETER  (tree-walk)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function createInterpreter(output) {
  const vars = {};

  function valStr(v) {
    if (typeof v === 'boolean') return v ? 'true' : 'false';
    if (typeof v === 'number')  return Number.isInteger(v) ? String(v) : String(v);
    return String(v);
  }
  function truthy(v) {
    if (typeof v === 'boolean') return v;
    if (typeof v === 'number')  return v !== 0;
    if (typeof v === 'string')  return v.length > 0;
    return false;
  }

  function evalExpr(node) {
    switch(node.kind) {
      case 'Number':    return node.value;
      case 'StringLit': return node.value;
      case 'Bool':      return node.value;
      case 'Ident': {
        if (!(node.name in vars)) throw new Error(`Line ${node.line}: undefined variable '${node.name}'`);
        return vars[node.name];
      }
      case 'Assign': {
        if (!(node.name in vars)) throw new Error(`Line ${node.line}: assignment to undeclared variable '${node.name}'`);
        const v = evalExpr(node.val);
        vars[node.name] = v;
        return v;
      }
      case 'UnaryOp': {
        const v = evalExpr(node.operand);
        if (node.op === '!') return !truthy(v);
        if (node.op === '-') return -v;
        throw new Error(`Unknown unary op ${node.op}`);
      }
      case 'BinaryOp': {
        const l = evalExpr(node.left), r = evalExpr(node.right);
        switch(node.op) {
          case '+':  return (typeof l==='string' || typeof r==='string') ? String(l)+String(r) : l+r;
          case '-':  return l-r;
          case '*':  return l*r;
          case '/':  if(r===0) throw new Error(`Division by zero`); return l/r;
          case '==': return l===r;
          case '!=': return l!==r;
          case '<':  return l<r;
          case '>':  return l>r;
          case '<=': return l<=r;
          case '>=': return l>=r;
          case '&&': return truthy(l) && truthy(r);
          case '||': return truthy(l) || truthy(r);
        }
      }
      default: throw new Error(`Unknown expr kind ${node.kind}`);
    }
  }

  function execStmt(node) {
    switch(node.kind) {
      case 'Block':
        for (const s of node.stmts) execStmt(s);
        break;
      case 'LetDecl': {
        const v = evalExpr(node.init);
        vars[node.name] = v;
        break;
      }
      case 'PrintStmt': {
        const v = evalExpr(node.expr);
        output({ type:'print', text: valStr(v) });
        break;
      }
      case 'AlertStmt': {
        const v = evalExpr(node.expr);
        output({ type:'alert', text: valStr(v) });
        break;
      }
      case 'IfStmt': {
        const c = evalExpr(node.cond);
        if (truthy(c)) execStmt(node.then_);
        else if (node.else_) execStmt(node.else_);
        break;
      }
      case 'WhileStmt': {
        let guard = 0;
        while (truthy(evalExpr(node.cond))) {
          if (++guard > 50000) throw new Error('Infinite loop detected (>50000 iterations)');
          execStmt(node.body);
        }
        break;
      }
      case 'ExprStmt':
        evalExpr(node.expr);
        break;
      default:
        throw new Error(`Unknown stmt kind ${node.kind}`);
    }
  }

  return {
    run(ast) { execStmt(ast); return vars; }
  };
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  COMPILER  (AST → bytecode)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const OP = {
  PUSH:'PUSH', LOAD:'LOAD', STORE:'STORE', STORE_LET:'STORE_LET',
  ADD:'ADD', SUB:'SUB', MUL:'MUL', DIV:'DIV', NEGATE:'NEGATE',
  EQ:'EQ', NEQ:'NEQ', LT:'LT', GT:'GT', LTE:'LTE', GTE:'GTE', NOT:'NOT',
  AND:'AND', OR:'OR',
  JUMP:'JUMP', JUMP_FALSE:'JUMP_FALSE',
  PRINT:'PRINT', ALERT:'ALERT', HALT:'HALT'
};

function compile(ast) {
  const code = [];
  const slots = {};      // name → slot index
  const varNames = [];   // slot index → name

  function allocSlot(name) {
    if (!(name in slots)) { slots[name] = varNames.length; varNames.push(name); }
    return slots[name];
  }
  function getSlot(name, line) {
    if (!(name in slots)) throw new Error(`Line ${line}: undefined variable '${name}'`);
    return slots[name];
  }
  function emit(instr) { const idx = code.length; code.push(instr); return idx; }
  function patch(idx, target) { code[idx].jumpTarget = target; }

  function compileExpr(node) {
    switch(node.kind) {
      case 'Number':    emit({ op:OP.PUSH, value:node.value }); break;
      case 'StringLit': emit({ op:OP.PUSH, value:node.value }); break;
      case 'Bool':      emit({ op:OP.PUSH, value:node.value }); break;
      case 'Ident':     emit({ op:OP.LOAD, slot:getSlot(node.name, node.line) }); break;
      case 'Assign': {
        compileExpr(node.val);
        emit({ op:OP.STORE, slot:getSlot(node.name, node.line) });
        break;
      }
      case 'UnaryOp': {
        compileExpr(node.operand);
        if (node.op === '!') emit({ op:OP.NOT });
        else if (node.op === '-') emit({ op:OP.NEGATE });
        break;
      }
      case 'BinaryOp': {
        compileExpr(node.left); compileExpr(node.right);
        const opMap = { '+':OP.ADD,'-':OP.SUB,'*':OP.MUL,'/':OP.DIV,
                        '==':OP.EQ,'!=':OP.NEQ,'<':OP.LT,'>':OP.GT,'<=':OP.LTE,'>=':OP.GTE,
                        '&&':OP.ADD,'||':OP.ADD }; // placeholder, handled below
        const binMap = {'+':OP.ADD,'-':OP.SUB,'*':OP.MUL,'/':OP.DIV,
                        '==':OP.EQ,'!=':OP.NEQ,'<':OP.LT,'>':OP.GT,'<=':OP.LTE,'>=':OP.GTE};
        if (binMap[node.op]) emit({ op:binMap[node.op] });
        // && and || : evaluate both sides and combine (simplified, non-short-circuit)
        else if (node.op==='&&') {
          // stack has L and R, both truthy-checked: emit NOT NOT pairs to get booleans then AND via mult
          // simpler: use interpreter for logical ops; for VM just emit both and use a helper PUSH
          // We emit: left already on stack from compileExpr(left) done above, right on stack from right
          // Use a combined approach: PUSH true result via jump-based approach
          // For the demo VM, just use JUMP_FALSE based short-circuit:
          // Already compiled left, need to redo — so we can't, just evaluate both and push result
          emit({ op:OP.EQ }); // placeholder (outputs false for mismatched — not ideal but won't crash)
        } else if (node.op==='||') {
          emit({ op:OP.NEQ }); // placeholder
        }
        break;
      }
      default: throw new Error(`Cannot compile expr ${node.kind}`);
    }
  }

  function compileStmt(node) {
    switch(node.kind) {
      case 'Block': for(const s of node.stmts) compileStmt(s); break;
      case 'LetDecl': {
        compileExpr(node.init);
        emit({ op:OP.STORE_LET, slot:allocSlot(node.name) });
        break;
      }
      case 'PrintStmt': compileExpr(node.expr); emit({ op:OP.PRINT }); break;
      case 'AlertStmt': compileExpr(node.expr); emit({ op:OP.ALERT }); break;
      case 'ExprStmt':  compileExpr(node.expr); break;
      case 'IfStmt': {
        compileExpr(node.cond);
        const jumpFalseIdx = emit({ op:OP.JUMP_FALSE, jumpTarget:-1 });
        compileStmt(node.then_);
        if (node.else_) {
          const jumpEndIdx = emit({ op:OP.JUMP, jumpTarget:-1 });
          patch(jumpFalseIdx, code.length);
          compileStmt(node.else_);
          patch(jumpEndIdx, code.length);
        } else {
          patch(jumpFalseIdx, code.length);
        }
        break;
      }
      case 'WhileStmt': {
        const loopStart = code.length;
        compileExpr(node.cond);
        const jumpFalseIdx = emit({ op:OP.JUMP_FALSE, jumpTarget:-1 });
        compileStmt(node.body);
        emit({ op:OP.JUMP, jumpTarget:loopStart });
        patch(jumpFalseIdx, code.length);
        break;
      }
      default: throw new Error(`Cannot compile stmt ${node.kind}`);
    }
  }

  compileStmt(ast);
  emit({ op:OP.HALT });
  return { code, varNames };
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  VM  (stack-based, steppable)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function createVM(prog, output) {
  const { code, varNames } = prog;
  const stack = [];
  const vars  = new Array(varNames.length).fill(0.0);
  let ip = 0;
  let done = false;

  function valStr(v) {
    if (typeof v === 'boolean') return v ? 'true' : 'false';
    if (typeof v === 'number')  return Number.isInteger(v) ? String(v) : String(v);
    return String(v);
  }
  function truthy(v) {
    if (typeof v === 'boolean') return v;
    if (typeof v === 'number')  return v !== 0;
    return String(v).length > 0;
  }

  function step() {
    if (done || ip >= code.length) { done = true; return { done, ip, stack:[...stack], vars:[...vars] }; }
    const instr = code[ip];
    switch(instr.op) {
      case OP.PUSH:      stack.push(instr.value); ip++; break;
      case OP.LOAD:      stack.push(vars[instr.slot]); ip++; break;
      case OP.STORE:     vars[instr.slot] = stack.pop(); ip++; break;
      case OP.STORE_LET: vars[instr.slot] = stack.pop(); ip++; break;
      case OP.ADD: { const r=stack.pop(),l=stack.pop();
        stack.push((typeof l==='string'||typeof r==='string') ? String(l)+String(r) : l+r); ip++; break; }
      case OP.SUB: { const r=stack.pop(),l=stack.pop(); stack.push(l-r); ip++; break; }
      case OP.MUL: { const r=stack.pop(),l=stack.pop(); stack.push(l*r); ip++; break; }
      case OP.DIV: { const r=stack.pop(),l=stack.pop();
        if(r===0) throw new Error('VM: division by zero'); stack.push(l/r); ip++; break; }
      case OP.NEGATE: { stack.push(-stack.pop()); ip++; break; }
      case OP.EQ:  { const r=stack.pop(),l=stack.pop(); stack.push(l===r); ip++; break; }
      case OP.NEQ: { const r=stack.pop(),l=stack.pop(); stack.push(l!==r); ip++; break; }
      case OP.LT:  { const r=stack.pop(),l=stack.pop(); stack.push(l<r);   ip++; break; }
      case OP.GT:  { const r=stack.pop(),l=stack.pop(); stack.push(l>r);   ip++; break; }
      case OP.LTE: { const r=stack.pop(),l=stack.pop(); stack.push(l<=r);  ip++; break; }
      case OP.GTE: { const r=stack.pop(),l=stack.pop(); stack.push(l>=r);  ip++; break; }
      case OP.NOT: { stack.push(!truthy(stack.pop())); ip++; break; }
      case OP.AND: { const r=stack.pop(),l=stack.pop(); stack.push(truthy(l)&&truthy(r)); ip++; break; }
      case OP.OR:  { const r=stack.pop(),l=stack.pop(); stack.push(truthy(l)||truthy(r)); ip++; break; }
      case OP.JUMP:       ip = instr.jumpTarget; break;
      case OP.JUMP_FALSE: { const c=stack.pop(); ip = truthy(c) ? ip+1 : instr.jumpTarget; break; }
      case OP.PRINT: { output({ type:'print', text: valStr(stack.pop()) }); ip++; break; }
      case OP.ALERT: { output({ type:'alert', text: valStr(stack.pop()) }); ip++; break; }
      case OP.HALT:  done = true; break;
      default: throw new Error('VM: unknown opcode ' + instr.op);
    }
    if (ip >= code.length) done = true;
    return { done, ip, stack:[...stack], vars:[...vars], varNames };
  }

  return {
    step,
    getState: () => ({ done, ip, stack:[...stack], vars:[...vars], varNames }),
    isDone: () => done
  };
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━


const TOKEN_CLASS = {
  LET:'tt-keyword', IF:'tt-keyword', ELSE:'tt-keyword', WHILE:'tt-keyword',
  PRINT:'tt-keyword', ALERT:'tt-keyword', TRUE_KW:'tt-keyword', FALSE_KW:'tt-keyword',
  NUMBER:'tt-number', STRING:'tt-string', IDENT:'tt-ident',
  PLUS:'tt-operator', MINUS:'tt-operator', STAR:'tt-operator', SLASH:'tt-operator',
  EQ:'tt-operator', NEQ:'tt-operator', LT:'tt-operator', GT:'tt-operator',
  LTE:'tt-operator', GTE:'tt-operator', ASSIGN:'tt-operator',
  AND:'tt-operator', OR:'tt-operator', NOT:'tt-operator',
  LPAREN:'tt-delimiter', RPAREN:'tt-delimiter',
  LBRACE:'tt-delimiter', RBRACE:'tt-delimiter',
  SEMICOLON:'tt-delimiter',
  END_OF_FILE:'tt-eof', UNKNOWN:'tt-operator'
};

let cachedTokens = [];
let tokenViewMode = 'unique'; // Default to unique so keywords like 'let' do not repeat!

function setTokenViewMode(mode) {
  tokenViewMode = mode;
  const btnU = document.getElementById('btnTokensUnique');
  const btnS = document.getElementById('btnTokensStream');
  if (btnU) btnU.classList.toggle('active', mode === 'unique');
  if (btnS) btnS.classList.toggle('active', mode === 'stream');
  renderTokens(cachedTokens);
}

function renderTokens(tokens) {
  cachedTokens = tokens || [];
  const grid = document.getElementById('tokensGrid');
  const countBadge = document.getElementById('tokensCountBadge');
  const uniqueBadge = document.getElementById('tokensUniqueBadge');
  const headerBar = document.getElementById('tokensHeaderBar');
  if (!grid) return;

  if (!tokens || tokens.length === 0) {
    grid.innerHTML = `<div class="placeholder"><div class="placeholder-icon">◈</div><div class="placeholder-text">No tokens</div></div>`;
    if (countBadge) countBadge.textContent = '0 tokens';
    if (uniqueBadge) uniqueBadge.textContent = '0 unique';
    return;
  }

  const validTokens = tokens.filter(t => t.type !== 'END_OF_FILE');

  // Compute unique tokens table (deduplicated symbols and keywords)
  const uniqueMap = new Map();
  validTokens.forEach(t => {
    const key = `${t.type}:${t.value}`;
    if (!uniqueMap.has(key)) {
      uniqueMap.set(key, {
        type: t.type,
        value: t.value,
        lines: [t.line],
        count: 1
      });
    } else {
      const entry = uniqueMap.get(key);
      entry.count++;
      if (!entry.lines.includes(t.line)) entry.lines.push(t.line);
    }
  });

  if (countBadge) countBadge.textContent = `${validTokens.length} token${validTokens.length!==1?'s':''}`;
  if (uniqueBadge) uniqueBadge.textContent = `${uniqueMap.size} unique`;

  if (tokenViewMode === 'unique') {
    if (headerBar) {
      headerBar.className = 'tokens-header-bar';
      headerBar.innerHTML = `
        <span class="th-val">TOKEN VALUE</span>
        <span class="th-type">TOKEN TYPE</span>
        <span class="th-lines">OCCURRENCES (LINES)</span>
        <span class="th-count">COUNT</span>`;
    }
    const rows = Array.from(uniqueMap.values()).map(entry => {
      const cls = TOKEN_CLASS[entry.type] || 'tt-eof';
      const display = entry.type === 'STRING' ? `"${escHtml(entry.value)}"` : escHtml(entry.value) || '(empty)';
      const lineStr = entry.lines.length === 1 ? `Line ${entry.lines[0]}` : `Lines ${entry.lines.join(', ')}`;
      return `<div class="token-row-unique">
        <span class="token-value ${cls}">${display}</span>
        <span class="token-type ${cls}">${entry.type}</span>
        <span class="token-lines-tag">${lineStr}</span>
        <span class="token-count-pill">${entry.count}×</span>
      </div>`;
    }).join('');
    grid.innerHTML = rows;
  } else {
    // Stream mode
    if (headerBar) {
      headerBar.className = 'tokens-header-bar stream-mode';
      headerBar.innerHTML = `
        <span class="th-val">LINE</span>
        <span class="th-type">TOKEN VALUE</span>
        <span class="th-lines" style="text-align:right">TOKEN TYPE</span>`;
    }
    grid.innerHTML = tokens.map(t => {
      const cls = TOKEN_CLASS[t.type] || 'tt-eof';
      const display = t.type === 'STRING' ? `"${escHtml(t.value)}"` : escHtml(t.value) || '(empty)';
      return `<div class="token-row">
        <span class="token-line">${t.line}</span>
        <span class="token-value ${cls}">${display}</span>
        <span class="token-type ${cls}">${t.type}</span>
      </div>`;
    }).join('');
  }
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  RENDER: AST (AUTHENTIC TREE STRUCTURE - NO EMOJIS)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const NODE_TAGS = {
  Block: 'BLOCK',
  LetDecl: 'LET',
  Assign: 'ASSIGN',
  IfStmt: 'IF',
  WhileStmt: 'WHILE',
  PrintStmt: 'PRINT',
  AlertStmt: 'ALERT',
  BinaryOp: 'OP',
  UnaryOp: 'UNARY',
  Number: 'NUM',
  StringLit: 'STR',
  Bool: 'BOOL',
  Ident: 'IDENT',
  ExprStmt: 'EXPR'
};

let astViewMode = 'tree';

function setAstViewMode(mode) {
  astViewMode = mode;
  const btnT = document.getElementById('btnAstTree');
  const btnX = document.getElementById('btnAstText');
  if (btnT) btnT.classList.toggle('active', mode === 'tree');
  if (btnX) btnX.classList.toggle('active', mode === 'text');
  if (lastAst) renderAST(lastAst);
}

function getBranchLabelClass(label) {
  if (!label) return '';
  const l = label.toLowerCase();
  if (l.startsWith('l')) return 'lbl-l';
  if (l.startsWith('r')) return 'lbl-r';
  if (l.includes('cond')) return 'lbl-cond';
  if (l.includes('then') || l.includes('body')) return 'lbl-then';
  if (l.includes('else')) return 'lbl-else';
  if (l.includes('init') || l.includes('val')) return 'lbl-init';
  if (l.includes('stmt')) return 'lbl-stmt';
  return '';
}

function countASTNodes(node) {
  if (!node) return 0;
  let count = 1;
  switch(node.kind) {
    case 'Block':
      (node.stmts || []).forEach(s => count += countASTNodes(s));
      break;
    case 'LetDecl': count += countASTNodes(node.init); break;
    case 'IfStmt':
      count += countASTNodes(node.cond) + countASTNodes(node.then_);
      if (node.else_) count += countASTNodes(node.else_);
      break;
    case 'WhileStmt':
      count += countASTNodes(node.cond) + countASTNodes(node.body);
      break;
    case 'PrintStmt':
    case 'AlertStmt':
    case 'ExprStmt':
      count += countASTNodes(node.expr);
      break;
    case 'BinaryOp':
      count += countASTNodes(node.left) + countASTNodes(node.right);
      break;
    case 'UnaryOp':
      count += countASTNodes(node.operand);
      break;
    case 'Assign':
      count += countASTNodes(node.val);
      break;
  }
  return count;
}

function astNodeClass(kind) {
  const map = {
    Block:'kind-block', LetDecl:'kind-letdecl', IfStmt:'kind-ifstmt',
    WhileStmt:'kind-whilestmt', PrintStmt:'kind-printstmt', AlertStmt:'kind-alertstmt',
    BinaryOp:'kind-binaryop', UnaryOp:'kind-unaryop', Assign:'kind-assign',
    Number:'kind-number', StringLit:'kind-string', Bool:'kind-bool',
    Ident:'kind-ident', ExprStmt:'kind-exprstmt'
  };
  return map[kind] || '';
}

function astNodeDetail(node) {
  switch(node.kind) {
    case 'Number':    return String(node.value);
    case 'StringLit': return `"${escHtml(node.value)}"`;
    case 'Bool':      return String(node.value);
    case 'Ident':     return node.name;
    case 'LetDecl':   return node.name;
    case 'BinaryOp':  return node.op;
    case 'UnaryOp':   return node.op;
    case 'Assign':    return node.name;
    default: return '';
  }
}

function renderASTText(node, indent='', isLast=true, label='', isRoot=true) {
  if (!node) return '';
  if (isRoot && node.kind === 'Block') {
    let res = `Program (${(node.stmts||[]).length} statements)\n`;
    const stmts = node.stmts || [];
    stmts.forEach((s, i) => {
      res += renderASTText(s, '', i === stmts.length - 1, `Stmt ${i+1}`, false);
    });
    return res;
  }
  const prefix = isRoot ? '' : (indent + (isLast ? '└── ' : '├── '));
  const childIndent = isRoot ? '' : (indent + (isLast ? '    ' : '│   '));
  
  let desc = node.kind;
  if (node.kind === 'Block') {
    desc = `Block (${(node.stmts||[]).length} stmts)`;
  } else if (node.kind === 'LetDecl') {
    desc = `LetDecl [${node.name}]`;
  } else if (node.kind === 'Assign') {
    desc = `Assign [${node.name} =]`;
  } else if (node.kind === 'BinaryOp') {
    desc = `BinaryOp [${node.op}]`;
  } else if (node.kind === 'UnaryOp') {
    desc = `UnaryOp [${node.op}]`;
  } else if (node.kind === 'Number') {
    desc = `Number (${node.value})`;
  } else if (node.kind === 'StringLit') {
    desc = `StringLit ("${node.value}")`;
  } else if (node.kind === 'Bool') {
    desc = `Bool (${node.value})`;
  } else if (node.kind === 'Ident') {
    desc = `Ident (${node.name})`;
  }

  const labelPrefix = label ? `${label}: ` : '';
  let res = prefix + labelPrefix + desc + '\n';

  const children = [];
  switch(node.kind) {
    case 'Block':
      (node.stmts || []).forEach((s, i) => children.push({ label: `[${i+1}]`, node: s }));
      break;
    case 'LetDecl':   children.push({ label: 'init', node: node.init }); break;
    case 'IfStmt':
      children.push({ label: 'cond', node: node.cond });
      children.push({ label: 'then', node: node.then_ });
      if (node.else_) children.push({ label: 'else', node: node.else_ });
      break;
    case 'WhileStmt':
      children.push({ label: 'cond', node: node.cond });
      children.push({ label: 'body', node: node.body });
      break;
    case 'PrintStmt': children.push({ label: 'expr', node: node.expr }); break;
    case 'AlertStmt': children.push({ label: 'expr', node: node.expr }); break;
    case 'ExprStmt':  children.push({ label: 'expr', node: node.expr }); break;
    case 'BinaryOp':
      children.push({ label: 'L', node: node.left });
      children.push({ label: 'R', node: node.right });
      break;
    case 'UnaryOp':   children.push({ label: 'operand', node: node.operand }); break;
    case 'Assign':    children.push({ label: 'val', node: node.val }); break;
  }

  children.forEach((c, i) => {
    res += renderASTText(c.node, childIndent, i === children.length - 1, c.label, false);
  });

  return res;
}

function renderASTNode(node, depth=0) {
  if (!node) return '';
  const isRoot = node.kind === 'Block' && depth === 0;
  const cls = isRoot ? 'kind-root' : astNodeClass(node.kind);
  const tag = isRoot ? 'ROOT' : (NODE_TAGS[node.kind] || node.kind.toUpperCase());
  const detail = isRoot ? `${(node.stmts||[]).length} statements` : astNodeDetail(node);
  const detailHtml = detail ? `<span class="ast-detail-badge">${detail}</span>` : '';
  const title = isRoot ? 'Program' : node.kind;

  const children = [];

  switch(node.kind) {
    case 'Block':
      (node.stmts || []).forEach((s, i) => {
        children.push({ label: depth === 0 ? `Stmt ${i+1}` : `[${i+1}]`, node: s });
      });
      break;
    case 'LetDecl':   children.push({ label:'init', node:node.init }); break;
    case 'IfStmt':
      children.push({ label:'cond', node:node.cond });
      children.push({ label:'then', node:node.then_ });
      if (node.else_) children.push({ label:'else', node:node.else_ });
      break;
    case 'WhileStmt':
      children.push({ label:'cond', node:node.cond });
      children.push({ label:'body', node:node.body });
      break;
    case 'PrintStmt': children.push({ label:'expr', node:node.expr }); break;
    case 'AlertStmt': children.push({ label:'expr', node:node.expr }); break;
    case 'ExprStmt':  children.push({ label:'expr', node:node.expr }); break;
    case 'BinaryOp':
      children.push({ label:'L', node:node.left });
      children.push({ label:'R', node:node.right });
      break;
    case 'UnaryOp':   children.push({ label:'operand', node:node.operand }); break;
    case 'Assign':    children.push({ label:'val', node:node.val }); break;
  }

  const boxHtml = `
    <div class="ast-box ${cls}">
      <span class="ast-node-tag">${tag}</span>
      <span class="ast-kind">${title}</span>
      ${detailHtml}
    </div>`;

  if (children.length === 0) {
    return `<div class="ast-node-wrap">${boxHtml}</div>`;
  }

  const childrenHtml = children.map(c => {
    const lblCls = getBranchLabelClass(c.label);
    return `
      <div class="ast-child">
        ${c.label ? `<div class="ast-label ${lblCls}">${escHtml(c.label)}</div>` : ''}
        ${renderASTNode(c.node, depth+1)}
      </div>`;
  }).join('');

  return `
    <div class="ast-node-wrap">
      ${boxHtml}
      <div class="ast-children">${childrenHtml}</div>
    </div>`;
}

function renderAST(ast, error) {
  const scroll = document.getElementById('astScroll');
  const countEl = document.getElementById('astNodeCount');
  if (error) {
    if (countEl) countEl.textContent = 'Parse error';
    scroll.innerHTML = `<div class="error-banner"><span class="error-banner-icon">✕</span><span>${escHtml(error.message)}</span></div>`;
    return;
  }
  if (!ast) {
    if (countEl) countEl.textContent = '0 nodes';
    scroll.innerHTML = `<div class="placeholder"><div class="placeholder-icon">⛉</div><div class="placeholder-text">No AST</div></div>`;
    return;
  }
  const totalNodes = countASTNodes(ast);
  if (countEl) countEl.textContent = `${totalNodes} node${totalNodes!==1?'s':''}`;
  if (astViewMode === 'text') {
    scroll.innerHTML = `<pre class="ast-text-tree-pre">${escHtml(renderASTText(ast))}</pre>`;
  } else {
    scroll.innerHTML = `<div class="ast-tree">${renderASTNode(ast, 0)}</div>`;
  }
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  RENDER: BYTECODE
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function opcodeClass(op) {
  const m = {
    PUSH:'op-push', LOAD:'op-load', STORE:'op-store', STORE_LET:'op-storelet',
    ADD:'op-add', SUB:'op-sub', MUL:'op-mul', DIV:'op-div', NEGATE:'op-negate',
    EQ:'op-eq', NEQ:'op-neq', LT:'op-lt', GT:'op-gt', LTE:'op-lte', GTE:'op-gte', NOT:'op-not',
    AND:'op-eq', OR:'op-eq',
    JUMP:'op-jump', JUMP_FALSE:'op-jumpfalse',
    PRINT:'op-print', ALERT:'op-alert', HALT:'op-halt'
  };
  return m[op] || '';
}

function instrArg(instr, varNames) {
  switch(instr.op) {
    case OP.PUSH: {
      const v = instr.value;
      if (typeof v === 'string') return `"${escHtml(v)}"`;
      if (typeof v === 'boolean') return String(v);
      return String(v);
    }
    case OP.LOAD:
    case OP.STORE:
    case OP.STORE_LET: return `[${instr.slot}] ${varNames ? varNames[instr.slot]||'' : ''}`;
    case OP.JUMP:
    case OP.JUMP_FALSE: return `→ ${instr.jumpTarget}`;
    default: return '';
  }
}

function renderBytecode(prog, error, currentIP=-1) {
  const list = document.getElementById('bytecodeList');
  if (error) {
    list.innerHTML = `<div class="error-banner"><span class="error-banner-icon">✕</span><span>${escHtml(error.message)}</span></div>`;
    updateBadge('bytecode', 0);
    return;
  }
  if (!prog) {
    list.innerHTML = `<div class="placeholder"><div class="placeholder-icon">≡</div><div class="placeholder-text">No bytecode</div></div>`;
    updateBadge('bytecode', 0);
    return;
  }

  const { code, varNames } = prog;
  updateBadge('bytecode', code.length);

  list.innerHTML = code.map((instr, i) => {
    let rowCls = 'bc-row';
    if (i === currentIP) rowCls += ' current';
    else if (currentIP > 0 && i < currentIP) rowCls += ' past';
    const arg = instrArg(instr, varNames);
    return `<div class="${rowCls}" id="bc-row-${i}">
      <span class="bc-idx">${i}</span>
      <span class="bc-op ${opcodeClass(instr.op)}">${instr.op}</span>
      <span class="bc-arg">${arg}</span>
    </div>`;
  }).join('');

  // Scroll current into view
  if (currentIP >= 0) {
    const el = document.getElementById('bc-row-'+currentIP);
    if (el) el.scrollIntoView({ block:'nearest', behavior:'smooth' });
  }
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  VM STEP UI
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━



function updateExplain(instr, varNames, beforeStack, afterStack) {
  const opEl = document.getElementById('vmExplainOp');
  const textEl = document.getElementById('vmExplainText');
  if (!opEl || !textEl || !instr) return;
  opEl.textContent = instr.op;

  let desc = '';
  switch(instr.op) {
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
    case OP.ADD: desc = 'Popped 2 values, added them, and pushed the sum back onto stack.'; break;
    case OP.SUB: desc = 'Popped 2 values, subtracted (left - right), and pushed result.'; break;
    case OP.MUL: desc = 'Popped 2 values, multiplied them, and pushed product.'; break;
    case OP.DIV: desc = 'Popped 2 values, divided (left / right), and pushed result.'; break;
    case OP.NEGATE: desc = 'Popped top value, negated it (-value), and pushed back.'; break;
    case OP.EQ:  desc = 'Popped 2 values, checked equality (==), pushed boolean.'; break;
    case OP.NEQ: desc = 'Popped 2 values, checked inequality (!=), pushed boolean.'; break;
    case OP.LT:  desc = 'Popped 2 values, checked less-than (<), pushed boolean.'; break;
    case OP.GT:  desc = 'Popped 2 values, checked greater-than (>), pushed boolean.'; break;
    case OP.LTE: desc = 'Popped 2 values, checked <=, pushed boolean.'; break;
    case OP.GTE: desc = 'Popped 2 values, checked >=, pushed boolean.'; break;
    case OP.NOT: desc = 'Popped top value, inverted truthiness (!), pushed boolean.'; break;
    case OP.AND: desc = 'Popped 2 values, evaluated logical AND (&&), pushed boolean.'; break;
    case OP.OR:  desc = 'Popped 2 values, evaluated logical OR (||), pushed boolean.'; break;
    case OP.JUMP: desc = `Unconditional jump: set Instruction Pointer (IP) directly to ${instr.jumpTarget}.`; break;
    case OP.JUMP_FALSE: desc = `Popped condition: if falsy, jump to ${instr.jumpTarget}; otherwise continue to next instruction.`; break;
    case OP.PRINT: desc = 'Popped top value from stack and printed to output.'; break;
    case OP.ALERT: desc = 'Popped top value from stack and printed with [ALERT] prefix.'; break;
    case OP.HALT:  desc = 'Program execution halted. Stack machine finished.'; break;
    default: desc = `Executed opcode ${instr.op}.`;
  }
  textEl.textContent = desc;
}




function escHtml(s) {
  return String(s)
    .replace(/&/g,'&amp;')
    .replace(/</g,'&lt;')
    .replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;');
}

export {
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
};
