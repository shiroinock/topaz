type Expr = Lit | Add | Group;
type Lit = { kind: "lit"; value: number };
type Add = { kind: "add"; left: Expr; right: Expr };
type Group = { kind: "group"; inner: Expr };

function evalExpr(e: Expr): number {
  switch (e.kind) {
    case "lit":
      return e.value;
    case "add":
      return evalExpr(e.left) + evalExpr(e.right);
    case "group":
      return evalExpr(e.inner);
  }
  return -999;
}

function wrapPlusOne(e: Expr): Expr {
  return {
    kind: "add",
    left: e,
    right: { kind: "lit", value: 1 },
  };
}

const tree: Expr = {
  kind: "add",
  left: { kind: "lit", value: 2 },
  right: {
    kind: "group",
    inner: {
      kind: "add",
      left: { kind: "lit", value: 3 },
      right: { kind: "lit", value: 4 },
    },
  },
};

console.log(evalExpr(tree));
console.log(evalExpr(wrapPlusOne({ kind: "group", inner: { kind: "lit", value: 10 } })));
