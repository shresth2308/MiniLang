import os
import sys
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.enum.text import PP_ALIGN
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE

# ---------------------------------------------------------
# CONSTANTS & MODERN PALETTE
# ---------------------------------------------------------
COLOR_BG = RGBColor(11, 17, 32)            # Dark Slate #0B1120
COLOR_CARD = RGBColor(20, 29, 47)          # Card background #141D2F
COLOR_CARD_BORDER = RGBColor(51, 65, 85)   # Slate Border #334155
COLOR_CYAN = RGBColor(56, 189, 248)        # Sky Blue #38BDF8
COLOR_PURPLE = RGBColor(168, 85, 247)      # Violet #A855F7
COLOR_WHITE = RGBColor(248, 250, 252)      # Off-white #F8FAFC
COLOR_MUTED = RGBColor(148, 163, 184)      # Subtext #94A3B8
COLOR_GREEN = RGBColor(74, 222, 128)       # Accent Green #4ADE80
COLOR_AMBER = RGBColor(251, 191, 36)       # Warning/Highlight Amber #FBBF24

FONT_HEADING = "Helvetica"
FONT_BODY = "Arial"

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
blank_layout = prs.slide_layouts[6]

def set_slide_background(slide):
    bg_shape = slide.shapes.add_shape(
        MSO_SHAPE.RECTANGLE, 0, 0, prs.slide_width, prs.slide_height
    )
    bg_shape.fill.solid()
    bg_shape.fill.fore_color.rgb = COLOR_BG
    bg_shape.line.fill.background()
    return bg_shape

def add_header(slide, title_text, category_badge="MINILANG PROJECT"):
    # Top Category Badge
    badge_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.4), Inches(11.7), Inches(0.35))
    tf_b = badge_box.text_frame
    tf_b.word_wrap = True
    tf_b.margin_left = tf_b.margin_top = tf_b.margin_right = tf_b.margin_bottom = 0
    p_b = tf_b.paragraphs[0]
    p_b.text = category_badge.upper()
    p_b.font.name = FONT_HEADING
    p_b.font.size = Pt(13)
    p_b.font.bold = True
    p_b.font.color.rgb = COLOR_CYAN

    # Main Slide Title
    title_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.75), Inches(11.7), Inches(0.65))
    tf_t = title_box.text_frame
    tf_t.word_wrap = True
    tf_t.margin_left = tf_t.margin_top = tf_t.margin_right = tf_t.margin_bottom = 0
    p_t = tf_t.paragraphs[0]
    p_t.text = title_text
    p_t.font.name = FONT_HEADING
    p_t.font.size = Pt(30)
    p_t.font.bold = True
    p_t.font.color.rgb = COLOR_WHITE

def add_card(slide, left, top, width, height, border_color=COLOR_CARD_BORDER, bg_color=COLOR_CARD):
    card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, left, top, width, height)
    card.fill.solid()
    card.fill.fore_color.rgb = bg_color
    card.line.color.rgb = border_color
    card.line.width = Pt(1.5)
    return card

# =========================================================
# SLIDE 1: TITLE SLIDE (Shresth & Arushi on front page)
# =========================================================
s1 = prs.slides.add_slide(blank_layout)
set_slide_background(s1)

center_card = add_card(s1, Inches(0.8), Inches(0.8), Inches(11.733), Inches(5.9), border_color=COLOR_CYAN)

tb1 = s1.shapes.add_textbox(Inches(1.4), Inches(1.2), Inches(10.5), Inches(5.1))
tf1 = tb1.text_frame
tf1.word_wrap = True
tf1.margin_left = tf1.margin_top = tf1.margin_right = tf1.margin_bottom = 0

p1 = tf1.paragraphs[0]
p1.text = "DSA DESIGN LAB  •  COURSE 25B17CI578"
p1.font.name = FONT_HEADING
p1.font.size = Pt(15)
p1.font.bold = True
p1.font.color.rgb = COLOR_CYAN
p1.space_after = Pt(14)

p2 = tf1.add_paragraph()
p2.text = "MiniLang"
p2.font.name = FONT_HEADING
p2.font.size = Pt(56)
p2.font.bold = True
p2.font.color.rgb = COLOR_WHITE
p2.space_after = Pt(8)

p3 = tf1.add_paragraph()
p3.text = "A Lightweight Compiler & Bytecode Virtual Machine in C++17"
p3.font.name = FONT_BODY
p3.font.size = Pt(24)
p3.font.bold = True
p3.font.color.rgb = COLOR_MUTED
p3.space_after = Pt(28)

