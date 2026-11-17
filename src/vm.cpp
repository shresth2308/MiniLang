#include "vm.h"
#include <stdexcept>
#include <iostream>
#include <cmath>

// ─── Stack helpers ────────────────────────────────────────────────────────────

void VM::push(Value v) {
    m_stack.push_back(std::move(v));
}

Value VM::pop() {
    if (m_stack.empty())
        throw std::runtime_error("VM: stack underflow");
    Value v = std::move(m_stack.back());
    m_stack.pop_back();
    return v;
}

// ─── Execution loop ───────────────────────────────────────────────────────────

void VM::run(const CompiledProgram& prog) {
    const Bytecode&                  code     = prog.code;
    const std::vector<std::string>&  varNames = prog.varNames;

    m_stack.clear();
    // Pre-allocate the variable array: one slot per declared variable.
    m_vars.assign(varNames.size(), Value(0.0));

    int ip = 0;

    while (ip < (int)code.size()) {
        const Instruction& instr = code[ip];

        switch (instr.op) {

            case Opcode::PUSH:
                push(instr.value);
                ++ip;
                break;

            // O(1) array access — this is what makes the VM faster than the interpreter
            case Opcode::LOAD:
                push(m_vars[instr.slot]);
                ++ip;
                break;

            case Opcode::STORE:
                m_vars[instr.slot] = pop();
                ++ip;
                break;

            case Opcode::STORE_LET:
                m_vars[instr.slot] = pop();
                ++ip;
                break;

            // ── Arithmetic ────────────────────────────────────────────────────
            case Opcode::ADD: {
                Value r = pop();
                Value l = pop();
                if (std::holds_alternative<std::string>(l) &&
                    std::holds_alternative<std::string>(r))
                    push(std::get<std::string>(l) + std::get<std::string>(r));
                else
                    push(std::get<double>(l) + std::get<double>(r));
                ++ip; break;
            }
            case Opcode::SUB: {
                Value r = pop(); Value l = pop();
                push(std::get<double>(l) - std::get<double>(r));
                ++ip; break;
            }
            case Opcode::MUL: {
                Value r = pop(); Value l = pop();
                push(std::get<double>(l) * std::get<double>(r));
                ++ip; break;
            }
            case Opcode::DIV: {
                Value r = pop(); Value l = pop();
                if (std::get<double>(r) == 0.0)
                    throw std::runtime_error("VM: division by zero");
                push(std::get<double>(l) / std::get<double>(r));
                ++ip; break;
            }
            case Opcode::NEGATE: {
                Value v = pop();
                push(-std::get<double>(v));
                ++ip; break;
            }

            // ── Comparisons ───────────────────────────────────────────────────
            case Opcode::EQ:  { Value r=pop(); Value l=pop(); push((bool)(l==r));                                          ++ip; break; }
            case Opcode::NEQ: { Value r=pop(); Value l=pop(); push((bool)(l!=r));                                          ++ip; break; }
            case Opcode::LT:  { Value r=pop(); Value l=pop(); push((bool)(std::get<double>(l)<std::get<double>(r)));       ++ip; break; }
            case Opcode::GT:  { Value r=pop(); Value l=pop(); push((bool)(std::get<double>(l)>std::get<double>(r)));       ++ip; break; }
            case Opcode::LTE: { Value r=pop(); Value l=pop(); push((bool)(std::get<double>(l)<=std::get<double>(r)));      ++ip; break; }
            case Opcode::GTE: { Value r=pop(); Value l=pop(); push((bool)(std::get<double>(l)>=std::get<double>(r)));      ++ip; break; }

            // ── Logical NOT ───────────────────────────────────────────────────
            case Opcode::NOT: {
                Value v = pop();
                push((bool)(!isTruthy(v)));
                ++ip; break;
            }

            // ── Jumps ─────────────────────────────────────────────────────────
            case Opcode::JUMP:
                ip = instr.jumpTarget;
                break;

            case Opcode::JUMP_FALSE: {
                Value cond = pop();
                ip = isTruthy(cond) ? ip + 1 : instr.jumpTarget;
                break;
            }

            // ── Output ────────────────────────────────────────────────────────
            case Opcode::PRINT:
                std::cout << valueToString(pop()) << "\n";
                ++ip; break;

            case Opcode::ALERT:
                std::cout << "[ALERT] " << valueToString(pop()) << "\n";
                ++ip; break;

            case Opcode::HALT:
                return;

            default:
                throw std::runtime_error("VM: unknown opcode");
        }
    }
}
