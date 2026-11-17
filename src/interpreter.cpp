#include "interpreter.h"
#include <stdexcept>
#include <cmath>

// ─── Value helpers ────────────────────────────────────────────────────────────

std::string valueToString(const Value& v) {
    if (std::holds_alternative<double>(v)) {
        double d = std::get<double>(v);
        // Print integers without a decimal point for cleanliness.
        if (d == std::floor(d) && std::abs(d) < 1e15)
            return std::to_string((long long)d);
        return std::to_string(d);
    }
    if (std::holds_alternative<std::string>(v))
        return std::get<std::string>(v);
    if (std::holds_alternative<bool>(v))
        return std::get<bool>(v) ? "true" : "false";
    return "";
}

bool isTruthy(const Value& v) {
    if (std::holds_alternative<double>(v))
        return std::get<double>(v) != 0.0;
    if (std::holds_alternative<std::string>(v))
        return !std::get<std::string>(v).empty();
    if (std::holds_alternative<bool>(v))
        return std::get<bool>(v);
    return false;
}

// ─── Public entry point ───────────────────────────────────────────────────────

void Interpreter::run(ASTNode* node) {
    execStmt(node);
}

// ─── Statement dispatcher ─────────────────────────────────────────────────────

void Interpreter::execStmt(ASTNode* node) {
    switch (node->kind) {
        case NodeKind::Block:     execBlock   (static_cast<BlockNode*>(node));    break;
        case NodeKind::LetDecl:   execLetDecl (static_cast<LetDeclNode*>(node));  break;
        case NodeKind::IfStmt:    execIfStmt  (static_cast<IfStmtNode*>(node));   break;
        case NodeKind::WhileStmt: execWhile   (static_cast<WhileStmtNode*>(node));break;
        case NodeKind::PrintStmt: execPrint   (static_cast<PrintStmtNode*>(node));break;
        case NodeKind::AlertStmt: execAlert   (static_cast<AlertStmtNode*>(node));break;
        case NodeKind::ExprStmt:  execExprStmt(static_cast<ExprStmtNode*>(node)); break;
        default:
            throw std::runtime_error("Unknown statement node at line " +
                                     std::to_string(node->line));
    }
}

// ─── Statement implementations ────────────────────────────────────────────────

void Interpreter::execBlock(BlockNode* node) {
    for (auto& stmt : node->stmts)
        execStmt(stmt.get());
}

void Interpreter::execLetDecl(LetDeclNode* node) {
    Value val = evalExpr(node->initializer.get());
    m_vars[node->name] = val;
}

void Interpreter::execIfStmt(IfStmtNode* node) {
    Value cond = evalExpr(node->condition.get());
    if (isTruthy(cond))
        execStmt(node->thenBranch.get());
    else if (node->elseBranch)
        execStmt(node->elseBranch.get());
}

void Interpreter::execWhile(WhileStmtNode* node) {
    while (true) {
        Value cond = evalExpr(node->condition.get());
        if (!isTruthy(cond)) break;
        execStmt(node->body.get());
    }
}

void Interpreter::execPrint(PrintStmtNode* node) {
    Value val = evalExpr(node->expr.get());
    std::cout << valueToString(val) << "\n";
}

void Interpreter::execAlert(AlertStmtNode* node) {
    Value val = evalExpr(node->expr.get());
    // Alert prints with a distinctive prefix so it stands out.
    std::cout << "[ALERT] " << valueToString(val) << "\n";
}

void Interpreter::execExprStmt(ExprStmtNode* node) {
    evalExpr(node->expr.get()); // evaluate for side-effects (e.g., assignment)
}

// ─── Expression dispatcher ────────────────────────────────────────────────────