# Decorative divider line
p_div = tf1.add_paragraph()
p_div.text = "━" * 46
p_div.font.size = Pt(12)
p_div.font.color.rgb = COLOR_CARD_BORDER
p_div.space_after = Pt(24)

p4 = tf1.add_paragraph()
p4.text = "PROJECT CREATED & PRESENTED BY:"
p4.font.name = FONT_HEADING
p4.font.size = Pt(14)
p4.font.bold = True
p4.font.color.rgb = COLOR_MUTED
p4.space_after = Pt(8)

p5 = tf1.add_paragraph()
p5.text = "Shresth Mishra  &  Arushi Jain"
p5.font.name = FONT_HEADING
p5.font.size = Pt(34)
p5.font.bold = True
p5.font.color.rgb = COLOR_CYAN
p5.space_after = Pt(8)

p6 = tf1.add_paragraph()
p6.text = "Department of Computer Science & Engineering  •  JIIT"
p6.font.name = FONT_BODY
p6.font.size = Pt(16)
p6.font.color.rgb = COLOR_WHITE

# =========================================================
# SLIDE 2: WHAT IS MINILANG? (EASY EXPLANATION, MINIMAL TEXT)
# =========================================================
s2 = prs.slides.add_slide(blank_layout)
set_slide_background(s2)
add_header(s2, "What is MiniLang?", "Executive Summary")

cards_s2 = [
    {
        "tag": "ZERO DEPENDENCIES",
        "title": "Built 100% in C++17",
        "color": COLOR_CYAN,
        "bullets": [
            "Handcrafted compiler pipeline from scratch.",
            "No external parsers (No Lex, Yacc, or LLVM).",
            "Ultra-compact, self-contained single binary."
        ]
    },
    {
        "tag": "HYBRID EXECUTION",
        "title": "Dual Execution Engines",
        "color": COLOR_PURPLE,
        "bullets": [
            "Tree-Walk Interpreter for direct AST evaluation.",
            "Bytecode VM running a custom stack machine.",
            "Side-by-side verification confirms identical outputs."
        ]
    },
    {
        "tag": "PURPOSE & USE CASE",
        "title": "Lightweight & Rule-Based",
        "color": COLOR_GREEN,
        "bullets": [
            "Designed for math, logic, loops, and conditionals.",
            "Ideal for IoT telemetry & automated rule triggers.",
            "High performance with predictable execution."
        ]
    }
]

c_w = Inches(3.64)
c_h = Inches(5.1)
c_gap = Inches(0.4)
top_pos = Inches(1.65)

for i, cd in enumerate(cards_s2):
    x_pos = Inches(0.8) + i * (c_w + c_gap)
    add_card(s2, x_pos, top_pos, c_w, c_h, border_color=cd["color"])
    
    tb = s2.shapes.add_textbox(x_pos + Inches(0.35), top_pos + Inches(0.35), c_w - Inches(0.7), c_h - Inches(0.7))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
    
    p_tag = tf.paragraphs[0]
    p_tag.text = cd["tag"]
    p_tag.font.name = FONT_HEADING
    p_tag.font.size = Pt(13)
    p_tag.font.bold = True
    p_tag.font.color.rgb = cd["color"]
    p_tag.space_after = Pt(14)
    
    p_title = tf.add_paragraph()
    p_title.text = cd["title"]
    p_title.font.name = FONT_HEADING
    p_title.font.size = Pt(22)
    p_title.font.bold = True
    p_title.font.color.rgb = COLOR_WHITE
    p_title.space_after = Pt(24)
    
    for b in cd["bullets"]:
        p_b = tf.add_paragraph()
        p_b.text = "●  " + b
        p_b.font.name = FONT_BODY
        p_b.font.size = Pt(17)
        p_b.font.color.rgb = COLOR_WHITE
        p_b.space_after = Pt(16)

# =========================================================
# SLIDE 3: SYSTEM ARCHITECTURE (FLOWCHART 1)
# =========================================================
s3 = prs.slides.add_slide(blank_layout)
set_slide_background(s3)
add_header(s3, "End-to-End Compiler Pipeline", "Architecture Flowchart")

