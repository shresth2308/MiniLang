#pragma once
#include <string>
#include <vector>
#include <memory>

// ─── Node kinds ───────────────────────────────────────────────────────────────
// Every possible node type in the AST gets a tag here.
enum class NodeKind {
    // Expressions
    NumberLiteral,   // e.g.  42  or  3.14
    StringLiteral,   // e.g.  "hello"
    BoolLiteral,     // true / false
    Identifier,      // e.g.  x
    BinaryOp,        // e.g.  x + 3,  a == b
    UnaryOp,         // e.g.  !flag
    Assign,          // e.g.  x = 5

    // Statements
    LetDecl,         // let x = 5;
    PrintStmt,       // print expr;
    AlertStmt,       // alert expr;
    IfStmt,          // if (cond) { ... } else { ... }
    WhileStmt,       // while (cond) { ... }
    Block,           // { stmt1; stmt2; ... }
    ExprStmt,        // a bare expression used as a statement
};

// ─── Base node ────────────────────────────────────────────────────────────────
// Every AST node inherits from ASTNode.
struct ASTNode {
    NodeKind kind;
    int      line = 0;   // source line, useful for error messages
    virtual ~ASTNode() = default;
protected:
    explicit ASTNode(NodeKind k, int ln = 0) : kind(k), line(ln) {}
};

using NodePtr = std::unique_ptr<ASTNode>;

// ─── Expression nodes ─────────────────────────────────────────────────────────

struct NumberLiteralNode : ASTNode {
    double value;
    NumberLiteralNode(double v, int ln = 0)
        : ASTNode(NodeKind::NumberLiteral, ln), value(v) {}
};

struct StringLiteralNode : ASTNode {
    std::string value;
    StringLiteralNode(std::string v, int ln = 0)
        : ASTNode(NodeKind::StringLiteral, ln), value(std::move(v)) {}
};

struct BoolLiteralNode : ASTNode {
    bool value;
    BoolLiteralNode(bool v, int ln = 0)
        : ASTNode(NodeKind::BoolLiteral, ln), value(v) {}
};

struct IdentifierNode : ASTNode {
    std::string name;
    IdentifierNode(std::string n, int ln = 0)
        : ASTNode(NodeKind::Identifier, ln), name(std::move(n)) {}
};

struct BinaryOpNode : ASTNode {
    std::string op;   // "+", "-", "*", "/", "==", "!=", "<", ">", "<=", ">=", "&&", "||"
    NodePtr     left;
    NodePtr     right;
    BinaryOpNode(std::string op_, NodePtr l, NodePtr r, int ln = 0)
        : ASTNode(NodeKind::BinaryOp, ln),
          op(std::move(op_)), left(std::move(l)), right(std::move(r)) {}
};

struct UnaryOpNode : ASTNode {
    std::string op;   // "!" or "-"
    NodePtr     operand;
    UnaryOpNode(std::string op_, NodePtr operand_, int ln = 0)
        : ASTNode(NodeKind::UnaryOp, ln),
          op(std::move(op_)), operand(std::move(operand_)) {}
};

struct AssignNode : ASTNode {
    std::string name;   // variable being assigned to
    NodePtr     value;
    AssignNode(std::string n, NodePtr v, int ln = 0)
        : ASTNode(NodeKind::Assign, ln), name(std::move(n)), value(std::move(v)) {}
};

// ─── Statement nodes ──────────────────────────────────────────────────────────

struct LetDeclNode : ASTNode {
    std::string name;
    NodePtr     initializer;   // the expression after '='
    LetDeclNode(std::string n, NodePtr init, int ln = 0)
        : ASTNode(NodeKind::LetDecl, ln),
          name(std::move(n)), initializer(std::move(init)) {}
};

struct PrintStmtNode : ASTNode {
    NodePtr expr;
    explicit PrintStmtNode(NodePtr e, int ln = 0)
        : ASTNode(NodeKind::PrintStmt, ln), expr(std::move(e)) {}
};

struct AlertStmtNode : ASTNode {
    NodePtr expr;
    explicit AlertStmtNode(NodePtr e, int ln = 0)
        : ASTNode(NodeKind::AlertStmt, ln), expr(std::move(e)) {}
};

struct IfStmtNode : ASTNode {
    NodePtr condition;
    NodePtr thenBranch;
    NodePtr elseBranch;   // may be nullptr if there is no else
    IfStmtNode(NodePtr cond, NodePtr then_, NodePtr else_, int ln = 0)
        : ASTNode(NodeKind::IfStmt, ln),
          condition(std::move(cond)),
          thenBranch(std::move(then_)),
          elseBranch(std::move(else_)) {}
};

struct WhileStmtNode : ASTNode {
    NodePtr condition;
    NodePtr body;
    WhileStmtNode(NodePtr cond, NodePtr body_, int ln = 0)
        : ASTNode(NodeKind::WhileStmt, ln),
          condition(std::move(cond)), body(std::move(body_)) {}
};

struct BlockNode : ASTNode {
    std::vector<NodePtr> stmts;
    explicit BlockNode(std::vector<NodePtr> s, int ln = 0)
        : ASTNode(NodeKind::Block, ln), stmts(std::move(s)) {}
};

struct ExprStmtNode : ASTNode {
    NodePtr expr;
    explicit ExprStmtNode(NodePtr e, int ln = 0)
        : ASTNode(NodeKind::ExprStmt, ln), expr(std::move(e)) {}
};
