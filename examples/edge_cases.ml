// Edge cases - all of these should produce correct output without crashing

// Negative numbers and unary minus
let a = -5;
print a;              // -5

// Operator precedence: * before +
print 2 + 3 * 4;     // 14  (not 20)

// Left-associativity: 10 - 4 - 3 = (10-4)-3 = 3
print 10 - 4 - 3;    // 3

// Double negation
let b = -(-10);
print b;              // 10

// Deeply nested parens
print ((((1 + 2))));  // 3

// Boolean expressions
print 5 > 3;          // true
print 5 == 5;         // true
print 5 != 5;         // false

// String concatenation
let s = "Hello" + ", " + "World!";
print s;              // Hello, World!

// Zero arithmetic
let z = 0 * 999;
print z;              // 0

// Reassignment
let x = 1;
x = x + 1;
x = x + 1;
print x;              // 3

// While loop that never runs (condition false from start)
let count = 10;
while (count < 1) {
    print "should not print";
}
print "loop skipped ok"; // loop skipped ok

// Chained comparisons via &&
let val = 50;
if (val > 10 && val < 100) {
    print "in range";  // in range
}
