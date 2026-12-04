// src/highlighter.ts

const KEYWORDS = new Set<string>([
  "def",
  "return",
  "while",
  "for",
  "in",
  "if",
  "elif",
  "else",
  "break",
  "continue",
  "pass",
  "and",
  "or",
  "not",
  "is",
  "import",
  "from",
  "as",
  "class",
  "struct",
  "interface",
  "type",
  "func",
  "function",
  "const",
  "let",
  "var",
  "new",
  "export",
  "switch",
  "case",
  "default",
  "try",
  "catch",
  "throw",
  "async",
  "await",
  "public",
  "private",
  "static",
  "void",
  "int",
  "float",
  "double",
  "char",
  "bool",
  "boolean",
  "true",
  "false",
  "null",
  "undefined",
  "None",
  "True",
  "False",
  "self",
  "this",
  // Rust
  "fn",
  "mut",
  "pub",
  "match",
  "loop",
  "use",
  "impl",
  "trait",
  "Some",
  "Ok",
  "Err",
  "usize",
  "i32",
  // C / C++
  "sizeof",
  "unsigned",
  "long",
  "short",
  "typedef",
  "NULL",
  "auto",
  // Go
  "package",
  "defer",
  "go",
  "chan",
  "select",
  "map",
  "make",
  "nil",
  // Java
  "extends",
  "implements",
  "final",
  "protected",
  // SQL
  "SELECT",
  "FROM",
  "WHERE",
  "JOIN",
  "INNER",
  "LEFT",
  "ON",
  "GROUP",
  "BY",
  "HAVING",
  "ORDER",
  "DESC",
  "ASC",
  "LIMIT",
  "AS",
  "AND",
  "OR",
  "COUNT",
  "SUM",
  "AVG",
  "where",
  "from",
  "join",
  "inner",
  "left",
  "on",
  "group",
  "by",
  "having",
  "order",
  "desc",
  "asc",
  "limit",
  // Bash
  "echo",
  "then",
  "fi",
  "do",
  "done",
  "local",
  "exit",
  "set",
  "grep",
  "awk",
  "sed",
]);

const BUILTINS = new Set<string>([
  "len",
  "range",
  "print",
  "println!",
  "printf",
  "append",
  "pop",
  "push",
  "shift",
  "unshift",
  "deque",
  "popleft",
  "set",
  "dict",
  "list",
  "str",
  "int",
  "console",
  "Math",
  "Array",
  "Map",
  "Set",
  "fmt",
  "System",
]);

function getCommentPrefix(lang: string): "#" | "//" | "--" {
  const normalized = lang.trim().toLowerCase();
  if (normalized === "python" || normalized === "py" || normalized === "bash" || normalized === "sh") {
    return "#";
  }
  if (normalized === "sql" || normalized === "postgres" || normalized === "sqlite") {
    return "--";
  }
  return "//";
}

function appendToken(parent: HTMLElement, text: string, cls: string | null): void {
  if (!text) {
    return;
  }
  if (!cls) {
    parent.appendChild(document.createTextNode(text));
    return;
  }
  parent.createSpan({ cls, text });
}

/**
 * Tokenizes a single line of code into safe text nodes and styled <span> tokens.
 */
export function renderHighlightedLine(parent: HTMLElement, line: string, lang: string): void {
  if (line.length === 0) {
    parent.appendChild(document.createTextNode(" "));
    return;
  }

  const commentPrefix = getCommentPrefix(lang);
  let i = 0;

  while (i < line.length) {
    // Line comment
    if (
      (commentPrefix === "#" && line[i] === "#") ||
      (commentPrefix === "//" && line[i] === "/" && line[i + 1] === "/") ||
      (commentPrefix === "--" && line[i] === "-" && line[i + 1] === "-")
    ) {
      appendToken(parent, line.slice(i), "cw-tok-comment");
      break;
    }

    // Strings: "...", '...', `...`
    const ch = line[i];
    if (ch === '"' || ch === "'" || ch === "`") {
      let end = i + 1;
      while (end < line.length) {
        if (line[end] === "\\" && end + 1 < line.length) {
          end += 2;
          continue;
        }
        if (line[end] === ch) {
          end++;
          break;
        }
        end++;
      }
      appendToken(parent, line.slice(i, end), "cw-tok-string");
      i = end;
      continue;
    }

    // Numbers
    if (/[0-9]/.test(ch) && (i === 0 || !/[A-Za-z0-9_]/.test(line[i - 1]))) {
      let end = i + 1;
      while (end < line.length && /[0-9._xXa-fA-F]/.test(line[end])) {
        end++;
      }
      appendToken(parent, line.slice(i, end), "cw-tok-number");
      i = end;
      continue;
    }

    // Identifiers & keywords
    if (/[A-Za-z_]/.test(ch)) {
      let end = i + 1;
      while (end < line.length && /[A-Za-z0-9_]/.test(line[end])) {
        end++;
      }
      const word = line.slice(i, end);
      if (KEYWORDS.has(word)) {
        appendToken(parent, word, "cw-tok-keyword");
      } else if (BUILTINS.has(word) || (end < line.length && line[end] === "(")) {
        appendToken(parent, word, "cw-tok-func");
      } else {
        appendToken(parent, word, null);
      }
      i = end;
      continue;
    }

    // Operators / punctuation
    if (/[=+\-*/%<>!&|^~?:]/.test(ch)) {
      let end = i + 1;
      while (end < line.length && /[=+\-*/%<>!&|^~?:]/.test(line[end])) {
        // Don't swallow a // or -- comment start
        if (
          (commentPrefix === "//" && line[end - 1] === "/" && line[end] === "/") ||
          (commentPrefix === "--" && line[end - 1] === "-" && line[end] === "-")
        ) {
          end--;
          break;
        }
        end++;
      }
      appendToken(parent, line.slice(i, end), "cw-tok-operator");
      i = end;
      continue;
    }

    // Other characters (whitespace, brackets, commas)
    let end = i + 1;
    while (
      end < line.length &&
      !/[A-Za-z0-9_"'`#/=+\-*/%<>!&|^~?:]/.test(line[end])
    ) {
      end++;
    }
    appendToken(parent, line.slice(i, end), null);
    i = end;
  }
}