left_card_w = Inches(5.2)
add_card(s3, Inches(0.8), top_pos, left_card_w, Inches(5.2))
tb_s3 = s3.shapes.add_textbox(Inches(1.15), top_pos + Inches(0.35), left_card_w - Inches(0.7), Inches(4.5))
tf_s3 = tb_s3.text_frame
tf_s3.word_wrap = True
tf_s3.margin_left = tf_s3.margin_top = tf_s3.margin_right = tf_s3.margin_bottom = 0

p_s3_0 = tf_s3.paragraphs[0]
p_s3_0.text = "HOW SOURCE CODE TURNS INTO OUTPUT:"
p_s3_0.font.name = FONT_HEADING
p_s3_0.font.size = Pt(13)
p_s3_0.font.bold = True
p_s3_0.font.color.rgb = COLOR_CYAN
p_s3_0.space_after = Pt(16)

pipe_steps = [
    ("1. Lexer", "Scans text into typed tokens (ID, INT, OP, KEYWORD).", COLOR_WHITE),
    ("2. Pratt Parser", "Constructs an N-ary Abstract Syntax Tree (AST).", COLOR_CYAN),
    ("3. Dual Engine Fork", "Direct Tree-Walk OR Compile to Bytecode.", COLOR_PURPLE),
    ("4. Execution", "Instant AST evaluation OR Stack VM loop.", COLOR_GREEN),
]

for title, desc, col in pipe_steps:
    p_st = tf_s3.add_paragraph()
    p_st.text = "▶  " + title
    p_st.font.name = FONT_HEADING
    p_st.font.size = Pt(18)
    p_st.font.bold = True
    p_st.font.color.rgb = col
    p_st.space_after = Pt(4)
    
    p_sd = tf_s3.add_paragraph()
    p_sd.text = desc
    p_sd.font.name = FONT_BODY
    p_sd.font.size = Pt(16)
    p_sd.font.color.rgb = COLOR_MUTED
    p_sd.space_after = Pt(14)

# Flowchart Image Card
img_1 = "report_figures/images/Figure_2_1_Overall_Architecture.png"
if os.path.exists(img_1):
    card_right_w = Inches(6.333)
    add_card(s3, Inches(6.2), top_pos, card_right_w, Inches(5.2), bg_color=RGBColor(255, 255, 255))
    s3.shapes.add_picture(img_1, Inches(6.8), top_pos + Inches(0.3), width=Inches(5.13))

# =========================================================
# SLIDE 4: PRATT PARSER FLOWCHART (FLOWCHART 2)
# =========================================================
s4 = prs.slides.add_slide(blank_layout)
set_slide_background(s4)
add_header(s4, "Pratt Parsing & Operator Precedence", "Parsing Flowchart")

add_card(s4, Inches(0.8), top_pos, left_card_w, Inches(5.2))
tb_s4 = s4.shapes.add_textbox(Inches(1.15), top_pos + Inches(0.35), left_card_w - Inches(0.7), Inches(4.5))
tf_s4 = tb_s4.text_frame
tf_s4.word_wrap = True
tf_s4.margin_left = tf_s4.margin_top = tf_s4.margin_right = tf_s4.margin_bottom = 0

p_s4_0 = tf_s4.paragraphs[0]
p_s4_0.text = "THE PRATT PRECEDENCE ALGORITHM:"
p_s4_0.font.name = FONT_HEADING
p_s4_0.font.size = Pt(13)
p_s4_0.font.bold = True
p_s4_0.font.color.rgb = COLOR_PURPLE
p_s4_0.space_after = Pt(16)

pratt_info = [
    ("Binding Powers", "Every operator has a numeric priority (e.g., '*' binds tighter than '+').", COLOR_WHITE),
    ("Solves Precedence in 1 Loop", "Eliminates 10+ layers of nested recursive descent function calls.", COLOR_CYAN),
    ("N-ary Syntax Tree (AST)", "Builds clean expression trees using C++ std::unique_ptr memory management.", COLOR_WHITE),
    ("Linear O(T) Speed", "Parses tokens in a single linear pass with zero backtracking.", COLOR_GREEN),
]

for title, desc, col in pratt_info:
    p_pt = tf_s4.add_paragraph()
    p_pt.text = "▶  " + title
    p_pt.font.name = FONT_HEADING
    p_pt.font.size = Pt(18)
    p_pt.font.bold = True
    p_pt.font.color.rgb = col
    p_pt.space_after = Pt(4)
    
    p_pd = tf_s4.add_paragraph()
    p_pd.text = desc
    p_pd.font.name = FONT_BODY
    p_pd.font.size = Pt(16)
    p_pd.font.color.rgb = COLOR_MUTED
    p_pd.space_after = Pt(14)

