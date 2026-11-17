#include "compiler.h"
#include <stdexcept>

// ─── Helpers ──────────────────────────────────────────────────────────────────

int Compiler::emit(Instruction instr) {
    m_code.push_back(std::move(instr));
    return (int)m_code.size() - 1;
}

int Compiler::currentIndex() const {
    return (int)m_code.size();
}

void Compiler::patch(int idx, int target) {
    m_code[idx].jumpTarget = target;
}

// Assign the next available slot index to a new variable name.
int Compiler::allocSlot(const std::string& name) {
    int slot = (int)m_varNames.size();
    m_slots[name] = slot;
    m_varNames.push_back(name);
    return slot;
}

// Look up an existing variable's slot. Throws if not declared.
int Compiler::getSlot(const std::string& name, int line) const {
    auto it = m_slots.find(name);
    if (it == m_slots.end())
        throw std::runtime_error("Line " + std::to_string(line) +
                                 ": undefined variable '" + name + "'");
    return it->second;
}

// ─── Public entry ─────────────────────────────────────────────────────────────

CompiledProgram Compiler::compile(ASTNode* node) {
    m_code.clear();
    m_slots.clear();
    m_varNames.clear();

    compileStmt(node);
    emit(Instruction::simple(Opcode::HALT));

    return { std::move(m_code), std::move(m_varNames) };
}

// ─── Statement dispatcher ─────────────────────────────────────────────────────

void Compiler::compileStmt(ASTNode* node) {
    switch (node->kind) {
        case NodeKind::Block:     compileBlock   (static_cast<BlockNode*>(node));    break;
        case NodeKind::LetDecl:   compileLetDecl (static_cast<LetDeclNode*>(node));  break;
        case NodeKind::IfStmt:    compileIfStmt  (static_cast<IfStmtNode*>(node));   break;
        case NodeKind::WhileStmt: compileWhile   (static_cast<WhileStmtNode*>(node));break;
        case NodeKind::PrintStmt: compilePrint   (static_cast<PrintStmtNode*>(node));break;
        case NodeKind::AlertStmt: compileAlert   (static_cast<AlertStmtNode*>(node));break;
        case NodeKind::ExprStmt:  compileExprStmt(static_cast<ExprStmtNode*>(node)); break;
        default:
            throw std::runtime_error("Compiler: unknown statement kind");
    }
}

// ─── Statement compilers ─────────────────────────────────────────────────────

void Compiler::compileBlock(BlockNode* node) {
    for (auto& s : node->stmts)
        compileStmt(s.get());
}

void Compiler::compileLetDecl(LetDeclNode* node) {
    compileExpr(node->initializer.get());
    int slot = allocSlot(node->name);
    emit(Instruction::storeLet(slot));
}

void Compiler::compileIfStmt(IfStmtNode* node) {
    compileExpr(node->condition.get());
    int jumpFalseIdx = emit(Instruction::jumpFalse(-1));
    compileStmt(node->thenBranch.get());
    int jumpOverElseIdx = emit(Instruction::jump(-1));
    int elseStart = currentIndex();
    patch(jumpFalseIdx, elseStart);
    if (node->elseBranch)
        compileStmt(node->elseBranch.get());
    int afterElse = currentIndex();
    patch(jumpOverElseIdx, afterElse);
}

void Compiler::compileWhile(WhileStmtNode* node) {
    int loopStart    = currentIndex();
    compileExpr(node->condition.get());
    int jumpFalseIdx = emit(Instruction::jumpFalse(-1));
    compileStmt(node->body.get());
    emit(Instruction::jump(loopStart));
    patch(jumpFalseIdx, currentIndex());
}

void Compiler::compilePrint(PrintStmtNode* node) {
    compileExpr(node->expr.get());
    emit(Instruction::simple(Opcode::PRINT));
}

void Compiler::compileAlert(AlertStmtNode* node) {
    compileExpr(node->expr.get());
    emit(Instruction::simple(Opcode::ALERT));
}

void Compiler::compileExprStmt(ExprStmtNode* node) {
    compileExpr(node->expr.get());
}

// ─── Expression dispatcher ────────────────────────────────────────────────────

void Compiler::compileExpr(ASTNode* node) {
    switch (node->kind) {
        case NodeKind::NumberLiteral:
            emit(Instruction::push(static_cast<NumberLiteralNode*>(node)->value));
            break;
        case NodeKind::StringLiteral:
            emit(Instruction::push(static_cast<StringLiteralNode*>(node)->value));
            break;
        case NodeKind::BoolLiteral:
            emit(Instruction::push(static_cast<BoolLiteralNode*>(node)->value));
            break;
        case NodeKind::Identifier: {
            auto* n = static_cast<IdentifierNode*>(node);
            int slot = getSlot(n->name, n->line);
            emit(Instruction::load(slot));
            break;
        }
        case NodeKind::BinaryOp:
            compileBinaryOp(static_cast<BinaryOpNode*>(node));
            break;
        case NodeKind::UnaryOp:
            compileUnaryOp(static_cast<UnaryOpNode*>(node));
            break;
        case NodeKind::Assign:
            compileAssign(static_cast<AssignNode*>(node));
            break;
        default:
            throw std::runtime_error("Compiler: unknown expression kind");
    }
}

// ─── Expression compilers ─────────────────────────────────────────────────────

void Compiler::compileBinaryOp(BinaryOpNode* node) {
    if (node->op == "&&") {
        compileExpr(node->left.get());
        int jfIdx = emit(Instruction::jumpFalse(-1));
        compileExpr(node->right.get());
        patch(jfIdx, currentIndex());
        return;
    }
    if (node->op == "||") {
        compileExpr(node->left.get());
        emit(Instruction::simple(Opcode::NOT));
        int jfIdx = emit(Instruction::jumpFalse(-1));
        emit(Instruction::push(true));
        int jmpIdx = emit(Instruction::jump(-1));
        patch(jfIdx, currentIndex());
        compileExpr(node->right.get());
        patch(jmpIdx, currentIndex());
        return;
    }

    compileExpr(node->left.get());
    compileExpr(node->right.get());

    if (node->op == "+")  { emit(Instruction::simple(Opcode::ADD)); return; }
    if (node->op == "-")  { emit(Instruction::simple(Opcode::SUB)); return; }
    if (node->op == "*")  { emit(Instruction::simple(Opcode::MUL)); return; }
    if (node->op == "/")  { emit(Instruction::simple(Opcode::DIV)); return; }
    if (node->op == "==") { emit(Instruction::simple(Opcode::EQ));  return; }
    if (node->op == "!=") { emit(Instruction::simple(Opcode::NEQ)); return; }
    if (node->op == "<")  { emit(Instruction::simple(Opcode::LT));  return; }
    if (node->op == ">")  { emit(Instruction::simple(Opcode::GT));  return; }
    if (node->op == "<=") { emit(Instruction::simple(Opcode::LTE)); return; }
    if (node->op == ">=") { emit(Instruction::simple(Opcode::GTE)); return; }

    throw std::runtime_error("Compiler: unknown binary op '" + node->op + "'");
}

void Compiler::compileUnaryOp(UnaryOpNode* node) {
    compileExpr(node->operand.get());
    if (node->op == "-")  emit(Instruction::simple(Opcode::NEGATE));
    else if (node->op == "!") emit(Instruction::simple(Opcode::NOT));
    else throw std::runtime_error("Compiler: unknown unary op '" + node->op + "'");
}

void Compiler::compileAssign(AssignNode* node) {
    compileExpr(node->value.get());
    int slot = getSlot(node->name, node->line);
    emit(Instruction::store(slot));
}
