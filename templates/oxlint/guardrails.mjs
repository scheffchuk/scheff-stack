const EXTERNAL_HTTPS_URL_LINE_RE =
  /^(?:(?:@ts-expect-error\s+|(?:eslint|oxlint)-disable(?:-next-line|-line)\s+[\w/@-]+(?:\s*,\s*[\w/@-]+)*\s+--\s+)?https:\/\/(?!localhost(?::|\/|$)|127\.0\.0\.1(?::|\/|$)|0\.0\.0\.0(?::|\/|$)|\[::1\])(?:[a-z0-9-]+\.)+[a-z]{2,}(?::\d+)?(?:\/\S*)?)$/iu;
const TRIPLE_SLASH_DIRECTIVE_RE = /^\/\s*<reference\b[^>\n]+\/>\s*$/u;
const TOOL_DIRECTIVE_LINE_RE =
  /^(?:@vitest-environment\s+[a-zA-Z0-9._-]+|@vite-ignore|@jsx(?:ImportSource|Frag|Runtime)?(?:\s+\S+)?|@__PURE__|@__NO_SIDE_EFFECTS__|webpack[A-Z]\w*\s*:\s*(?:true|false|"[^"]*"|'[^']*'|\d+)(?:\s*,\s*webpack[A-Z]\w*\s*:\s*(?:true|false|"[^"]*"|'[^']*'|\d+))*)$/u;

const REACT_EFFECT_HOOKS = new Set([
  "useEffect",
  "useLayoutEffect",
  "useInsertionEffect",
]);

const ALLOCATING_ARRAY_METHODS = new Set([
  "map",
  "filter",
  "slice",
  "concat",
  "flat",
  "flatMap",
  "split",
  "toSorted",
  "toReversed",
  "toSpliced",
]);

const ALLOCATING_OBJECT_METHODS = new Set([
  "keys",
  "values",
  "entries",
  "fromEntries",
]);

const ALLOWED_VITE_META_ENV_KEYS = new Set([
  "MODE",
  "BASE_URL",
  "PROD",
  "DEV",
  "SSR",
]);

function isStaticPropertyName(node, name) {
  if (!node || node.type !== "MemberExpression") return false;
  if (!node.computed) {
    return node.property.type === "Identifier" && node.property.name === name;
  }
  return node.property.type === "Literal" && node.property.value === name;
}

function getStaticPropertyKey(prop) {
  if (!prop || prop.type !== "Property") return null;
  if (!prop.computed && prop.key.type === "Identifier") return prop.key.name;
  if (prop.key.type === "Literal" && typeof prop.key.value === "string") {
    return prop.key.value;
  }
  return null;
}

function normalizeCommentLines(value) {
  return value
    .split(/\r?\n/u)
    .map((line) => line.replace(/^\s*\*+\s?/u, "").trim())
    .filter((line) => line.length > 0);
}

const noProseCommentsRule = {
  meta: {
    type: "problem",
    docs: {
      description:
        "Ban prose comments in source files; only allow comments that link an external https:// URL (plus optional executable compiler/bundler directives).",
    },
    messages: {
      noProseComment:
        "Prose comments are banned because they drift and justify shortcuts. Delete this comment, express intent through types and names, or link only an external https:// URL if documenting an upstream issue or spec.",
    },
    schema: [
      {
        type: "object",
        properties: {
          allowTripleSlash: { type: "boolean" },
          allowToolDirectives: { type: "boolean" },
          allowJSDoc: { type: "boolean" },
        },
        additionalProperties: false,
      },
    ],
  },
  create(context) {
    const options = context.options?.[0] ?? {};
    const allowTripleSlash = options.allowTripleSlash ?? true;
    const allowToolDirectives = options.allowToolDirectives ?? true;
    const allowJSDoc = options.allowJSDoc ?? false;

    return {
      Program() {
        const comments = context.sourceCode.getAllComments();
        for (const comment of comments) {
          if (comment.type === "Shebang") continue;
          const value = comment.value;
          if (
            allowTripleSlash &&
            comment.type === "Line" &&
            TRIPLE_SLASH_DIRECTIVE_RE.test(value)
          ) {
            continue;
          }
          if (allowJSDoc && comment.type === "Block" && value.startsWith("*")) {
            continue;
          }
          const lines = normalizeCommentLines(value);
          if (lines.length === 0) {
            context.report({ loc: comment.loc, messageId: "noProseComment" });
            continue;
          }
          const allExternalUrls = lines.every((line) =>
            EXTERNAL_HTTPS_URL_LINE_RE.test(line),
          );
          if (allExternalUrls) continue;
          if (
            allowToolDirectives &&
            lines.every((line) => TOOL_DIRECTIVE_LINE_RE.test(line))
          ) {
            continue;
          }
          context.report({
            loc: comment.loc,
            messageId: "noProseComment",
          });
        }
      },
    };
  },
};

const noHotPathAllocationsRule = {
  meta: {
    type: "problem",
    docs: {
      description:
        "Forbid common heap-allocating syntax and calls inside functions in *.hot.* files to prevent GC pauses on hot loops.",
    },
    messages: {
      noHotAllocation:
        "Avoid {{kind}} inside functions in *.hot.* files. Pre-allocate reusable buffers at module scope or pass a scratch object.",
    },
    schema: [],
  },
  create(context) {
    let functionDepth = 0;
    const reportIfHot = (node, kind) => {
      if (functionDepth > 0) {
        context.report({
          node,
          messageId: "noHotAllocation",
          data: { kind },
        });
      }
    };
    const enterFn = (node) => {
      if (functionDepth > 0) {
        context.report({
          node,
          messageId: "noHotAllocation",
          data: { kind: "closure allocation" },
        });
      }
      functionDepth += 1;
    };
    const exitFn = () => {
      functionDepth -= 1;
    };

    return {
      FunctionDeclaration: enterFn,
      "FunctionDeclaration:exit": exitFn,
      FunctionExpression: enterFn,
      "FunctionExpression:exit": exitFn,
      ArrowFunctionExpression: enterFn,
      "ArrowFunctionExpression:exit": exitFn,
      NewExpression(node) {
        if (node.parent?.type === "ThrowStatement") return;
        reportIfHot(node, "`new` allocation");
      },
      ObjectExpression(node) {
        reportIfHot(node, "object literal allocation");
      },
      ArrayExpression(node) {
        reportIfHot(node, "array literal allocation");
      },
      RestElement(node) {
        if (node.parent?.type?.startsWith("TS")) return;
        reportIfHot(node, "rest parameter/destructuring allocation");
      },
      SpreadElement(node) {
        const parentType = node.parent?.type;
        if (parentType === "ArrayExpression" || parentType === "ObjectExpression") {
          return;
        }
        reportIfHot(node, "spread allocation");
      },
      TemplateLiteral(node) {
        if (node.expressions.length > 0) {
          reportIfHot(node, "interpolated string allocation");
        }
      },
      Literal(node) {
        if (node.regex) {
          reportIfHot(node, "RegExp literal allocation");
        }
      },
      JSXElement(node) {
        reportIfHot(node, "JSX element allocation");
      },
      JSXFragment(node) {
        reportIfHot(node, "JSX fragment allocation");
      },
      CallExpression(node) {
        if (functionDepth === 0) return;
        const callee = node.callee;
        if (callee.type !== "MemberExpression") return;
        const propName =
          !callee.computed && callee.property.type === "Identifier"
            ? callee.property.name
            : callee.property.type === "Literal"
              ? callee.property.value
              : null;
        if (typeof propName !== "string") return;
        if (ALLOCATING_ARRAY_METHODS.has(propName)) {
          reportIfHot(node, `allocating \`.${propName}()\` call`);
          return;
        }
        if (
          callee.object.type === "Identifier" &&
          callee.object.name === "Object" &&
          ALLOCATING_OBJECT_METHODS.has(propName)
        ) {
          reportIfHot(node, `allocating \`Object.${propName}()\` call`);
          return;
        }
        if (
          callee.object.type === "Identifier" &&
          callee.object.name === "Array" &&
          propName === "from"
        ) {
          reportIfHot(node, "allocating `Array.from()` call");
        }
      },
    };
  },
};

const noDirectProcessEnvRule = {
  meta: {
    type: "problem",
    docs: {
      description:
        "Forbid reading process.env (and optionally import.meta.env) outside validated environment modules.",
    },
    messages: {
      noDirectProcessEnv:
        "Do not read environment variables directly in application code. Import validated variables from a dedicated env.server.ts / env.client.ts (or env.ts) module.",
    },
    schema: [
      {
        type: "object",
        properties: {
          checkImportMetaEnv: { type: "boolean" },
        },
        additionalProperties: false,
      },
    ],
  },
  create(context) {
    const checkImportMetaEnv = context.options?.[0]?.checkImportMetaEnv ?? false;
    const processAliases = new Set(["process"]);

    function isProcessObject(node) {
      if (!node) return false;
      if (node.type === "Identifier" && processAliases.has(node.name)) {
        return true;
      }
      return (
        node.type === "MemberExpression" &&
        node.object.type === "Identifier" &&
        node.object.name === "globalThis" &&
        isStaticPropertyName(node, "process")
      );
    }

    function isImportMeta(node) {
      return (
        node?.type === "MetaProperty" &&
        node.meta?.name === "import" &&
        node.property?.name === "meta"
      );
    }

    return {
      ImportDeclaration(node) {
        const source = node.source?.value;
        if (source !== "node:process" && source !== "process") return;
        for (const specifier of node.specifiers) {
          if (
            specifier.type === "ImportSpecifier" &&
            specifier.imported.type === "Identifier" &&
            specifier.imported.name === "env"
          ) {
            context.report({
              node: specifier,
              messageId: "noDirectProcessEnv",
            });
          } else if (
            specifier.type === "ImportDefaultSpecifier" ||
            specifier.type === "ImportNamespaceSpecifier"
          ) {
            processAliases.add(specifier.local.name);
          }
        }
      },
      VariableDeclarator(node) {
        if (node.id?.type !== "ObjectPattern" || !node.init) return;
        const initIsProcess = isProcessObject(node.init);
        const initIsImportMeta = checkImportMetaEnv && isImportMeta(node.init);
        if (!initIsProcess && !initIsImportMeta) return;
        for (const prop of node.id.properties) {
          if (getStaticPropertyKey(prop) === "env") {
            context.report({
              node: prop,
              messageId: "noDirectProcessEnv",
            });
          }
        }
      },
      MemberExpression(node) {
        if (!isStaticPropertyName(node, "env")) return;
        if (isProcessObject(node.object)) {
          if (
            node.parent?.type === "MemberExpression" &&
            node.parent.object === node &&
            isStaticPropertyName(node.parent, "NODE_ENV")
          ) {
            return;
          }
          context.report({
            node,
            messageId: "noDirectProcessEnv",
          });
          return;
        }
        if (checkImportMetaEnv && isImportMeta(node.object)) {
          if (
            node.parent?.type === "MemberExpression" &&
            node.parent.object === node
          ) {
            const key =
              !node.parent.computed && node.parent.property.type === "Identifier"
                ? node.parent.property.name
                : node.parent.property.type === "Literal"
                  ? node.parent.property.value
                  : null;
            if (typeof key === "string" && ALLOWED_VITE_META_ENV_KEYS.has(key)) {
              return;
            }
          }
          context.report({
            node,
            messageId: "noDirectProcessEnv",
          });
        }
      },
    };
  },
};

const noRawUseEffectRule = {
  meta: {
    type: "problem",
    docs: {
      description:
        "Ban raw useEffect, useLayoutEffect, and useInsertionEffect calls in product UI components; isolate external subscriptions in dedicated hooks.",
    },
    messages: {
      noRawUseEffect:
        "Raw React effect hooks (useEffect/useLayoutEffect/useInsertionEffect) are banned in product UI files. Derive state during render, trigger side effects in event handlers, use data hooks, or isolate external subscriptions inside hooks/** (or src/hooks/**).",
    },
    schema: [],
  },
  create(context) {
    const explicitReactNamespaces = new Set();
    const explicitReactEffects = new Set();
    const topLevelNonReactBindings = new Set();

    function isTopLevel(node) {
      const parentType = node.parent?.type;
      return (
        !parentType ||
        parentType === "Program" ||
        parentType === "ExportNamedDeclaration" ||
        parentType === "ExportDefaultDeclaration"
      );
    }

    return {
      ImportDeclaration(node) {
        const source = node.source?.value;
        if (source === "react") {
          for (const specifier of node.specifiers) {
            if (
              specifier.type === "ImportDefaultSpecifier" ||
              specifier.type === "ImportNamespaceSpecifier"
            ) {
              explicitReactNamespaces.add(specifier.local.name);
            } else if (
              specifier.type === "ImportSpecifier" &&
              specifier.imported.type === "Identifier" &&
              REACT_EFFECT_HOOKS.has(specifier.imported.name)
            ) {
              explicitReactEffects.add(specifier.local.name);
            }
          }
        } else {
          for (const specifier of node.specifiers) {
            topLevelNonReactBindings.add(specifier.local.name);
          }
        }
      },
      FunctionDeclaration(node) {
        if (node.id?.type === "Identifier" && isTopLevel(node)) {
          topLevelNonReactBindings.add(node.id.name);
        }
      },
      CallExpression(node) {
        const callee = node.callee;
        const isDirectCall =
          callee.type === "Identifier" &&
          (explicitReactEffects.has(callee.name) ||
            (REACT_EFFECT_HOOKS.has(callee.name) &&
              !topLevelNonReactBindings.has(callee.name)));
        const isMemberCall =
          callee.type === "MemberExpression" &&
          callee.object.type === "Identifier" &&
          (explicitReactNamespaces.has(callee.object.name) ||
            (callee.object.name === "React" &&
              !topLevelNonReactBindings.has("React"))) &&
          Array.from(REACT_EFFECT_HOOKS).some((hook) =>
            isStaticPropertyName(callee, hook),
          );

        if (isDirectCall || isMemberCall) {
          context.report({
            node,
            messageId: "noRawUseEffect",
          });
        }
      },
    };
  },
};

const guardrailsPlugin = {
  meta: {
    name: "guardrails",
  },
  rules: {
    "no-prose-comments": noProseCommentsRule,
    "no-hot-path-allocations": noHotPathAllocationsRule,
    "no-direct-process-env": noDirectProcessEnvRule,
    "no-raw-use-effect": noRawUseEffectRule,
  },
};

export default guardrailsPlugin;
