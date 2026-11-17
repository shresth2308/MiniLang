#include "parser.h"
#include <stdexcept>
#include <string>

// ─── Constructor ─────────────────────────────────────────────────────────────

Parser::Parser(std::vector<Token> tokens)
    : m_tokens(std::move(tokens)), m_pos(0) {}

// ─── Token helpers ────────────────────────────────────────────────────────────

const Token& Parser::current() const {
    return m_tokens[m_pos];
}

const Token& Parser::peek(int offset) const {
    size_t idx = m_pos + offset;
    if (idx >= m_tokens.size()) return m_tokens.back(); // EOF token
    return m_tokens[idx];
}

Token Parser::consume() {
    Token t = m_tokens[m_pos];
    if (m_pos + 1 < m_tokens.size()) ++m_pos;
    return t;
}

Token Parser::expect(TokenType t, const std::string& msg) {
    if (current().type != t)
        throw std::runtime_error("Line " + std::to_string(current().line) +
                                 ": " + msg + " (got '" + current().value + "')");
    return consume();
}

bool Parser::check(TokenType t) const {
    return current().type == t;
}

bool Parser::match(TokenType t) {
    if (check(t)) { consume(); return true; }
    return false;
}

// ─── Top-level parse ─────────────────────────────────────────────────────────

NodePtr Parser::parse() {
    std::vector<NodePtr> stmts;
    while (!check(TokenType::END_OF_FILE)) {
        stmts.push_back(parseStatement());
    }
    return std::make_unique<BlockNode>(std::move(stmts), 0);
}

// ─── Statement dispatch ───────────────────────────────────────────────────────

NodePtr Parser::parseStatement() {
    switch (current().type) {
        case TokenType::LET:   return parseLetDecl();
        case TokenType::IF:    return parseIfStmt();
        case TokenType::WHILE: return parseWhileStmt();
        case TokenType::PRINT: return parsePrintStmt();
        case TokenType::ALERT: return parseAlertStmt();
        case TokenType::LBRACE: return parseBlock();
        default:               return parseExprStmt();
    }
}

// ─── Individual statement parsers ────────────────────────────────────────────

// let <name> = <expr> ;
NodePtr Parser::parseLetDecl() {
    int ln = current().line;
    expect(TokenType::LET, "expected 'let'");
    Token name = expect(TokenType::IDENT, "expected variable name after 'let'");
    expect(TokenType::ASSIGN, "expected '=' after variable name");
    NodePtr init = parseExpression();
    expect(TokenType::SEMICOLON, "expected ';' after let declaration");
    return std::make_unique<LetDeclNode>(name.value, std::move(init), ln);
}

// if ( <cond> ) <block> [ else <block> ]
NodePtr Parser::parseIfStmt() {
    int ln = current().line;
    expect(TokenType::IF, "expected 'if'");
    expect(TokenType::LPAREN, "expected '(' after 'if'");
    NodePtr cond = parseExpression();
    expect(TokenType::RPAREN, "expected ')' after if-condition");
    NodePtr then_ = parseBlock();
    NodePtr else_ = nullptr;
    if (check(TokenType::ELSE)) {
        consume(); // eat 'else'
        if (check(TokenType::IF))
            else_ = parseIfStmt();   // else if chain
        else
            else_ = parseBlock();
    }
    return std::make_unique<IfStmtNode>(std::move(cond), std::move(then_),
                                        std::move(else_), ln);
}

// while ( <cond> ) <block>
NodePtr Parser::parseWhileStmt() {
    int ln = current().line;
    expect(TokenType::WHILE, "expected 'while'");
    expect(TokenType::LPAREN, "expected '(' after 'while'");
    NodePtr cond = parseExpression();
    expect(TokenType::RPAREN, "expected ')' after while-condition");
    NodePtr body = parseBlock();
    return std::make_unique<WhileStmtNode>(std::move(cond), std::move(body), ln);
}

// print <expr> ;
NodePtr Parser::parsePrintStmt() {
    int ln = current().line;
    expect(TokenType::PRINT, "expected 'print'");
    NodePtr expr = parseExpression();
    expect(TokenType::SEMICOLON, "expected ';' after print");
    return std::make_unique<PrintStmtNode>(std::move(expr), ln);
}

// alert <expr> ;
NodePtr Parser::parseAlertStmt() {
    int ln = current().line;
    expect(TokenType::ALERT, "expected 'alert'");
    NodePtr expr = parseExpression();
    expect(TokenType::SEMICOLON, "expected ';' after alert");
    return std::make_unique<AlertStmtNode>(std::move(expr), ln);
}

