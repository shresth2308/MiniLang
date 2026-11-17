#pragma once
#include "ast.h"
#include <unordered_map>
#include <string>
#include <variant>
#include <iostream>

// A MiniLang value can be a number, a string, or a boolean.
using Value = std::variant<double, std::string, bool>;

// Helper: convert any Value to a printable string.
std::string valueToString(const Value& v);

// Helper: check if a value is "truthy" (non-zero number, non-empty string, or true).
bool isTruthy(const Value& v);

class Interpreter {
public:
    // Run an entire program (a BlockNode from the parser).
    void run(ASTNode* node);

    // Expose the variable table so the VM can share it if needed.
    std::unordered_map<std::string, Value>& vars() { return m_vars; }

private:
    // Variable storage: maps name → Value.
    std::unordered_map<std::string, Value> m_vars;

    // Recursively execute a statement.
    void   execStmt(ASTNode* node);

    // Recursively evaluate an expression and return its value.
    Value  evalExpr(ASTNode* node);

    // Individual statement handlers
    void execBlock   (BlockNode*    node);
    void execLetDecl (LetDeclNode*  node);
    void execIfStmt  (IfStmtNode*   node);
    void execWhile   (WhileStmtNode* node);
    void execPrint   (PrintStmtNode* node);
    void execAlert   (AlertStmtNode* node);
    void execExprStmt(ExprStmtNode* node);

    // Individual expression evaluators
    Value evalBinaryOp (BinaryOpNode*  node);
    Value evalUnaryOp  (UnaryOpNode*   node);
    Value evalAssign   (AssignNode*    node);
    Value evalIdent    (IdentifierNode* node);
};
