#pragma once
#include <string>
#include <vector>

// Every meaningful piece of MiniLang source text becomes one of these token types.
enum class TokenType {
    // Literals
    NUMBER,       // e.g. 42
    IDENT,        // e.g. x, myVar

    // Keywords
    LET,          // let
    IF,           // if
    ELSE,         // else
    WHILE,        // while
    PRINT,        // print
    ALERT,        // alert
    TRUE_KW,      // true
    FALSE_KW,     // false

    // Arithmetic operators
    PLUS,         // +
    MINUS,        // -
    STAR,         // *
    SLASH,        // /

    // Comparison operators
    EQ,           // ==
    NEQ,          // !=
    LT,           // <
    GT,           // >
    LTE,          // <=
    GTE,          // >=

    // Assignment
    ASSIGN,       // =

    // Logical
    AND,          // &&
    OR,           // ||
    NOT,          // !

    // Delimiters
    LPAREN,       // (
    RPAREN,       // )
    LBRACE,       // {
    RBRACE,       // }
    SEMICOLON,    // ;

    // String literal
    STRING,       // "hello"

    // Special
    END_OF_FILE,
    UNKNOWN
};

// A single token: its type, the original text, and which line it appeared on.
struct Token {
    TokenType   type;
    std::string value;   // the actual text from source (e.g. "42", "x", "+")
    int         line;
};

// The Lexer class: given source code as a string, produces a list of tokens.
class Lexer {
public:
    explicit Lexer(const std::string& source);

    // Tokenise the entire source and return all tokens.
    std::vector<Token> tokenise();

private:
    std::string m_source;
    size_t      m_pos;    // current character position
    int         m_line;   // current line number (for error messages)

    char current() const;          // character at m_pos
    char peek(int offset = 1) const; // look ahead without advancing
    void advance();                // move m_pos forward by 1

    void        skipWhitespaceAndComments();
    Token       readNumber();
    Token       readIdentOrKeyword();
    Token       readString();
    TokenType   keywordOrIdent(const std::string& word) const;
};
