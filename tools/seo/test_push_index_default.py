"""The Google Indexing API must stay opt-in (owner 12-19): static check on push-index.py, no network, no credentials.
Run: python3 -m unittest infra/seo/test_push_index_default.py   (or pytest)"""
import ast, os, unittest

SRC = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'push-index.py')).read()
TREE = ast.parse(SRC)


def _calls_indexing(node):
    for n in ast.walk(node):
        if isinstance(n, ast.Call):
            f = n.func
            name = f.id if isinstance(f, ast.Name) else getattr(f, 'attr', '')
            if name == 'ping_all' or (name == 'build' and n.args and getattr(n.args[0], 'value', None) == 'indexing'):
                return True
    return False


class PushIndexDefault(unittest.TestCase):
    def test_flag_defaults_off(self):
        self.assertIn("INDEXING_API = '--indexing-api' in sys.argv", SRC)

    def test_indexing_calls_only_under_the_flag(self):
        for stmt in TREE.body:
            if isinstance(stmt, ast.If) and isinstance(stmt.test, ast.Name) and stmt.test.id == 'INDEXING_API':
                continue
            if isinstance(stmt, (ast.FunctionDef, ast.Import, ast.ImportFrom)):
                continue
            self.assertFalse(_calls_indexing(stmt), 'Indexing API call outside `if INDEXING_API:` at line %d' % stmt.lineno)


if __name__ == '__main__':
    unittest.main()
