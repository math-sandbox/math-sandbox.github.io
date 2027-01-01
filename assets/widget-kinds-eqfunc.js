(function (root) {
"use strict";
var E = root.msExact;
if (!E && typeof require === "function") E = require("./widget-exact.js");
var ML = root.msMathLayout;
if (!ML && typeof require === "function") ML = require("./ms-mathlayout.js");

function formatSf3(x) {
  if (!isFinite(x)) return "";
  if (x === 0) return "0";
  var neg = x < 0, s = Math.abs(x).toPrecision(3);
  return (neg ? "-" : "") + s;
}
function parseIntStrict(s) {
  var t = String(s == null ? "" : s).trim();
  if (!t) return null;
  if (!/^[+-]?\d+$/.test(t)) return null;
  return parseInt(t, 10);
}
function gcdI(a, b) {
  a = Math.abs(a | 0); b = Math.abs(b | 0);
  while (b) { var t = a % b; a = b; b = t; }
  return a || 1;
}
function fracTex(n, d) {
  if (!d) return "";
  if (d < 0) { n = -n; d = -d; }
  var g = gcdI(n, d);
  n /= g; d /= g;
  if (d === 1) return String(n);
  if (n < 0) return "-\\dfrac{" + (-n) + "}{" + d + "}";
  return "\\dfrac{" + n + "}{" + d + "}";
}
function brNeg(n) {
  if (n < 0) return "\\left(" + n + "\\right)";
  return String(n);
}
function plusTerm(n) {
  if (n === 0) return "";
  if (n > 0) return "+" + n;
  return "-" + (-n);
}
function minusB(name, b) {
  if (b === 0) return name;
  if (b > 0) return name + "-" + b;
  return name + "+" + (-b);
}
function linTex(a, b, x) {
  x = x || "x";
  var t;
  if (a === 0) return String(b);
  if (a === 1) t = x;
  else if (a === -1) t = "-" + x;
  else t = a + x;
  if (b === 0) return t;
  return t + plusTerm(b);
}
function timesSum(a, k, b) {
  var s = brNeg(a) + "\\times" + brNeg(k);
  if (b !== 0) s += plusTerm(b);
  return s;
}
function applyLin(a, inner, b) {
  var inn = "\\left(" + inner + "\\right)", head;
  if (a === 1) head = inn;
  else if (a === -1) head = "-" + inn;
  else if (a < 0) head = "\\left(" + a + "\\right)\\times" + inn;
  else head = a + "\\times" + inn;
  return b === 0 ? head : head + plusTerm(b);
}
function invNum(a, b, k) {
  return (k - b) / a;
}
function invLin(name, a, b) {
  if (a === 1) return minusB(name, b);
  if (a === -1) return b === 0 ? "-" + name : b + "-" + name;
  if (a < 0) return "\\dfrac{" + (b === 0 ? "-" + name : b + "-" + name) + "}{" + (-a) + "}";
  return "\\dfrac{" + minusB(name, b) + "}{" + a + "}";
}

function liveSolve(spec) {
  var family = spec.family || "composite";
  var chip = spec.chip || (family === "inverse" ? "invx" : "fgk");
  var a = parseIntStrict(spec.a), b = parseIntStrict(spec.b);
  var c = parseIntStrict(spec.c), d = parseIntStrict(spec.d), k = parseIntStrict(spec.k);
  var needK = chip === "fgk" || chip === "gfk" || chip === "invk";
  var emptyA = String(spec.a == null ? "" : spec.a).trim() === "";
  var emptyB = String(spec.b == null ? "" : spec.b).trim() === "";
  var emptyC = String(spec.c == null ? "" : spec.c).trim() === "";
  var emptyD = String(spec.d == null ? "" : spec.d).trim() === "";
  var emptyK = String(spec.k == null ? "" : spec.k).trim() === "";
  if (family === "composite") {
    if (emptyA || emptyB || emptyC || emptyD || a == null || b == null || c == null || d == null) {
      return { error: "Enter integer coefficients.", method: [], answer: "" };
    }
    if (needK && (emptyK || k == null)) return { error: "Enter an integer for k.", method: [], answer: "" };
  } else {
    if (emptyA || emptyB || a == null || b == null) return { error: "Enter integer coefficients.", method: [], answer: "" };
    if (a === 0) return { error: "a cannot be 0 for an inverse function.", method: [], answer: "" };
    if (needK && (emptyK || k == null)) return { error: "Enter an integer for k.", method: [], answer: "" };
  }
  var method = [], answer = "", value = null, ac, adb, gk, fk, out, num, invX, red, ax;
  if (family === "composite") {
    if (chip === "fgk") {
      gk = c * k + d;
      out = a * gk + b;
      method.push("\\text{g(" + k + ")=}" + timesSum(c, k, d) + "=" + gk);
      method.push("\\text{f(" + gk + ")=}" + timesSum(a, gk, b) + "=" + out);
      method.push("\\text{fg(" + k + ")=}" + out);
      answer = String(out); value = out;
    } else if (chip === "gfk") {
      fk = a * k + b;
      out = c * fk + d;
      method.push("\\text{f(" + k + ")=}" + timesSum(a, k, b) + "=" + fk);
      method.push("\\text{g(" + fk + ")=}" + timesSum(c, fk, d) + "=" + out);
      method.push("\\text{gf(" + k + ")=}" + out);
      answer = String(out); value = out;
    } else if (chip === "gfx") {
      ac = c * a; adb = c * b + d;
      method.push("\\text{gf(x)=}" + applyLin(c, linTex(a, b), d));
      method.push("=" + linTex(ac, c * b) + plusTerm(d));
      method.push("=" + linTex(ac, adb));
      answer = linTex(ac, adb);
    } else {
      ac = a * c; adb = a * d + b;
      method.push("\\text{fg(x)=}" + applyLin(a, linTex(c, d), b));
      method.push("=" + linTex(ac, a * d) + plusTerm(b));
      method.push("=" + linTex(ac, adb));
      answer = linTex(ac, adb);
    }
    return { error: "", method: method, answer: answer, value: value, ac: ac, adb: adb, family: family, chip: chip };
  }
  ax = a === 1 ? "x" : a === -1 ? "-x" : a + "x";
  method.push("y=" + linTex(a, b));
  method.push(minusB("y", b) + "=" + ax);
  invX = invLin("x", a, b);
  method.push("x=" + invLin("y", a, b));
  method.push("\\text{f}^{-1}\\text{(x)=}" + invX);
  if (chip === "invk") {
    num = k - b;
    if (a === 1 || a === -1) {
      method.push("\\text{f}^{-1}\\text{(" + k + ")=}" + invLin(brNeg(k), a, b));
      red = String(a === 1 ? num : b - k);
      method.push("=" + red);
    } else {
      var den = a < 0 ? -a : a, nShow = a < 0 ? b - k : num;
      method.push("\\text{f}^{-1}\\text{(" + k + ")=}" + invLin(brNeg(k), a, b));
      method.push("=\\dfrac{" + nShow + "}{" + den + "}");
      red = fracTex(num, a);
      if (red !== "\\dfrac{" + nShow + "}{" + den + "}") method.push("=" + red);
    }
    value = invNum(a, b, k);
    answer = red;
  } else {
    answer = invX;
  }
  return { error: "", method: method, answer: answer, value: value, inv: invX, family: family, chip: chip };
}

function solve(spec) {
  spec = spec || {};
  if (spec.method && spec.method.length && spec.live !== true) {
    return { error: "", method: spec.method.slice(), answer: spec.answer || "", verbatim: true, family: spec.family || "", chip: spec.chip || "" };
  }
  return liveSolve(spec);
}
function pageFinal(p) {
  if (!p) return "";
  if (p.final) return p.final;
  var lines = p.method || [], i;
  for (i = lines.length - 1; i >= 0; i--) if (/^Answer:/.test(lines[i])) return lines[i];
  return p.answer ? "Answer: " + p.answer : "";
}

var T = {
  s1we1: "An adult ticket costs $5 more than a child ticket. Two adult tickets and three child tickets cost $45. Find the cost of a child ticket.",
  s1we2: "A cyclist rides 30 km at \\(x\\) km/h and then 30 km at \\((x+5)\\) km/h. The second ride takes 1 hour less. Find \\(x\\).",
  s1fm22: "Mrs Kohli buys a jacket, 2 shirts and a hat. The jacket costs $\\(x\\). The shirts each cost $24 less than the jacket and the hat costs $16 less than the jacket. Mrs Kohli spends exactly $100. Write down an equation in terms of \\(x\\). Solve this equation to find the cost of the jacket. [3]",
  s1mj25: "One day, Anya runs 12 km at a speed of \\(x\\) km/h. The next day she walks 10 km at a speed of \\((x-4)\\) km/h. (a) Write down an expression, in terms of \\(x\\), for the time she spends running. [1] (b) Write down an expression, in terms of \\(x\\), for the time she spends walking. [1] (c) The time Anya spends walking is 1 hour more than the time she spends running. Write an equation in terms of \\(x\\) and show that it simplifies to \\(x^2-2x-48=0\\). [4] (d) Use factorisation to solve the equation \\(x^2-2x-48=0\\). [3] (e) Find the time Anya spends running. [1]",
  s1qc1: "The length of a rectangle is 5 cm more than its width \\(x\\) cm. The perimeter is 38 cm. Find \\(x\\).",
  s1qc2: "The sum of three consecutive integers is 51. Find the smallest.",
  s1qc3: "The angles of a triangle are \\(x^\\circ\\), \\((x+60)^\\circ\\) and \\(2x^\\circ\\). Find \\(x\\).",
  s2we1: "Make \\(r\\) the subject of \\(A=\\pi r^2\\), and find \\(r\\) when \\(A=50\\).",
  s2we2: "Make \\(x\\) the subject of \\(y=\\dfrac{x+4}{x-1}\\).",
  s2mj16: "Make \\(p\\) the subject of the formula. \\[rp+5=3p+8r\\] [3]",
  s2on18: "Make \\(m\\) the subject of the formula. \\[x=\\frac{3m}{2-m}\\] [4]",
  s2qc1: "Make \\(t\\) the subject of \\(v=u+at\\). Find \\(t\\) when \\(v=23\\), \\(u=5\\) and \\(a=3\\).",
  s2qc2: "Make \\(h\\) the subject of \\(A=\\dfrac{1}{2}(a+b)h\\). Find \\(h\\) when \\(A=42\\), \\(a=5\\) and \\(b=9\\).",
  s2qc3: "Make \\(p\\) the subject of \\(rp+5=3p+8r\\). Find \\(p\\) when \\(r=5\\).",
  s3we1: "\\(f(x)=x^2\\) and \\(g(x)=x-4\\). Find (a) \\(fg(1)\\) and (b) \\(gf(x)\\).",
  s3we2: "\\(h(x)=\\dfrac{x+1}{5}\\). Find \\(h^{-1}(x)\\) and \\(h^{-1}(4)\\).",
  s3mj17: "\\(f(x)=3+4x\\qquad g(x)=6x+7\\) Find, in its simplest form, (a) \\(f(3x)\\), [1] (b) \\(fg(x)\\). [2]",
  s3on19: "\\(f(x)=3x-5\\qquad g(x)=2^x\\) (a) Find \\(fg(3)\\). [2] (b) Find \\(f^{-1}(x)\\). [2]",
  s3qc1: "\\(f(x)=3x+4\\) and \\(g(x)=2x+1\\). Find \\(fg(3)\\).",
  s3qc2: "\\(f(x)=4x+3\\). Find \\(f^{-1}(23)\\).",
  s3qc3: "\\(f(x)=2x+3\\) and \\(g(x)=3x+1\\). Solve \\(fg(x)=29\\)."
};
var M = {
  s1we1: [
    "Let a child ticket cost $\\(c\\). An adult ticket costs $\\((c+5)\\).",
    "\\(2(c+5)+3c=45\\), so \\(5c+10=45\\)",
    "\\(5c=35\\), so \\(c=7\\)",
    "Answer: $7"
  ],
  s1we2: [
    "\\(\\dfrac{30}{x}-\\dfrac{30}{x+5}=1\\)",
    "Multiply by \\(x(x+5)\\): \\(30(x+5)-30x=x(x+5)\\), so \\(x^2+5x-150=0\\)",
    "\\((x+15)(x-10)=0\\), and a speed cannot be negative, so \\(x=10\\).",
    "Answer: \\(x=10\\)"
  ],
  s1fm22: [
    "\\(x+2(x-24)+x-16=100\\)",
    "\\(4x-64=100\\), so \\(4x=164\\)",
    "Jacket costs $41."
  ],
  s1mj25: [
    "(a) \\(\\dfrac{12}{x}\\)",
    "(b) \\(\\dfrac{10}{x-4}\\)",
    "(c) \\(\\dfrac{10}{x-4}-\\dfrac{12}{x}=1\\)",
    "(c) \\(10x-12(x-4)=x(x-4)\\), so \\(10x-12x+48=x^2-4x\\)",
    "(c) Leading to \\(0=x^2-2x-48\\)",
    "(d) \\((x+6)(x-8)=0\\)",
    "(d) \\(x=-6\\) or \\(x=8\\)",
    "(e) \\(\\dfrac{12}{8}=1.5\\) h"
  ],
  s1qc1: [
    "\\(2x+2(x+5)=38\\)",
    "\\(4x+10=38\\), so \\(4x=28\\).",
    "Answer: \\(x=7\\)"
  ],
  s1qc2: [
    "\\(n+(n+1)+(n+2)=51\\)",
    "\\(3n+3=51\\), so \\(3n=48\\).",
    "Answer: \\(16\\)"
  ],
  s1qc3: [
    "\\(4x+60=180\\)",
    "\\(4x=120\\)",
    "Answer: \\(x=30\\)"
  ],
  s2we1: [
    "Divide by \\(\\pi\\): \\(r^2=\\dfrac{A}{\\pi}\\)",
    "\\(r=\\sqrt{\\dfrac{A}{\\pi}}\\)",
    "\\(r=\\sqrt{\\dfrac{50}{\\pi}}=3.99\\) (3 s.f.)",
    "Answer: \\(r=\\sqrt{\\dfrac{A}{\\pi}}\\), \\(3.99\\)"
  ],
  s2we2: [
    "\\(y(x-1)=x+4\\), so \\(xy-y=x+4\\)",
    "\\(xy-x=y+4\\)",
    "\\(x(y-1)=y+4\\)",
    "\\(x=\\dfrac{y+4}{y-1}\\)",
    "Answer: \\(x=\\dfrac{y+4}{y-1}\\)"
  ],
  s2mj16: [
    "\\(rp-3p=8r-5\\)",
    "\\(p(r-3)=8r-5\\)",
    "\\(p=\\dfrac{8r-5}{r-3}\\)"
  ],
  s2on18: [
    "\\(x(2-m)=3m\\), so \\(2x-xm=3m\\)",
    "\\(2x=3m+xm\\)",
    "\\(2x=m(3+x)\\)",
    "\\(m=\\dfrac{2x}{3+x}\\)"
  ],
  s2qc1: [
    "\\(t=\\dfrac{v-u}{a}\\)",
    "\\(t=\\dfrac{18}{3}\\)",
    "Answer: \\(t=6\\)"
  ],
  s2qc2: [
    "\\(h=\\dfrac{2A}{a+b}\\)",
    "\\(h=\\dfrac{84}{14}\\)",
    "Answer: \\(h=6\\)"
  ],
  s2qc3: [
    "\\(p(r-3)=8r-5\\), so \\(p=\\dfrac{8r-5}{r-3}\\)",
    "\\(p=\\dfrac{35}{2}\\)",
    "Answer: \\(p=17.5\\)"
  ],
  s3we1: [
    "(a) \\(g(1)=-3\\), so \\(fg(1)=(-3)^2=9\\)",
    "(b) \\(gf(x)=g(x^2)=x^2-4\\)",
    "Answer: (a) \\(9\\) (b) \\(x^2-4\\)"
  ],
  s3we2: [
    "\\(y=\\dfrac{x+1}{5}\\), so \\(5y=x+1\\) and \\(x=5y-1\\)",
    "\\(h^{-1}(x)=5x-1\\)",
    "\\(h^{-1}(4)=19\\)",
    "Answer: \\(h^{-1}(x)=5x-1\\), \\(19\\)"
  ],
  s3mj17: [
    "(a) \\(f(3x)=3+12x\\)",
    "(b) \\(fg(x)=3+4(6x+7)\\)",
    "(b) \\(=24x+31\\)"
  ],
  s3on19: [
    "(a) \\(g(3)=2^3=8\\), \\(f(8)=3\\times8-5\\)",
    "(a) \\(fg(3)=19\\)",
    "(b) \\(y=3x-5\\), so \\(y+5=3x\\) (or swap: \\(x=3y-5\\))",
    "(b) \\(f^{-1}(x)=\\dfrac{x+5}{3}\\)"
  ],
  s3qc1: [
    "\\(g(3)=7\\)",
    "\\(f(7)=21+4\\)",
    "Answer: \\(25\\)"
  ],
  s3qc2: [
    "\\(f^{-1}(x)=\\dfrac{x-3}{4}\\)",
    "\\(f^{-1}(23)=\\dfrac{20}{4}\\)",
    "Answer: \\(5\\)"
  ],
  s3qc3: [
    "\\(fg(x)=2(3x+1)+3=6x+5\\)",
    "\\(6x+5=29\\), so \\(6x=24\\).",
    "Answer: \\(x=4\\)"
  ]
};

var SETUP = [
  { id: "we1", tab: "setup", label: "Worked example 1", src: "IGCSE-22.1 Worked example 1", text: T.s1we1, readonly: true, method: M.s1we1, answer: "$7" },
  { id: "we2", tab: "setup", label: "Worked example 2", src: "IGCSE-22.1 Worked example 2", text: T.s1we2, readonly: true, method: M.s1we2, answer: "x=10" },
  { id: "fm22", tab: "setup", label: "Past paper FM22", src: "Past paper 0580/22/F/M/22 Q18", text: T.s1fm22, readonly: true, method: M.s1fm22, answer: "$41", final: "Jacket costs $41." },
  { id: "mj25", tab: "setup", label: "Past paper MJ25", src: "Past paper 0580/21/M/J/25 Q18", text: T.s1mj25, readonly: true, method: M.s1mj25, answer: "1.5 h", final: "(a) \\(\\dfrac{12}{x}\\) (b) \\(\\dfrac{10}{x-4}\\) (c) \\(\\dfrac{10}{x-4}-\\dfrac{12}{x}=1\\) (d) \\(x=-6\\) or \\(x=8\\) (e) \\(\\dfrac{12}{8}=1.5\\) h" },
  { id: "qc1", tab: "setup", label: "Quick check 1", src: "IGCSE-22.1 Quick check 1", text: T.s1qc1, readonly: true, method: M.s1qc1, answer: "x=7", x: 7, a: 5 },
  { id: "qc2", tab: "setup", label: "Quick check 2", src: "IGCSE-22.1 Quick check 2", text: T.s1qc2, readonly: true, method: M.s1qc2, answer: "16", n: 16 },
  { id: "qc3", tab: "setup", label: "Quick check 3", src: "IGCSE-22.1 Quick check 3", text: T.s1qc3, readonly: true, method: M.s1qc3, answer: "x=30", x: 30 }
];
var REARR = [
  { id: "we1", tab: "rearrange", label: "Worked example 1", src: "IGCSE-22.2 Worked example 1", text: T.s2we1, readonly: true, method: M.s2we1, answer: "3.99" },
  { id: "we2", tab: "rearrange", label: "Worked example 2", src: "IGCSE-22.2 Worked example 2", text: T.s2we2, readonly: true, method: M.s2we2, answer: "x=\\dfrac{y+4}{y-1}" },
  { id: "mj16", tab: "rearrange", label: "Past paper MJ16", src: "Past paper 0580/22/M/J/16 Q10", text: T.s2mj16, readonly: true, method: M.s2mj16, answer: "p=\\dfrac{8r-5}{r-3}", final: "p=\\dfrac{8r-5}{r-3}" },
  { id: "on18", tab: "rearrange", label: "Past paper ON18", src: "Past paper 0580/22/O/N/18 Q20", text: T.s2on18, readonly: true, method: M.s2on18, answer: "m=\\dfrac{2x}{3+x}", final: "m=\\dfrac{2x}{3+x}" },
  { id: "qc1", tab: "rearrange", label: "Quick check 1", src: "IGCSE-22.2 Quick check 1", text: T.s2qc1, readonly: true, method: M.s2qc1, answer: "t=6", u: 5, a: 3, t: 6 },
  { id: "qc2", tab: "rearrange", label: "Quick check 2", src: "IGCSE-22.2 Quick check 2", text: T.s2qc2, readonly: true, method: M.s2qc2, answer: "h=6", a: 5, b: 9, h: 6 },
  { id: "qc3", tab: "rearrange", label: "Quick check 3", src: "IGCSE-22.2 Quick check 3", text: T.s2qc3, readonly: true, method: M.s2qc3, answer: "p=17.5", a: 5, b: 3, c: 8, j: 2 }
];
var FUN = [
  { id: "we1", tab: "functions", label: "Worked example 1", src: "IGCSE-22.3 Worked example 1", text: T.s3we1, readonly: true, family: "composite", chip: "fgk", a: "", b: "", c: "1", d: "-4", k: "1", special: "sq", method: M.s3we1, answer: "9" },
  { id: "we2", tab: "functions", label: "Worked example 2", src: "IGCSE-22.3 Worked example 2", text: T.s3we2, readonly: true, family: "inverse", chip: "invk", a: "", b: "", c: "", d: "", k: "4", special: "hfrac", method: M.s3we2, answer: "19" },
  { id: "mj17", tab: "functions", label: "Past paper MJ17", src: "Past paper 0580/23/M/J/17 Q12", text: T.s3mj17, readonly: false, family: "composite", chip: "fgx", a: "4", b: "3", c: "6", d: "7", k: "", method: M.s3mj17, answer: "24x+31", final: "Answer: (a) \\(3+12x\\) (b) \\(24x+31\\)" },
  { id: "on19", tab: "functions", label: "Past paper ON19", src: "Past paper 0580/21/O/N/19 Q24", text: T.s3on19, readonly: true, family: "composite", chip: "fgk", a: "3", b: "-5", c: "", d: "", k: "3", special: "exp", method: M.s3on19, answer: "19", final: "Answer: (a) \\(19\\) (b) \\(f^{-1}(x)=\\dfrac{x+5}{3}\\)" },
  { id: "qc1", tab: "functions", label: "Quick check 1", src: "IGCSE-22.3 Quick check 1", text: T.s3qc1, readonly: false, family: "composite", chip: "fgk", a: "3", b: "4", c: "2", d: "1", k: "3", method: M.s3qc1, answer: "25" },
  { id: "qc2", tab: "functions", label: "Quick check 2", src: "IGCSE-22.3 Quick check 2", text: T.s3qc2, readonly: false, family: "inverse", chip: "invk", a: "4", b: "3", c: "", d: "", k: "23", method: M.s3qc2, answer: "5" },
  { id: "qc3", tab: "functions", label: "Quick check 3", src: "IGCSE-22.3 Quick check 3", text: T.s3qc3, readonly: true, family: "composite", chip: "fgx", a: "2", b: "3", c: "3", d: "1", k: "", s: 4, method: M.s3qc3, answer: "x=4" }
];
var PRESETS = { setup: SETUP, rearrange: REARR, functions: FUN };
var SHOW = {
  "IGCSE-22.1-QC1-gen": Object.assign({}, SETUP[4], { x: 7, a: 5 }),
  "IGCSE-22.1-QC2-gen": Object.assign({}, SETUP[5], { n: 16 }),
  "IGCSE-22.1-QC3-gen": Object.assign({}, SETUP[6], { x: 30 }),
  "IGCSE-22.1-PP-0580-22-FM22-Q18": SETUP[2],
  "IGCSE-22.1-PP-0580-21-MJ25-Q18": SETUP[3],
  "IGCSE-22.2-QC1-gen": Object.assign({}, REARR[4], { u: 5, a: 3, t: 6 }),
  "IGCSE-22.2-QC2-gen": Object.assign({}, REARR[5], { a: 5, b: 9, h: 6 }),
  "IGCSE-22.2-QC3-gen": Object.assign({}, REARR[6], { a: 5, b: 3, c: 8, j: 2 }),
  "IGCSE-22.2-PP-0580-22-MJ16-Q10": REARR[2],
  "IGCSE-22.2-PP-0580-22-ON18-Q20": REARR[3],
  "IGCSE-22.3-QC1-gen": Object.assign({}, FUN[4], { a: 3, b: 4, c: 2, d: 1, k: 3 }),
  "IGCSE-22.3-QC2-gen": Object.assign({}, FUN[5], { a: 4, b: 3, k: 23 }),
  "IGCSE-22.3-QC3-gen": Object.assign({}, FUN[6], { a: 2, b: 3, c: 3, d: 1, s: 4 }),
  "IGCSE-22.3-PP-0580-23-MJ17-Q12": FUN[2],
  "IGCSE-22.3-PP-0580-21-ON19-Q24": FUN[3]
};
var QUESTIONS = {
  "IGCSE-22.1": ["IGCSE-22.1-QC1-gen", "IGCSE-22.1-QC2-gen", "IGCSE-22.1-QC3-gen", "IGCSE-22.1-PP-0580-22-FM22-Q18", "IGCSE-22.1-PP-0580-21-MJ25-Q18"],
  "IGCSE-22.2": ["IGCSE-22.2-QC1-gen", "IGCSE-22.2-QC2-gen", "IGCSE-22.2-QC3-gen", "IGCSE-22.2-PP-0580-22-MJ16-Q10", "IGCSE-22.2-PP-0580-22-ON18-Q20"],
  "IGCSE-22.3": ["IGCSE-22.3-QC1-gen", "IGCSE-22.3-QC2-gen", "IGCSE-22.3-QC3-gen", "IGCSE-22.3-PP-0580-23-MJ17-Q12", "IGCSE-22.3-PP-0580-21-ON19-Q24"]
};

var api = {
  solve: solve, liveSolve: liveSolve, formatSf3: formatSf3, parseIntStrict: parseIntStrict,
  linTex: linTex, fracTex: fracTex, brNeg: brNeg, plusTerm: plusTerm, minusB: minusB,
  timesSum: timesSum, applyLin: applyLin, invNum: invNum, gcdI: gcdI,
  presets: PRESETS, show: SHOW, questions: QUESTIONS, txt: T, methods: M, pageFinal: pageFinal, invLin: invLin
};
root.msEqFunc = api;
if (typeof module !== "undefined" && module.exports) module.exports = api;
if (!root.document) return;

function el(tag, cls, text) {
  var n = root.document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}
function btn(text, fn, label) {
  var b = el("button", "", text);
  b.type = "button";
  if (label) b.setAttribute("aria-label", label);
  if (fn) b.addEventListener("click", fn);
  return b;
}
function jax(node) {
  var p = root.msTypeset ? root.msTypeset([node]) : (root.MathJax && root.MathJax.typesetPromise ? root.MathJax.typesetPromise([node]) : null);
  function go() { fitMath(node.closest ? (node.closest("[data-widget]") || node) : node); }
  if (p && p.then) p.then(go, go);
  else go();
}
function typesetNode(node) {
  var p = root.msTypeset ? root.msTypeset([node]) : (root.MathJax && root.MathJax.typesetPromise ? root.MathJax.typesetPromise([node]) : null);
  if (p && p.then) return p;
  return Promise.resolve();
}
function efRender(d, row) {
  var s = String(row || "");
  if (/\\\(|\\\[|\$/.test(s) || /cannot|Enter |Leading to|Jacket costs|Multiply by|Divide by|or swap/.test(s)) d.textContent = s;
  else if (/\\|=|\^|\{/.test(s)) d.textContent = /^Answer:/.test(s) ? "\\(\\text{Answer: }" + s.replace(/^Answer:\s*/, "") + "\\)" : "\\(" + s + "\\)";
  else d.textContent = s;
}
function efOpts() {
  return {
    lineClass: "ms-ml-line",
    genKey: "_gen",
    trackLaying: true,
    trackSrc: true,
    markLaid: true,
    overflow: "line",
    includeOffset: true,
    allowMixed: true,
    split: { extra: "display", seps2: "+-\u2212" },
    renderRow: efRender,
    typeset: typesetNode,
    fit: { steps: ["9", "8", "7", "6", "5", "4"], measure: "natural", contentRoom: true, includeOffset: true }
  };
}
function layoutBox(box, sources) {
  return ML.layout(box, sources, efOpts());
}
function fitMath(node) {
  ML.fitMath(node, { steps: ["9", "8", "7", "6", "5", "4"], measure: "natural", contentRoom: true, includeOffset: true });
}
function sectionId(node) {
  var n = node.closest("[data-section]") || node.closest("[data-sec]");
  return n ? (n.getAttribute("data-section") || n.getAttribute("data-sec") || "") : "";
}
function setIfFree(inp, v) {
  if (root.document.activeElement !== inp) inp.value = v == null ? "" : String(v);
}
function textField(lab, aria, onIn) {
  var wrap = el("label", "ms-ef-field");
  wrap.appendChild(el("span", "ms-ef-flab", lab));
  var inp = root.document.createElement("input");
  inp.type = "text";
  inp.inputMode = "numeric";
  inp.autocomplete = "off";
  inp.setAttribute("aria-label", aria);
  inp.addEventListener("input", function () { onIn(inp); });
  wrap.appendChild(inp);
  wrap._inp = inp;
  return wrap;
}
function blankMeta() {
  return { src: "", srcKey: "", quote: "", example: null, edited: false };
}
function defaultBag(tab) {
  var p = PRESETS[tab][0];
  return {
    family: p.family || "composite",
    chip: p.chip || "fgk",
    a: p.a == null ? "" : String(p.a),
    b: p.b == null ? "" : String(p.b),
    c: p.c == null ? "" : String(p.c),
    d: p.d == null ? "" : String(p.d),
    k: p.k == null ? "" : String(p.k),
    special: p.special || "",
    readonly: !!p.readonly
  };
}
function nodeBox(title, body) {
  var n = el("div", "ms-ef-box");
  n.appendChild(el("span", "ms-ef-bt", title));
  var bb = el("span", "ms-ef-bb", "");
  var s = String(body == null ? "" : body);
  if (s && !/\\\(|\\\[|\$/.test(s) && /\\dfrac|\\frac|\\times|\\left|\\text|[=^_{}]/.test(s)) bb.textContent = "\\(" + s + "\\)";
  else bb.textContent = s;
  n.appendChild(bb);
  return n;
}
function arrow() { return el("span", "ms-ef-arrow", "\u2192"); }

function mount(host) {
  var sec = sectionId(host) || "IGCSE-22.1";
  var startTab = sec === "IGCSE-22.2" ? "rearrange" : sec === "IGCSE-22.3" ? "functions" : "setup";
  var state = {
    tab: startTab,
    setup: defaultBag("setup"),
    rearrange: defaultBag("rearrange"),
    functions: defaultBag("functions"),
    setupMeta: blankMeta(),
    rearrangeMeta: blankMeta(),
    functionsMeta: blankMeta()
  };
  host.classList.add("ms-ch6");
  host.tabIndex = 0;
  var head = el("p", "ms-ch6-h", "Equations, formulae and functions");
  var tabs = el("div", "ms-ch6-seg");
  tabs.setAttribute("role", "group");
  tabs.setAttribute("aria-label", "Tab");
  function bag() { return state[state.tab]; }
  function metaNow() { return state.tab === "setup" ? state.setupMeta : state.tab === "rearrange" ? state.rearrangeMeta : state.functionsMeta; }
  function switchTab(t) { state.tab = t; render(); }
  var tabSetup = btn("Setting up equations", function () { switchTab("setup"); }, "Setting up equations");
  var tabRearr = btn("Rearranging formulae", function () { switchTab("rearrange"); }, "Rearranging formulae");
  var tabFun = btn("Functions", function () { switchTab("functions"); }, "Functions");
  tabs.appendChild(tabSetup); tabs.appendChild(tabRearr); tabs.appendChild(tabFun);
  var pres = el("div", "ms-ef-pres");
  pres.setAttribute("role", "group");
  pres.setAttribute("aria-label", "Examples");
  var allPre = SETUP.concat(REARR, FUN);
  var preBtns = allPre.map(function (p) {
    var b = btn("", function () { apply(p, false); }, p.label);
    b.className = "ms-ef-pre";
    b.setAttribute("data-tab", p.tab);
    b.setAttribute("data-id", p.id);
    b.setAttribute("aria-label", p.label);
    b.appendChild(el("span", "ms-ef-pname", p.label));
    b.appendChild(el("span", "ms-ef-psrc", "Source: " + p.src));
    pres.appendChild(b);
    return b;
  });
  var editedLab = el("span", "ms-ef-edited", "edited");
  var reset = btn("Reset to example", function () { var m = metaNow(); if (m.example) apply(m.example, false); }, "Reset to example");
  reset.className = "ms-ef-reset";
  var src = el("p", "ms-ef-src", "");
  var err = el("p", "ms-ch6-err", "");
  var fam = el("div", "ms-ef-chips");
  fam.setAttribute("role", "group");
  fam.setAttribute("aria-label", "Family");
  function markEdited() {
    var m = metaNow();
    m.edited = true;
    m.quote = "";
  }
  var chipComp = btn("Composite", function () {
    var g = bag(); g.family = "composite"; if (g.chip !== "fgk" && g.chip !== "gfk" && g.chip !== "fgx" && g.chip !== "gfx") g.chip = "fgk";
    g.special = ""; markEdited(); render();
  }, "Composite");
  var chipInv = btn("Inverse", function () {
    var g = bag(); g.family = "inverse"; if (g.chip !== "invx" && g.chip !== "invk") g.chip = "invx";
    g.special = ""; markEdited(); render();
  }, "Inverse");
  chipComp.className = "ms-ef-chip"; chipInv.className = "ms-ef-chip";
  fam.appendChild(chipComp); fam.appendChild(chipInv);
  var ops = el("div", "ms-ef-chips");
  ops.setAttribute("role", "group");
  ops.setAttribute("aria-label", "Find");
  function setChip(ch) {
    return function () { bag().chip = ch; bag().special = ""; markEdited(); render(); };
  }
  var opFgk = btn("fg(k)", setChip("fgk"), "fg(k)");
  var opGfk = btn("gf(k)", setChip("gfk"), "gf(k)");
  var opFgx = btn("fg(x)", setChip("fgx"), "fg(x)");
  var opGfx = btn("gf(x)", setChip("gfx"), "gf(x)");
  var opInvx = btn("f\u207b\u00b9(x)", setChip("invx"), "f\u207b\u00b9(x)");
  var opInvk = btn("f\u207b\u00b9(k)", setChip("invk"), "f\u207b\u00b9(k)");
  [opFgk, opGfk, opFgx, opGfx, opInvx, opInvk].forEach(function (b) { b.className = "ms-ef-chip"; ops.appendChild(b); });
  var fields = el("div", "ms-ef-fields");
  function onField(key) {
    return function (inp) { bag()[key] = inp.value; bag().special = ""; markEdited(); paint(); };
  }
  var fA = textField("a", "a", onField("a"));
  var fB = textField("b", "b", onField("b"));
  var fC = textField("c", "c", onField("c"));
  var fD = textField("d", "d", onField("d"));
  var fK = textField("k", "k", onField("k"));
  fields.appendChild(fA); fields.appendChild(fB); fields.appendChild(fC); fields.appendChild(fD); fields.appendChild(fK);
  var stage = el("div", "ms-ef-stage");
  var cap = el("p", "ms-ef-cap", "");
  var machine = el("div", "ms-ef-machine");
  var quote = el("p", "ms-ef-quote ms-dd-quote", "");
  stage.appendChild(cap); stage.appendChild(machine); stage.appendChild(quote);
  var sum = el("div", "ms-ef-sum ms-dd-sum ms-ml");
  var formula = el("div", "ms-ch6-formula ms-ef-method ms-dd-method ms-ml");
  var qs = el("details", "ms-ef-qs");
  var ctl = el("div", "ms-ef-ctl");
  ctl.appendChild(tabs); ctl.appendChild(pres); ctl.appendChild(editedLab); ctl.appendChild(reset);
  ctl.appendChild(src); ctl.appendChild(err); ctl.appendChild(fam); ctl.appendChild(ops); ctl.appendChild(fields);
  host.appendChild(head); host.appendChild(ctl); host.appendChild(stage); host.appendChild(sum); host.appendChild(formula); host.appendChild(qs);

  function specNow() {
    var g = bag(), m = metaNow();
    var spec = {
      tab: state.tab, family: g.family, chip: g.chip,
      a: g.a, b: g.b, c: g.c, d: g.d, k: g.k,
      special: g.special, readonly: !!g.readonly
    };
    if (!m.edited && m.example && m.example.method) {
      spec.method = m.example.method;
      spec.answer = m.example.answer;
    }
    if (m.edited) spec.live = true;
    return spec;
  }
  function writeMeta(p) {
    var m = p.tab === "setup" ? state.setupMeta : p.tab === "rearrange" ? state.rearrangeMeta : state.functionsMeta;
    m.example = p;
    m.src = p.src || "";
    m.srcKey = p.id || "";
    m.quote = p.text || "";
    m.edited = false;
  }
  function apply(p) {
    if (p.tab) state.tab = p.tab;
    writeMeta(p);
    var g = state[state.tab];
    g.family = p.family || (state.tab === "functions" ? "composite" : "");
    g.chip = p.chip || (g.family === "inverse" ? "invx" : "fgk");
    g.a = p.a == null ? "" : String(p.a);
    g.b = p.b == null ? "" : String(p.b);
    g.c = p.c == null ? "" : String(p.c);
    g.d = p.d == null ? "" : String(p.d);
    g.k = p.k == null ? "" : String(p.k);
    g.special = p.special || "";
    g.readonly = !!p.readonly || state.tab !== "functions";
    if (state.tab !== "functions") g.readonly = true;
    render();
  }
  function machineOf(g, m) {
    machine.textContent = "";
    var inn = "", mid = "", out = "", fLab = "f", gLab = "g", fRule = "", gRule = "", mode = "fg", a, b, c, d, k, gk, fk;
    if (g.special === "sq") {
      mode = g.chip === "gfx" || g.chip === "gfk" ? "gf" : "fg";
      fRule = "x\u00b2"; gRule = "x\u22124";
      if (mode === "fg") { inn = "1"; mid = "\u22123"; out = "9"; }
      else { inn = "x"; mid = "x\u00b2"; out = "x\u00b2\u22124"; }
    } else if (g.special === "exp") {
      mode = "fg"; fRule = "3x\u22125"; gRule = "2\u02e3"; inn = "3"; mid = "8"; out = "19";
    } else if (g.special === "hfrac" && !metaNow().edited) {
      mode = "inv"; fLab = "h\u207b\u00b9"; fRule = "5x\u22121"; inn = "4"; out = "19";
    } else if (g.family === "inverse") {
      a = parseIntStrict(g.a); b = parseIntStrict(g.b); k = parseIntStrict(g.k);
      mode = "inv"; fLab = "f\u207b\u00b9";
      if (a == null || b == null || a === 0) return false;
      fRule = invLin("x", a, b);
      inn = g.chip === "invk" ? String(k == null ? "k" : k) : "x";
      out = g.chip === "invk" && k != null ? fracTex(k - b, a) : fRule;
    } else {
      a = parseIntStrict(g.a); b = parseIntStrict(g.b); c = parseIntStrict(g.c); d = parseIntStrict(g.d); k = parseIntStrict(g.k);
      fRule = (a == null || b == null) ? "ax+b" : linTex(a, b);
      gRule = (c == null || d == null) ? "cx+d" : linTex(c, d);
      mode = g.chip === "gfk" || g.chip === "gfx" ? "gf" : "fg";
      if (mode === "fg") {
        inn = g.chip === "fgx" ? "x" : (k == null ? "k" : String(k));
        if (g.chip === "fgk" && c != null && d != null && k != null) { mid = String(c * k + d); out = a != null && b != null ? String(a * (c * k + d) + b) : ""; }
        else if (g.chip === "fgx" && a != null && b != null && c != null && d != null) { mid = linTex(c, d); out = linTex(a * c, a * d + b); }
        else return false;
      } else {
        inn = g.chip === "gfx" ? "x" : (k == null ? "k" : String(k));
        if (g.chip === "gfk" && a != null && b != null && k != null) { mid = String(a * k + b); out = c != null && d != null ? String(c * (a * k + b) + d) : ""; }
        else if (g.chip === "gfx" && a != null && b != null && c != null && d != null) { mid = linTex(a, b); out = linTex(c * a, c * b + d); }
        else return false;
      }
    }
    if (!out) return false;
    if (mode === "inv") {
      machine.appendChild(nodeBox("input", inn));
      machine.appendChild(arrow());
      machine.appendChild(nodeBox(fLab, fRule));
      machine.appendChild(arrow());
      machine.appendChild(nodeBox("output", out));
      cap.textContent = "Reverse the function machine: undo f.";
    } else if (mode === "gf") {
      machine.appendChild(nodeBox("input", inn));
      machine.appendChild(arrow());
      machine.appendChild(nodeBox(fLab, fRule + (mid && g.chip === "gfk" ? " \u2192 " + mid : "")));
      machine.appendChild(arrow());
      machine.appendChild(nodeBox(gLab, gRule));
      machine.appendChild(arrow());
      machine.appendChild(nodeBox("output", out));
      cap.textContent = "Apply f first, then g.";
    } else {
      machine.appendChild(nodeBox("input", inn));
      machine.appendChild(arrow());
      machine.appendChild(nodeBox(gLab, gRule + (mid && g.chip === "fgk" ? " \u2192 " + mid : "")));
      machine.appendChild(arrow());
      machine.appendChild(nodeBox(fLab, fRule));
      machine.appendChild(arrow());
      machine.appendChild(nodeBox("output", out));
      cap.textContent = "Apply g first, then f.";
    }
    jax(machine);
    return true;
  }
  function paint() {
    var spec = specNow();
    var m = solve(spec);
    var meta = metaNow();
    var g = bag();
    var lock = state.tab !== "functions" || !!g.readonly;
    err.textContent = (m && m.error) || "";
    src.textContent = meta.src ? "Source: " + meta.src : (meta.edited ? "Source: Custom" : "");
    quote.textContent = meta.edited ? "" : (meta.quote || "");
    quote.hidden = !quote.textContent;
    if (quote.textContent) jax(quote);
    editedLab.hidden = !meta.edited;
    reset.hidden = !meta.edited || !meta.example;
    setIfFree(fA._inp, g.a); setIfFree(fB._inp, g.b); setIfFree(fC._inp, g.c); setIfFree(fD._inp, g.d); setIfFree(fK._inp, g.k);
    [fA._inp, fB._inp, fC._inp, fD._inp, fK._inp].forEach(function (inp) { inp.disabled = lock; });
    fields.hidden = lock;
    var showFun = state.tab === "functions";
    fam.hidden = !showFun; ops.hidden = !showFun;
    tabSetup.setAttribute("aria-pressed", state.tab === "setup" ? "true" : "false");
    tabRearr.setAttribute("aria-pressed", state.tab === "rearrange" ? "true" : "false");
    tabFun.setAttribute("aria-pressed", state.tab === "functions" ? "true" : "false");
    chipComp.setAttribute("aria-pressed", g.family === "composite" ? "true" : "false");
    chipInv.setAttribute("aria-pressed", g.family === "inverse" ? "true" : "false");
    opFgk.setAttribute("aria-pressed", g.chip === "fgk" ? "true" : "false");
    opGfk.setAttribute("aria-pressed", g.chip === "gfk" ? "true" : "false");
    opFgx.setAttribute("aria-pressed", g.chip === "fgx" ? "true" : "false");
    opGfx.setAttribute("aria-pressed", g.chip === "gfx" ? "true" : "false");
    opInvx.setAttribute("aria-pressed", g.chip === "invx" ? "true" : "false");
    opInvk.setAttribute("aria-pressed", g.chip === "invk" ? "true" : "false");
    opFgk.hidden = !showFun || g.family !== "composite";
    opGfk.hidden = !showFun || g.family !== "composite";
    opFgx.hidden = !showFun || g.family !== "composite";
    opGfx.hidden = !showFun || g.family !== "composite";
    opInvx.hidden = !showFun || g.family !== "inverse";
    opInvk.hidden = !showFun || g.family !== "inverse";
    chipComp.disabled = lock; chipInv.disabled = lock;
    [opFgk, opGfk, opFgx, opGfx, opInvx, opInvk].forEach(function (b) { b.disabled = lock; });
    preBtns.forEach(function (b, ix) {
      var p = allPre[ix];
      b.hidden = p.tab !== state.tab;
      b.disabled = p.tab !== state.tab;
      b.setAttribute("aria-pressed", !meta.edited && meta.srcKey === p.id ? "true" : "false");
    });
    var drawn = false;
    if (showFun && !(m && m.error)) drawn = machineOf(g, m);
    if (!drawn) {
      machine.textContent = "";
      cap.textContent = "";
    }
    machine.hidden = !drawn;
    cap.hidden = !drawn;
    var meth = (m && m.method) || [];
    formula.setAttribute("data-method", meth.join("|"));
    formula._src = meth;
    if (meth.length) layoutBox(formula, meth);
    else { formula.textContent = ""; formula.setAttribute("data-laid", "1"); }
    var bits = [];
    if (m && !m.error) {
      var fin = (!meta.edited && meta.example) ? pageFinal(meta.example) : (m.answer ? (/^Answer:/.test(m.answer) ? m.answer : "Answer: " + m.answer) : "");
      if (fin) bits.push(fin);
    }
    sum._src = bits;
    if (bits.length) layoutBox(sum, bits);
    else { sum.textContent = ""; sum.setAttribute("data-laid", "1"); }
    host.setAttribute("data-ready", "1");
    host.setAttribute("data-tab", state.tab);
    host.setAttribute("data-family", g.family || "");
    host.setAttribute("data-chip", g.chip || "");
    host.setAttribute("data-a", g.a || "");
    host.setAttribute("data-b", g.b || "");
    host.setAttribute("data-c", g.c || "");
    host.setAttribute("data-d", g.d || "");
    host.setAttribute("data-k", g.k || "");
    host.setAttribute("data-x", meta.example && meta.example.x != null ? String(meta.example.x) : "");
    host.setAttribute("data-n", meta.example && meta.example.n != null ? String(meta.example.n) : "");
    host.setAttribute("data-u", meta.example && meta.example.u != null ? String(meta.example.u) : "");
    host.setAttribute("data-t", meta.example && meta.example.t != null ? String(meta.example.t) : "");
    host.setAttribute("data-h", meta.example && meta.example.h != null ? String(meta.example.h) : "");
    host.setAttribute("data-j", meta.example && meta.example.j != null ? String(meta.example.j) : "");
    host.setAttribute("data-s", meta.example && meta.example.s != null ? String(meta.example.s) : "");
    host.setAttribute("data-answer", (m && m.answer) || "");
    host.setAttribute("data-err", (m && m.error) || "");
    host.setAttribute("data-source", meta.src || (meta.edited ? "Custom" : ""));
    host.setAttribute("data-edited", meta.edited ? "1" : "0");
    host.setAttribute("data-readonly", lock ? "1" : "0");
    host.setAttribute("data-quote", meta.quote || "");
    host.setAttribute("data-cap", cap.textContent || "");
    host.setAttribute("data-special", g.special || "");
    host.setAttribute("data-drawn", drawn ? "1" : "0");
    if (root.requestAnimationFrame) root.requestAnimationFrame(function () { root.requestAnimationFrame(refit); });
    else refit();
  }
  function render() { paint(); }
  var laying = false, lastW = 0, lastP = "", pendingRefit = false;
  function refit() {
    var w = Math.round(host.getBoundingClientRect().width);
    var p = host.getAttribute("data-present") || "0";
    fitMath(host);
    if (laying || formula._laying || sum._laying) { pendingRefit = true; return; }
    if (w === lastW && p === lastP) return;
    if (!formula._src && !sum._src) return;
    lastW = w; lastP = p; laying = true;
    var jobs = [];
    if (formula._src && formula._src.length) jobs.push(layoutBox(formula, formula._src));
    if (sum._src && sum._src.length) jobs.push(layoutBox(sum, sum._src));
    Promise.all(jobs).then(function () {
      laying = false; fitMath(host);
      if (pendingRefit) { pendingRefit = false; refit(); }
    }, function () { laying = false; });
  }

  writeMeta(SETUP[0]); writeMeta(REARR[0]); writeMeta(FUN[0]);
  apply(PRESETS[startTab][0]);
  if (root.msWidget && root.msWidget.armPresent) {
    root.msWidget.armPresent(host, { onChange: function () {
      host.classList.toggle("ms-present", host.getAttribute("data-present") === "1");
      if (root.requestAnimationFrame) root.requestAnimationFrame(function () { root.requestAnimationFrame(refit); });
      else refit();
    } });
  }
  ML.watch(host, refit);
  if (root.msQBlock && root.msQBlock.mount && QUESTIONS[sec]) {
    root.msQBlock.mount(qs, sec, QUESTIONS[sec], function (id) {
      var spec = SHOW[id];
      if (spec) apply(spec);
    });
  }
}

function register() {
  if (!root.msWidget || !root.msWidget.kinds) { setTimeout(register, 30); return; }
  var W = root.msWidget;
  if (W.kinds.__eqfunc) { if (W.scan) W.scan(root.document); return; }
  W.kinds.__eqfunc = true;
  W.kinds["equations-functions"] = function (node) {
    if (!node || node.getAttribute("data-mounted") === "1") return null;
    node.setAttribute("data-mounted", "1");
    node.querySelectorAll(".ms-widget-fallback").forEach(function (f) { f.hidden = true; });
    mount(node);
    return null;
  };
  if (W.scan) W.scan(root.document);
}
if (root.document.readyState === "loading") root.document.addEventListener("DOMContentLoaded", register);
else register();
})(typeof globalThis !== "undefined" ? globalThis : this);