img_2 = "report_figures/images/Figure_2_2_Pratt_Parsing_Flowchart.png"
if os.path.exists(img_2):
    add_card(s4, Inches(6.2), top_pos, card_right_w, Inches(5.2), bg_color=RGBColor(255, 255, 255))
    s4.shapes.add_picture(img_2, Inches(6.6), top_pos + Inches(0.4), width=Inches(5.53))

# =========================================================
# SLIDE 5: VM FETCH-DECODE-EXECUTE (FLOWCHART 3)
# =========================================================
s5 = prs.slides.add_slide(blank_layout)
set_slide_background(s5)
add_header(s5, "Virtual Machine Execution Cycle", "VM Engine Flowchart")

add_card(s5, Inches(0.8), top_pos, left_card_w, Inches(5.2))
tb_s5 = s5.shapes.add_textbox(Inches(1.15), top_pos + Inches(0.35), left_card_w - Inches(0.7), Inches(4.5))
tf_s5 = tb_s5.text_frame
tf_s5.word_wrap = True
tf_s5.margin_left = tf_s5.margin_top = tf_s5.margin_right = tf_s5.margin_bottom = 0

p_s5_0 = tf_s5.paragraphs[0]
p_s5_0.text = "HOW THE VIRTUAL MACHINE RUNS:"
p_s5_0.font.name = FONT_HEADING
p_s5_0.font.size = Pt(13)
p_s5_0.font.bold = True
p_s5_0.font.color.rgb = COLOR_GREEN
p_s5_0.space_after = Pt(16)

vm_info = [
    ("Fetch Phase", "Reads the next 8-bit instruction opcode pointed to by the Instruction Pointer (IP).", COLOR_WHITE),
    ("Decode Phase", "Decodes opcode: LOAD_CONST, BINARY_ADD, STORE_FAST, JUMP_FALSE, etc.", COLOR_CYAN),
    ("Execute Phase", "Pushes/pops values on LIFO operand stack; updates variable slots directly.", COLOR_WHITE),
    ("Backpatched Jumps", "Executes 'if' branches and 'while' loops with instant direct address jumps.", COLOR_GREEN),
]

for title, desc, col in vm_info:
    p_vt = tf_s5.add_paragraph()
    p_vt.text = "▶  " + title
    p_vt.font.name = FONT_HEADING
    p_vt.font.size = Pt(18)
    p_vt.font.bold = True
    p_vt.font.color.rgb = col
    p_vt.space_after = Pt(4)
    
    p_vd = tf_s5.add_paragraph()
    p_vd.text = desc
    p_vd.font.name = FONT_BODY
    p_vd.font.size = Pt(16)
    p_vd.font.color.rgb = COLOR_MUTED
    p_vd.space_after = Pt(14)

img_3 = "report_figures/images/Figure_2_5_VM_Fetch_Decode_Execute_Flowchart.png"
if os.path.exists(img_3):
    add_card(s5, Inches(6.2), top_pos, card_right_w, Inches(5.2), bg_color=RGBColor(255, 255, 255))
    s5.shapes.add_picture(img_3, Inches(6.85), top_pos + Inches(0.3), width=Inches(5.03))

# =========================================================
# SLIDE 6: DUAL EXECUTION ENGINES COMPARISON
# =========================================================
s6 = prs.slides.add_slide(blank_layout)
set_slide_background(s6)
add_header(s6, "Dual Execution Engines: Head-to-Head", "Architecture Comparison")

col_w = Inches(5.6)
gap_col = Inches(0.533)
col1_x = Inches(0.8)
col2_x = col1_x + col_w + gap_col

# Card 1: Tree-Walk Interpreter
add_card(s6, col1_x, top_pos, col_w, Inches(5.2), border_color=COLOR_CYAN)
tb_c1 = s6.shapes.add_textbox(col1_x + Inches(0.4), top_pos + Inches(0.35), col_w - Inches(0.8), Inches(4.5))
tf_c1 = tb_c1.text_frame
tf_c1.word_wrap = True
tf_c1.margin_left = tf_c1.margin_top = tf_c1.margin_right = tf_c1.margin_bottom = 0