// { <stmt>* }
NodePtr Parser::parseBlock() {
    int ln = current().line;
    expect(TokenType::LBRACE, "expected '{'");
    std::vector<NodePtr> stmts;
    while (!check(TokenType::RBRACE) && !check(TokenType::END_OF_FILE)) {
        stmts.push_back(parseStatement());
    }
    expect(TokenType::RBRACE, "expected '}'");
    return std::make_unique<BlockNode>(std::move(stmts), ln);
}

// A bare expression like `x = 5` or `x + 1` used as a statement.
NodePtr Parser::parseExprStmt() {
    int ln = current().line;
    NodePtr expr = parseExpression();
    expect(TokenType::SEMICOLON, "expected ';' after expression");
    return std::make_unique<ExprStmtNode>(std::move(expr), ln);
}

// ─── Pratt expression parser ──────────────────────────────────────────────────
//
// Precedence table (higher number = tighter binding):
//   1  ||
//   2  &&
//   3  == !=
//   4  < > <= >=
//   5  + -
//   6  * /
//
// Works like this:
//   1. Parse a "left side" (a primary or unary expression).
//   2. While the next operator has higher precedence than minPrecedence,
//      consume it and parse the right side recursively.
//   3. Wrap left and right into a BinaryOpNode and repeat.

int Parser::infixPrecedence(TokenType t) const {
    switch (t) {
        case TokenType::OR:    return 1;
        case TokenType::AND:   return 2;
        case TokenType::EQ:
        case TokenType::NEQ:   return 3;
        case TokenType::LT:
        case TokenType::GT:
        case TokenType::LTE:
        case TokenType::GTE:   return 4;
        case TokenType::PLUS:
        case TokenType::MINUS: return 5;
        case TokenType::STAR:
        case TokenType::SLASH: return 6;
        default:               return -1;
    }
}

bool Parser::isInfixOp(TokenType t) const {
    return infixPrecedence(t) >= 0;
}

NodePtr Parser::parseExpression(int minPrecedence) {
    int ln = current().line;

    // Check for assignment:  <ident> = <expr>
    // We detect this by peeking ahead before parsing the left side.
    if (check(TokenType::IDENT) && peek().type == TokenType::ASSIGN) {
        std::string name = current().value;
        consume(); // eat identifier
        consume(); // eat '='
        NodePtr val = parseExpression(0);
        return std::make_unique<AssignNode>(name, std::move(val), ln);
    }

    NodePtr left = parseUnary();

    while (isInfixOp(current().type) &&
           infixPrecedence(current().type) > minPrecedence) {
        Token op = consume();
        int prec = infixPrecedence(op.type);
        NodePtr right = parseExpression(prec); // left-associative: same prec stops here
        left = std::make_unique<BinaryOpNode>(op.value, std::move(left),
                                               std::move(right), op.line);
    }

    return left;
}

// Unary operators: !expr  or  -expr
NodePtr Parser::parseUnary() {
    if (check(TokenType::NOT) || check(TokenType::MINUS)) {
        Token op = consume();
        NodePtr operand = parseUnary();
        return std::make_unique<UnaryOpNode>(op.value, std::move(operand), op.line);
    }
    return parsePrimary();
}

// Primary: the indivisible leaves of the expression tree.
NodePtr Parser::parsePrimary() {
    int ln = current().line;

    // Number literal
    if (check(TokenType::NUMBER)) {
        double val = std::stod(current().value);
        consume();
        return std::make_unique<NumberLiteralNode>(val, ln);
    }

    // String literal
    if (check(TokenType::STRING)) {
        std::string val = current().value;
        consume();
        return std::make_unique<StringLiteralNode>(std::move(val), ln);
    }

    // Boolean literals
    if (check(TokenType::TRUE_KW)) {
        consume();
        return std::make_unique<BoolLiteralNode>(true, ln);
    }
    if (check(TokenType::FALSE_KW)) {
        consume();
        return std::make_unique<BoolLiteralNode>(false, ln);
    }

    // Identifier
    if (check(TokenType::IDENT)) {
        std::string name = current().value;
        consume();
        return std::make_unique<IdentifierNode>(std::move(name), ln);
    }

    // Parenthesised expression: ( expr )
    if (check(TokenType::LPAREN)) {
        consume(); // eat '('
        NodePtr expr = parseExpression();
        expect(TokenType::RPAREN, "expected ')' to close expression");
        return expr;
    }

    throw std::runtime_error("Line " + std::to_string(ln) +
                             ": unexpected token '" + current().value + "'");
}
