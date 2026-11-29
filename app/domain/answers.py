"""Safe mathematical answer comparison for the supported school-algebra forms."""
import ast
import re
from fractions import Fraction

def _normalise(value):
    return "".join(str(value).lower().replace("²", "^2").replace("×", "*").split())

def _poly(value):
    source = str(value).strip().lower().replace("²", "^2").replace("×", "*").replace("^", "**")
    source = re.sub(r"\)\s*\(", ")*(", source)
    source = re.sub(r"(\d)\s*(x\b)", r"\1*\2", source)
    source = re.sub(r"(x)\s*(\()", r"\1*\2", source)
    try: tree = ast.parse(source, mode="eval")
    except (SyntaxError, ValueError): return None
    def add(a, b, sign=1):
        out = dict(a)
        for d, c in b.items(): out[d] = out.get(d, Fraction(0)) + sign*c
        return {d:c for d,c in out.items() if c}
    def mul(a, b):
        out = {}
        for da, ca in a.items():
            for db, cb in b.items():
                if da+db > 8: raise ValueError()
                out[da+db] = out.get(da+db, Fraction(0)) + ca*cb
        return {d:c for d,c in out.items() if c}
    def visit(n):
        if isinstance(n, ast.Constant) and isinstance(n.value, (int,float)) and not isinstance(n.value,bool): return {0:Fraction(str(n.value))}
        if isinstance(n, ast.Name) and n.id == "x": return {1:Fraction(1)}
        if isinstance(n, ast.UnaryOp) and isinstance(n.op,(ast.UAdd,ast.USub)):
            v=visit(n.operand); return v if isinstance(n.op,ast.UAdd) else {d:-c for d,c in v.items()}
        if isinstance(n, ast.BinOp):
            a,b=visit(n.left),visit(n.right)
            if isinstance(n.op,ast.Add): return add(a,b)
            if isinstance(n.op,ast.Sub): return add(a,b,-1)
            if isinstance(n.op,ast.Mult): return mul(a,b)
            if isinstance(n.op,ast.Pow) and set(b) <= {0}:
                e=b.get(0,Fraction(0))
                if e.denominator==1 and 0<=e<=8:
                    out={0:Fraction(1)}
                    for _ in range(int(e)): out=mul(out,a)
                    return out
        raise ValueError()
    try: return visit(tree.body)
    except (ValueError, TypeError, ZeroDivisionError): return None

def _roots(value):
    text=str(value).lower().replace("−","-")
    if "," not in text and " and " not in text: return None
    nums=re.findall(r"(?<![a-z])[-+]?\d+(?:\.\d+)?",text.replace("x"," "))
    if len(nums)!=2: return None
    try: return frozenset(Fraction(n) for n in nums)
    except (ValueError,ZeroDivisionError): return None

def _is_factorised_form(value):
    compact = str(value).lower().replace(" ", "")
    return bool(re.search(r"\\)\\*?\\(", compact))


def is_correct(response, accepted_answers):
    if any(_normalise(response)==_normalise(a) for a in accepted_answers): return True
    roots=_roots(response)
    if roots is not None and any(_roots(a)==roots for a in accepted_answers): return True
    # A factorisation question requires a factorised representation, not merely
    # an expanded expression with the same polynomial value.
    if _is_factorised_form(response):
        candidate=_poly(response)
        if candidate is not None and any(_is_factorised_form(a) and _poly(a)==candidate for a in accepted_answers): return True
    return False
