#include "lexer.h"
#include <stdexcept>

// ─── Constructor ─────────────────────────────────────────────────────────────

Lexer::Lexer(const std::string& source)
    : m_source(source), m_pos(0), m_line(1) {}

// ─── Helpers ─────────────────────────────────────────────────────────────────

char Lexer::current() const {
    if (m_pos >= m_source.size()) return '\0';
    return m_source[m_pos];
}

char Lexer::peek(int offset) const {
    size_t p = m_pos + offset;
    if (p >= m_source.size()) return '\0';
    return m_source[p];
}

void Lexer::advance() {
    if (m_pos < m_source.size()) {
        if (m_source[m_pos] == '\n') ++m_line;
        ++m_pos;
    }
}

// Skip spaces, tabs, newlines, and // line comments.
void Lexer::skipWhitespaceAndComments() {
    while (m_pos < m_source.size()) {
        char c = current();
        if (c == ' ' || c == '\t' || c == '\r' || c == '\n') {
            advance();
        } else if (c == '/' && peek() == '/') {
            // Single-line comment: skip until end of line.
            while (m_pos < m_source.size() && current() != '\n')
                advance();
        } else {
            break;
        }
    }
}

// ─── Readers ─────────────────────────────────────────────────────────────────

Token Lexer::readNumber() {
    int startLine = m_line;
    std::string num;
    while (m_pos < m_source.size() && std::isdigit(current())) {
        num += current();
        advance();
    }
    // Support simple decimal numbers (e.g. 3.14)
    if (current() == '.' && std::isdigit(peek())) {
        num += '.';
        advance();
        while (m_pos < m_source.size() && std::isdigit(current())) {
            num += current();
            advance();
        }
    }
    return { TokenType::NUMBER, num, startLine };
}

Token Lexer::readIdentOrKeyword() {
    int startLine = m_line;
    std::string word;
    while (m_pos < m_source.size() &&
           (std::isalnum(current()) || current() == '_')) {
        word += current();
        advance();
    }
    TokenType type = keywordOrIdent(word);
    return { type, word, startLine };
}

Token Lexer::readString() {
    int startLine = m_line;
    advance(); // consume opening "
    std::string str;
    while (m_pos < m_source.size() && current() != '"') {
        if (current() == '\\') {   // handle simple escape sequences
            advance();
            switch (current()) {
                case 'n':  str += '\n'; break;
                case 't':  str += '\t'; break;
                case '"':  str += '"';  break;
                case '\\': str += '\\'; break;
                default:   str += current(); break;
            }
        } else {
            str += current();
        }
        advance();
    }
    if (current() != '"')
        throw std::runtime_error("Unterminated string on line " + std::to_string(startLine));
    advance(); // consume closing "
    return { TokenType::STRING, str, startLine };
}

// Map a word to its keyword token type, or IDENT if it's not a keyword.
TokenType Lexer::keywordOrIdent(const std::string& word) const {
    if (word == "let")   return TokenType::LET;
    if (word == "if")    return TokenType::IF;
    if (word == "else")  return TokenType::ELSE;
    if (word == "while") return TokenType::WHILE;
    if (word == "print") return TokenType::PRINT;
    if (word == "alert") return TokenType::ALERT;
    if (word == "true")  return TokenType::TRUE_KW;
    if (word == "false") return TokenType::FALSE_KW;
    return TokenType::IDENT;
}

// ─── Main tokenise loop ───────────────────────────────────────────────────────

std::vector<Token> Lexer::tokenise() {
    std::vector<Token> tokens;

    while (true) {
        skipWhitespaceAndComments();

        if (m_pos >= m_source.size()) {
            tokens.push_back({ TokenType::END_OF_FILE, "", m_line });
            break;
        }

        char c = current();

        // Numbers
        if (std::isdigit(c)) {
            tokens.push_back(readNumber());
            continue;
        }

        // Identifiers / keywords
        if (std::isalpha(c) || c == '_') {
            tokens.push_back(readIdentOrKeyword());
            continue;
        }

        // String literals
        if (c == '"') {
            tokens.push_back(readString());
            continue;
        }

        // Two-character operators checked before single-character ones
        int ln = m_line;
        if (c == '=' && peek() == '=') { advance(); advance(); tokens.push_back({TokenType::EQ,  "==", ln}); continue; }
        if (c == '!' && peek() == '=') { advance(); advance(); tokens.push_back({TokenType::NEQ, "!=", ln}); continue; }
        if (c == '<' && peek() == '=') { advance(); advance(); tokens.push_back({TokenType::LTE, "<=", ln}); continue; }
        if (c == '>' && peek() == '=') { advance(); advance(); tokens.push_back({TokenType::GTE, ">=", ln}); continue; }
        if (c == '&' && peek() == '&') { advance(); advance(); tokens.push_back({TokenType::AND, "&&", ln}); continue; }
        if (c == '|' && peek() == '|') { advance(); advance(); tokens.push_back({TokenType::OR,  "||", ln}); continue; }

        // Single-character tokens
        advance();
        switch (c) {
            case '+': tokens.push_back({TokenType::PLUS,      "+", ln}); break;
            case '-': tokens.push_back({TokenType::MINUS,     "-", ln}); break;
            case '*': tokens.push_back({TokenType::STAR,      "*", ln}); break;
            case '/': tokens.push_back({TokenType::SLASH,     "/", ln}); break;
            case '<': tokens.push_back({TokenType::LT,        "<", ln}); break;
            case '>': tokens.push_back({TokenType::GT,        ">", ln}); break;
            case '=': tokens.push_back({TokenType::ASSIGN,    "=", ln}); break;
            case '!': tokens.push_back({TokenType::NOT,       "!", ln}); break;
            case '(': tokens.push_back({TokenType::LPAREN,    "(", ln}); break;
            case ')': tokens.push_back({TokenType::RPAREN,    ")", ln}); break;
            case '{': tokens.push_back({TokenType::LBRACE,    "{", ln}); break;
            case '}': tokens.push_back({TokenType::RBRACE,    "}", ln}); break;
            case ';': tokens.push_back({TokenType::SEMICOLON, ";", ln}); break;
            default:
                tokens.push_back({TokenType::UNKNOWN, std::string(1, c), ln});
                break;
        }
    }

    return tokens;
}
