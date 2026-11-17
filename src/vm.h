#pragma once
#include "compiler.h"
#include "interpreter.h"   // for Value, valueToString, isTruthy
#include <vector>
#include <string>

class VM {
public:
    // Execute a compiled program (bytecode + variable name table).
    void run(const CompiledProgram& prog);

private:
    std::vector<Value> m_stack;
    std::vector<Value> m_vars;   // indexed by slot — O(1) access, no hashing

    void   push(Value v);
    Value  pop();
};
