CXX     = g++
CXXFLAGS = -std=c++17 -Wall -Wextra -g
SRC_DIR = src
SRCS    = $(SRC_DIR)/main.cpp \
          $(SRC_DIR)/lexer.cpp \
          $(SRC_DIR)/parser.cpp \
          $(SRC_DIR)/interpreter.cpp \
          $(SRC_DIR)/compiler.cpp \
          $(SRC_DIR)/vm.cpp
TARGET  = minilang

all: $(TARGET)

$(TARGET): $(SRCS)
	$(CXX) $(CXXFLAGS) -o $(TARGET) $(SRCS)

clean:
	del /Q $(TARGET).exe 2>nul || rm -f $(TARGET)

run-hello: all
	./$(TARGET) examples/hello.ml

run-arith: all
	./$(TARGET) examples/arithmetic.ml

run-loop: all
	./$(TARGET) examples/loop.ml

run-cond: all
	./$(TARGET) examples/conditionals.ml

run-sensor: all
	./$(TARGET) examples/sensor_rule.ml

# Run all examples with the bytecode VM
run-vm: all
	./$(TARGET) examples/hello.ml --vm
	./$(TARGET) examples/arithmetic.ml --vm
	./$(TARGET) examples/loop.ml --vm
	./$(TARGET) examples/conditionals.ml --vm
	./$(TARGET) examples/sensor_rule.ml --vm

.PHONY: all clean run-hello run-arith run-loop run-cond run-sensor run-vm
