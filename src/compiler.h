#pragma once
#include "ast.h"
#include "interpreter.h"   // for Value type
#include <vector>
#include <string>
#include <unordered_map>
#include <variant>

// ─── Bytecode instruction set ─────────────────────────────────────────────────
//
// Each Opcode is one operation the VM will carry out.
// The VM uses a stack: most opcodes pop their inputs and push their result.
//
// Variables are stored in a flat array (m_vars in the VM) and accessed by
// integer slot index — not by name string. This makes LOAD/STORE O(1) array
// accesses instead of hash-table lookups, which is what makes the VM faster.
//
enum class Opcode {
    PUSH,       // push a constant Value onto the stack
    LOAD,       // push vars[slot] onto the stack
    STORE,      // pop the top of the stack and save it to vars[slot]
    STORE_LET,  // same as STORE but also declares the slot (let)

    // Arithmetic
    ADD,
    SUB,
    MUL,
    DIV,
    NEGATE,     // unary minus

    // Comparisons — pop two, push bool result
    EQ,
    NEQ,
    LT,
    GT,
    LTE,
    GTE,

    // Logical
    NOT,

    // Control flow
    JUMP,       // unconditional jump to an absolute instruction index
    JUMP_FALSE, // pop top; if falsy, jump to index; otherwise continue

    // Output
    PRINT,      // pop and print
    ALERT,      // pop and print with [ALERT] prefix

    HALT        // stop execution
};

// A single bytecode instruction.
struct Instruction {
    Opcode op;

    // Optional operands (at most one is used per instruction):
    Value       value;       // used by PUSH
    int         slot;        // used by LOAD / STORE / STORE_LET  (variable slot index)
    int         jumpTarget;  // used by JUMP / JUMP_FALSE

    // Default constructor
    Instruction() : op(Opcode::HALT), value(0.0), slot(-1), jumpTarget(-1) {}

    // Convenience constructors
    static Instruction push(Value v)       { Instruction i; i.op = Opcode::PUSH;      i.value = std::move(v); return i; }
    static Instruction load(int s)         { Instruction i; i.op = Opcode::LOAD;      i.slot  = s; return i; }
    static Instruction store(int s)        { Instruction i; i.op = Opcode::STORE;     i.slot  = s; return i; }
    static Instruction storeLet(int s)     { Instruction i; i.op = Opcode::STORE_LET; i.slot  = s; return i; }
    static Instruction simple(Opcode o)    { Instruction i; i.op = o;                 return i; }
    static Instruction jump(int target)    { Instruction i; i.op = Opcode::JUMP;      i.jumpTarget = target; return i; }
    static Instruction jumpFalse(int tgt)  { Instruction i; i.op = Opcode::JUMP_FALSE;i.jumpTarget = tgt;    return i; }
};

using Bytecode = std::vector<Instruction>;

// The compiler also exposes the variable name table so the VM can report
// helpful error messages (e.g. "undefined variable 'x'").
struct CompiledProgram {
    Bytecode                 code;
    std::vector<std::string> varNames;  // varNames[slot] = variable name
};

// ─── Compiler class ───────────────────────────────────────────────────────────

class Compiler {
public:
    // Compile an AST into a CompiledProgram (bytecode + variable name table).
    CompiledProgram compile(ASTNode* node);

private:
    Bytecode                            m_code;
    std::unordered_map<std::string,int> m_slots;    // name → slot index
    std::vector<std::string>            m_varNames; // slot index → name

    int  allocSlot(const std::string& name); // assign a new slot to a variable
    int  getSlot  (const std::string& name, int line) const;

    void compileStmt(ASTNode* node);
    void compileExpr(ASTNode* node);

    void compileBlock   (BlockNode*    node);
    void compileLetDecl (LetDeclNode*  node);
    void compileIfStmt  (IfStmtNode*   node);
    void compileWhile   (WhileStmtNode* node);
    void compilePrint   (PrintStmtNode* node);
    void compileAlert   (AlertStmtNode* node);
    void compileExprStmt(ExprStmtNode* node);

    void compileBinaryOp(BinaryOpNode*  node);
    void compileUnaryOp (UnaryOpNode*   node);
    void compileAssign  (AssignNode*    node);

    int  emit(Instruction instr);
    int  currentIndex() const;
    void patch(int idx, int target);
};