Value Interpreter::evalExpr(ASTNode* node) {
    switch (node->kind) {
        case NodeKind::NumberLiteral:
            return static_cast<NumberLiteralNode*>(node)->value;
        case NodeKind::StringLiteral:
            return static_cast<StringLiteralNode*>(node)->value;
        case NodeKind::BoolLiteral:
            return static_cast<BoolLiteralNode*>(node)->value;
        case NodeKind::Identifier:
            return evalIdent(static_cast<IdentifierNode*>(node));
        case NodeKind::BinaryOp:
            return evalBinaryOp(static_cast<BinaryOpNode*>(node));
        case NodeKind::UnaryOp:
            return evalUnaryOp(static_cast<UnaryOpNode*>(node));
        case NodeKind::Assign:
            return evalAssign(static_cast<AssignNode*>(node));
        default:
            throw std::runtime_error("Unknown expression node at line " +
                                     std::to_string(node->line));
    }
}

// ─── Expression implementations ───────────────────────────────────────────────

Value Interpreter::evalIdent(IdentifierNode* node) {
    auto it = m_vars.find(node->name);
    if (it == m_vars.end())
        throw std::runtime_error("Line " + std::to_string(node->line) +
                                 ": undefined variable '" + node->name + "'");
    return it->second;
}

Value Interpreter::evalAssign(AssignNode* node) {
    auto it = m_vars.find(node->name);
    if (it == m_vars.end())
        throw std::runtime_error("Line " + std::to_string(node->line) +
                                 ": assignment to undeclared variable '" + node->name + "'");
    Value val = evalExpr(node->value.get());
    it->second = val;
    return val;
}

Value Interpreter::evalUnaryOp(UnaryOpNode* node) {
    Value operand = evalExpr(node->operand.get());
    if (node->op == "-") {
        if (!std::holds_alternative<double>(operand))
            throw std::runtime_error("Line " + std::to_string(node->line) +
                                     ": unary '-' requires a number");
        return -std::get<double>(operand);
    }
    if (node->op == "!") {
        return !isTruthy(operand);
    }
    throw std::runtime_error("Unknown unary op '" + node->op + "'");
}

Value Interpreter::evalBinaryOp(BinaryOpNode* node) {
    // Short-circuit evaluation for logical operators
    if (node->op == "&&") {
        Value l = evalExpr(node->left.get());
        if (!isTruthy(l)) return false;
        return isTruthy(evalExpr(node->right.get()));
    }
    if (node->op == "||") {
        Value l = evalExpr(node->left.get());
        if (isTruthy(l)) return true;
        return isTruthy(evalExpr(node->right.get()));
    }

    Value left  = evalExpr(node->left.get());
    Value right = evalExpr(node->right.get());

    // String concatenation with +
    if (node->op == "+" &&
        std::holds_alternative<std::string>(left) &&
        std::holds_alternative<std::string>(right)) {
        return std::get<std::string>(left) + std::get<std::string>(right);
    }

    // Equality works across types
    if (node->op == "==") return left == right;
    if (node->op == "!=") return left != right;

    // Arithmetic and numeric comparisons require both sides to be numbers
    bool lNum = std::holds_alternative<double>(left);
    bool rNum = std::holds_alternative<double>(right);
    if (!lNum || !rNum)
        throw std::runtime_error("Line " + std::to_string(node->line) +
                                 ": operator '" + node->op + "' requires numeric operands");

    double l = std::get<double>(left);
    double r = std::get<double>(right);

    if (node->op == "+")  return l + r;
    if (node->op == "-")  return l - r;
    if (node->op == "*")  return l * r;
    if (node->op == "/") {
        if (r == 0.0)
            throw std::runtime_error("Line " + std::to_string(node->line) +
                                     ": division by zero");
        return l / r;
    }
    if (node->op == "<")  return (bool)(l <  r);
    if (node->op == ">")  return (bool)(l >  r);
    if (node->op == "<=") return (bool)(l <= r);
    if (node->op == ">=") return (bool)(l >= r);

    throw std::runtime_error("Unknown binary op '" + node->op + "'");
}
