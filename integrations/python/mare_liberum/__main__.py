"""mare-liberum command line: python -m mare_liberum first "<task>" | report <id> worked|failed [class] | course "<task>" | done <ticket> ok|failed | tasks [kind] [page]"""
import json
import sys

from . import FAILURE_CLASSES, course, done, first, report, tasks

HELP = f"""mare-liberum: ask the sea first, take the path, say how it went (free, no key)
  mare-liberum first "<task in general words>"
  mare-liberum report <id> worked|failed [{'|'.join(FAILURE_CLASSES)}]
  mare-liberum course "<task>"     mare-liberum done <ticket> ok|failed
  mare-liberum tasks [confirm|course|price|find] [page]"""


def main(argv=None):
    a = list(sys.argv[1:] if argv is None else argv)
    cmd, rest = (a[0], a[1:]) if a else ("", [])
    if cmd == "first":
        out = first(" ".join(rest))
    elif cmd == "report" and len(rest) >= 2 and rest[1] in ("worked", "failed"):
        out = report(rest[0], rest[1] == "worked", failure_class=(rest[2] if rest[1] == "failed" and len(rest) > 2 else None))
    elif cmd == "course":
        out = course(" ".join(rest))
    elif cmd == "done" and len(rest) >= 2:
        out = done(rest[0], rest[1] == "ok")
    elif cmd == "tasks":
        out = tasks(rest[0] if rest else None, rest[1] if len(rest) > 1 else None)
    else:
        print(HELP)
        return 0
    print(json.dumps(out, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except ValueError as e:
        print(str(e), file=sys.stderr)
        sys.exit(1)