p_c1_b = tf_c1.paragraphs[0]
p_c1_b.text = "ENGINE 1  •  INTERPRETER"
p_c1_b.font.name = FONT_HEADING
p_c1_b.font.size = Pt(13)
p_c1_b.font.bold = True
p_c1_b.font.color.rgb = COLOR_CYAN
p_c1_b.space_after = Pt(8)

p_c1_t = tf_c1.add_paragraph()
p_c1_t.text = "Tree-Walk Interpreter"
p_c1_t.font.name = FONT_HEADING
p_c1_t.font.size = Pt(26)
p_c1_t.font.bold = True
p_c1_t.font.color.rgb = COLOR_WHITE
p_c1_t.space_after = Pt(22)

c1_points = [
    ("Direct Evaluation", "Traverses and evaluates AST nodes recursively via visitor pattern."),
    ("Dynamic Symbol Table", "Stores variable bindings in std::unordered_map with average O(1) lookup."),
    ("Zero Setup Overhead", "Executes scripts instantly without any prior compilation phase."),
    ("Best For", "Interactive REPL, fast prototyping, and quick one-off scripts.")
]
for lbl, desc in c1_points:
    p = tf_c1.add_paragraph()
    p.text = "●  " + lbl + ": " + desc
    p.font.name = FONT_BODY
    p.font.size = Pt(16)
    p.font.color.rgb = COLOR_WHITE
    p.space_after = Pt(14)

# Card 2: Bytecode Virtual Machine
add_card(s6, col2_x, top_pos, col_w, Inches(5.2), border_color=COLOR_PURPLE)
tb_c2 = s6.shapes.add_textbox(col2_x + Inches(0.4), top_pos + Inches(0.35), col_w - Inches(0.8), Inches(4.5))
tf_c2 = tb_c2.text_frame
tf_c2.word_wrap = True
tf_c2.margin_left = tf_c2.margin_top = tf_c2.margin_right = tf_c2.margin_bottom = 0

p_c2_b = tf_c2.paragraphs[0]
p_c2_b.text = "ENGINE 2  •  VIRTUAL MACHINE"
p_c2_b.font.name = FONT_HEADING
p_c2_b.font.size = Pt(13)
p_c2_b.font.bold = True
p_c2_b.font.color.rgb = COLOR_PURPLE
p_c2_b.space_after = Pt(8)

p_c2_t = tf_c2.add_paragraph()
p_c2_t.text = "Bytecode Virtual Machine"
p_c2_t.font.name = FONT_HEADING
p_c2_t.font.size = Pt(26)
p_c2_t.font.bold = True
p_c2_t.font.color.rgb = COLOR_WHITE
p_c2_t.space_after = Pt(22)

c2_points = [
    ("Compiled Bytecode", "Flattens the AST into linear 8-bit instruction sequences."),
    ("LIFO Stack Architecture", "Evaluates expressions using push/pop operations without registers."),
    ("Guaranteed O(1) Slots", "Resolves variable names at compile time to flat numeric array slots."),
    ("Best For", "High-throughput execution, repeated rule evaluation, and IoT production.")
]
for lbl, desc in c2_points:
    p = tf_c2.add_paragraph()
    p.text = "●  " + lbl + ": " + desc
    p.font.name = FONT_BODY
    p.font.size = Pt(16)
    p.font.color.rgb = COLOR_WHITE
    p.space_after = Pt(14)

# =========================================================
# SLIDE 7: CORE DATA STRUCTURES IN ACTION
# =========================================================
s7 = prs.slides.add_slide(blank_layout)
set_slide_background(s7)
add_header(s7, "Core Data Structures in Action", "DSA Lab Alignment")

grid_w = Inches(5.6)
grid_h = Inches(2.4)
row_gap = Inches(0.4)

dsa_cards = [
    ("N-ary Tree (AST)", "std::unique_ptr<ASTNode>", "Hierarchically represents expressions and statement blocks; encodes operator precedence cleanly.", COLOR_CYAN, col1_x, top_pos),
    ("LIFO Stack", "std::vector<Value>", "Evaluates postfix bytecode expressions without hardware CPU registers by pushing and popping values.", COLOR_PURPLE, col2_x, top_pos),
    ("Hash Table", "std::unordered_map<string, Value>", "Provides dynamic average O(1) variable resolution during recursive tree-walk evaluation.", COLOR_AMBER, col1_x, top_pos + grid_h + row_gap),
    ("Flat Dynamic Array", "std::vector<Instruction>", "Linear contiguous memory layout guaranteeing instant O(1) variable slot lookup and cache locality.", COLOR_GREEN, col2_x, top_pos + grid_h + row_gap)
]

