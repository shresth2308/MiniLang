#pragma once
#include "lexer.h"
#include "ast.h"
#include <vector>

class Parser {
public:
    explicit Parser(std::vector<Token> tokens);

    // Parse the full program and return a BlockNode containing all statements.
    NodePtr parse();

private:
    std::vector<Token> m_tokens;
    size_t             m_pos;

    // ── Token access helpers ──────────────────────────────────────────────────
    const Token& current() const;
    const Token& peek(int offset = 1) const;
    Token        consume();                        // return current and advance
    Token        expect(TokenType t,
                        const std::string& msg);   // consume or throw

    bool check(TokenType t) const;
    bool match(TokenType t);                       // consume if matching

    // ── Statement parsers ─────────────────────────────────────────────────────
    NodePtr parseStatement();
    NodePtr parseLetDecl();
    NodePtr parseIfStmt();
    NodePtr parseWhileStmt();
    NodePtr parsePrintStmt();
    NodePtr parseAlertStmt();
    NodePtr parseBlock();
    NodePtr parseExprStmt();

    // ── Expression parsers (Pratt) ────────────────────────────────────────────
    NodePtr parseExpression(int minPrecedence = 0);
    NodePtr parsePrimary();
    NodePtr parseUnary();

    int     infixPrecedence(TokenType t) const;
    bool    isInfixOp(TokenType t) const;
};
