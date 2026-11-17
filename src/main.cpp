#include <iostream>
#include <fstream>
#include <sstream>
#include <string>
#include <stdexcept>

#include "lexer.h"
#include "parser.h"
#include "interpreter.h"
#include "compiler.h"
#include "vm.h"

// Read the entire contents of a file into a string.
static std::string readFile(const std::string& path) {
    std::ifstream file(path);
    if (!file.is_open())
        throw std::runtime_error("Cannot open file: " + path);
    std::ostringstream ss;
    ss << file.rdbuf();
    return ss.str();
}

// Print usage instructions.
static void usage(const char* prog) {
    std::cerr << "Usage:\n";
    std::cerr << "  " << prog << " <file.ml>              -- run with tree-walk interpreter\n";
    std::cerr << "  " << prog << " <file.ml> --vm          -- run with bytecode VM\n";
    std::cerr << "  " << prog << " <file.ml> --both        -- run with both and compare\n";
}

int main(int argc, char* argv[]) {
    if (argc < 2) {
        usage(argv[0]);
        return 1;
    }

    std::string filepath = argv[1];
    bool useVM   = false;
    bool useBoth = false;

    for (int i = 2; i < argc; ++i) {
        std::string flag = argv[i];
        if (flag == "--vm")   useVM   = true;
        if (flag == "--both") useBoth = true;
    }

    // ── 1. Read source ────────────────────────────────────────────────────────
    std::string source;
    try {
        source = readFile(filepath);
    } catch (const std::exception& e) {
        std::cerr << "Error: " << e.what() << "\n";
        return 1;
    }

    // ── 2. Lex ────────────────────────────────────────────────────────────────
    Lexer lexer(source);
    std::vector<Token> tokens;
    try {
        tokens = lexer.tokenise();
    } catch (const std::exception& e) {
        std::cerr << "[Lexer Error] " << e.what() << "\n";
        return 1;
    }

    // ── 3. Parse ──────────────────────────────────────────────────────────────
    Parser parser(std::move(tokens));
    NodePtr ast;
    try {
        ast = parser.parse();
    } catch (const std::exception& e) {
        std::cerr << "[Parser Error] " << e.what() << "\n";
        return 1;
    }

    // ── 4. Execute ────────────────────────────────────────────────────────────
    if (!useVM || useBoth) {
        // Tree-walk interpreter
        if (useBoth)
            std::cout << "=== Tree-Walk Interpreter Output ===\n";
        try {
            Interpreter interp;
            interp.run(ast.get());
        } catch (const std::exception& e) {
            std::cerr << "[Interpreter Error] " << e.what() << "\n";
            if (!useBoth) return 1;
        }
    }

    if (useVM || useBoth) {
        // Bytecode VM
        if (useBoth)
            std::cout << "\n=== Bytecode VM Output ===\n";
        try {
            Compiler compiler;
            CompiledProgram prog = compiler.compile(ast.get());

            VM vm;
            vm.run(prog);
        } catch (const std::exception& e) {
            std::cerr << "[VM Error] " << e.what() << "\n";
            return 1;
        }
    }

    return 0;
}