for d_title, d_cpp, d_desc, d_col, dx, dy in dsa_cards:
    add_card(s7, dx, dy, grid_w, grid_h, border_color=d_col)
    tb_d = s7.shapes.add_textbox(dx + Inches(0.35), dy + Inches(0.25), grid_w - Inches(0.7), grid_h - Inches(0.5))
    tf_d = tb_d.text_frame
    tf_d.word_wrap = True
    tf_d.margin_left = tf_d.margin_top = tf_d.margin_right = tf_d.margin_bottom = 0
    
    p_t = tf_d.paragraphs[0]
    p_t.text = d_title + "  [" + d_cpp + "]"
    p_t.font.name = FONT_HEADING
    p_t.font.size = Pt(18)
    p_t.font.bold = True
    p_t.font.color.rgb = d_col
    p_t.space_after = Pt(8)
    
    p_d = tf_d.add_paragraph()
    p_d.text = d_desc
    p_d.font.name = FONT_BODY
    p_d.font.size = Pt(16)
    p_d.font.color.rgb = COLOR_WHITE

# =========================================================
# SLIDE 8: SCREENSHOT 1 - WEB PLAYGROUND & TOKENIZER
# =========================================================
s8 = prs.slides.add_slide(blank_layout)
set_slide_background(s8)
add_header(s8, "Interactive Web IDE & Token Playground", "Application Screenshot 1")

ss_left_w = Inches(4.5)
add_card(s8, Inches(0.8), top_pos, ss_left_w, Inches(5.2))
tb_ss1 = s8.shapes.add_textbox(Inches(1.15), top_pos + Inches(0.35), ss_left_w - Inches(0.7), Inches(4.5))
tf_ss1 = tb_ss1.text_frame
tf_ss1.word_wrap = True
tf_ss1.margin_left = tf_ss1.margin_top = tf_ss1.margin_right = tf_ss1.margin_bottom = 0

p_ss1_0 = tf_ss1.paragraphs[0]
p_ss1_0.text = "FRONTEND CAPABILITY:"
p_ss1_0.font.name = FONT_HEADING
p_ss1_0.font.size = Pt(13)
p_ss1_0.font.bold = True
p_ss1_0.font.color.rgb = COLOR_CYAN
p_ss1_0.space_after = Pt(16)

ss1_bullets = [
    ("Full In-Browser IDE", "Write, compile, and run MiniLang code directly in any browser."),
    ("Visual Token Stream", "Color-coded breakdown of Keywords, Operators, Numbers, and Identifiers."),
    ("Live Console Output", "Instant execution logs with accurate line-number error reporting.")
]
for title, desc in ss1_bullets:
    p = tf_ss1.add_paragraph()
    p.text = "▶  " + title
    p.font.name = FONT_HEADING
    p.font.size = Pt(18)
    p.font.bold = True
    p.font.color.rgb = COLOR_WHITE
    p.space_after = Pt(4)
    
    p_sub = tf_ss1.add_paragraph()
    p_sub.text = desc
    p_sub.font.name = FONT_BODY
    p_sub.font.size = Pt(15)
    p_sub.font.color.rgb = COLOR_MUTED
    p_sub.space_after = Pt(16)

img_ss1 = "report_figures/images/Figure_3_6_Tokens_Web_Playground.png"
if os.path.exists(img_ss1):
    card_img_w = Inches(7.033)
    add_card(s8, Inches(5.5), top_pos, card_img_w, Inches(5.2), bg_color=RGBColor(15, 23, 42))
    s8.shapes.add_picture(img_ss1, Inches(5.65), top_pos + Inches(0.5), width=Inches(6.73))

# =========================================================
# SLIDE 9: SCREENSHOT 2 - INTERACTIVE AST & VM DEBUGGER
# =========================================================
s9 = prs.slides.add_slide(blank_layout)
set_slide_background(s9)
add_header(s9, "Interactive AST Tree & VM Stack Debugger", "Application Screenshot 2")

add_card(s9, Inches(0.8), top_pos, ss_left_w, Inches(5.2))
tb_ss2 = s9.shapes.add_textbox(Inches(1.15), top_pos + Inches(0.35), ss_left_w - Inches(0.7), Inches(4.5))
tf_ss2 = tb_ss2.text_frame
tf_ss2.word_wrap = True
tf_ss2.margin_left = tf_ss2.margin_top = tf_ss2.margin_right = tf_ss2.margin_bottom = 0

p_ss2_0 = tf_ss2.paragraphs[0]
p_ss2_0.text = "DEEP COMPILER VISUALIZATION:"
p_ss2_0.font.name = FONT_HEADING
p_ss2_0.font.size = Pt(13)
p_ss2_0.font.bold = True
p_ss2_0.font.color.rgb = COLOR_PURPLE
p_ss2_0.space_after = Pt(16)

ss2_bullets = [
    ("Interactive AST Nodes", "Inspect syntax hierarchy visually; expand and collapse branches."),
    ("Live Bytecode Disassembly", "View compiled instructions (LOAD_CONST, STORE_FAST, JUMP)."),
    ("Steppable Stack Machine", "Step forward instruction by instruction to inspect operand stack in real time.")
]
for title, desc in ss2_bullets:
    p = tf_ss2.add_paragraph()
    p.text = "▶  " + title
    p.font.name = FONT_HEADING
    p.font.size = Pt(18)
    p.font.bold = True
    p.font.color.rgb = COLOR_WHITE
    p.space_after = Pt(4)
    
    p_sub = tf_ss2.add_paragraph()
    p_sub.text = desc
    p_sub.font.name = FONT_BODY
    p_sub.font.size = Pt(15)
    p_sub.font.color.rgb = COLOR_MUTED
    p_sub.space_after = Pt(16)

img_ss2 = "report_figures/images/Figure_3_7_Interactive_AST_Visualisation.png"
if os.path.exists(img_ss2):
    add_card(s9, Inches(5.5), top_pos, card_img_w, Inches(5.2), bg_color=RGBColor(15, 23, 42))
    s9.shapes.add_picture(img_ss2, Inches(5.65), top_pos + Inches(0.5), width=Inches(6.73))

# =========================================================
# SLIDE 10: SUMMARY & CONCLUSION
# =========================================================
s10 = prs.slides.add_slide(blank_layout)
set_slide_background(s10)
add_header(s10, "Summary & Key Achievements", "Conclusion")

add_card(s10, Inches(0.8), top_pos, Inches(11.733), Inches(5.2))
tb_s10 = s10.shapes.add_textbox(Inches(1.2), top_pos + Inches(0.35), Inches(11.0), Inches(4.5))
tf_s10 = tb_s10.text_frame
tf_s10.word_wrap = True
tf_s10.margin_left = tf_s10.margin_top = tf_s10.margin_right = tf_s10.margin_bottom = 0

p_s10_0 = tf_s10.paragraphs[0]
p_s10_0.text = "PROJECT HIGHLIGHTS:"
p_s10_0.font.name = FONT_HEADING
p_s10_0.font.size = Pt(14)
p_s10_0.font.bold = True
p_s10_0.font.color.rgb = COLOR_CYAN
p_s10_0.space_after = Pt(18)

summary_points = [
    ("100% Handcrafted Pipeline", "Built from ground zero in C++17 with zero third-party libraries.", COLOR_WHITE),
    ("Dual-Engine Equivalence", "Guaranteed 100% deterministic parity between Tree-Walk and Bytecode VM.", COLOR_GREEN),
    ("Mastery of Core Data Structures", "Real-world engineering of N-ary Trees, Stacks, Hash Tables, and Flat Arrays.", COLOR_AMBER),
    ("End-to-End Educational Tooling", "Equipped with interactive web visualizer, step-debugger, and complete viva docs.", COLOR_CYAN)
]

for title, desc, col in summary_points:
    p = tf_s10.add_paragraph()
    p.text = "✓  " + title + " — " + desc
    p.font.name = FONT_BODY
    p.font.size = Pt(19)
    p.font.bold = True
    p.font.color.rgb = col
    p.space_after = Pt(16)

# Closing Callout
p_bye = tf_s10.add_paragraph()
p_bye.text = "Thank You!  •  Ready for Viva & Q&A"
p_bye.font.name = FONT_HEADING
p_bye.font.size = Pt(24)
p_bye.font.bold = True
p_bye.font.color.rgb = COLOR_CYAN
p_bye.space_after = Pt(4)

prs.save("MiniLang_Presentation.pptx")
print("MiniLang_Presentation.pptx regenerated successfully!")
