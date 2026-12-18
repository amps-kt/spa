import { defineConfig, type DummyRuleMap } from "oxlint";

// import disallows:
type RestrictedImportPattern = {
  group: string[];
  message: string;
  importNames?: string[];
  allowImportNames?: string[];
  allowImportNamePattern?: string;
};

const disallowNextBuiltins: RestrictedImportPattern = {
  group: ["next/navigation", "next/router", "next/link"],
  allowImportNames: ["notFound"],
  message:
    "Do not call next builtins directly; instead use the new routing tools from @/lib/routing",
};

const disallowPrisma: RestrictedImportPattern = {
  group: ["@prisma/client"],
  message: "Please import via `@/db` as appropriate",
};

const disallowRadix: RestrictedImportPattern = {
  group: ["@radix-ui/*"],
  allowImportNames: ["Slot"],
  message:
    "Imports directly from radix-ui are generally incorrect; please check and ignore this if necessary",
};

const disallowLucide: RestrictedImportPattern = {
  group: ["lucide-react"],
  allowImportNamePattern: "Icon$",
  message: "Lucide Icon imports must always use the `<Name>Icon` variant.",
};

const disallowedEmail: RestrictedImportPattern = {
  group: ["@react-email/*"],
  message: "React email components should not be used in main app",
};

const disallowDayPicker: RestrictedImportPattern = {
  group: ["react-day-picker"],
  importNames: ["Button"],
  message: "The react-day-picker button is likely the wrong import",
};

const disallowAppImports: RestrictedImportPattern = {
  group: ["@/app/*"],
  message: "App imports should be relative, or refactored to components",
};

type ImportException =
  "nextBuiltins" | "prisma" | "radix" | "emails" | "app" | "none";

/**
 * utility function for adding import disallow exceptions
 * @param  {...("nextBuiltins" | "prisma" | "radix" | "emails" | "app" | "none")} from
 * @returns
 */
function allowImportsFrom(...from: ImportException[]): DummyRuleMap {
  const patterns: RestrictedImportPattern[] = [
    disallowLucide,
    disallowDayPicker,
    disallowAppImports,
  ];

  if (!from.includes("nextBuiltins")) patterns.push(disallowNextBuiltins);
  if (!from.includes("prisma")) patterns.push(disallowPrisma);
  if (!from.includes("radix")) patterns.push(disallowRadix);
  if (!from.includes("emails")) patterns.push(disallowedEmail);

  return { "no-restricted-imports": ["warn", { patterns }] };
}

/**
 * `eslint-config-next/core-web-vitals`, as converted by `@oxlint/migrate`
 */
const nextCoreWebVitals: DummyRuleMap = {
  "nextjs/google-font-display": "warn",
  "nextjs/google-font-preconnect": "warn",
  "nextjs/next-script-for-ga": "warn",
  "nextjs/no-async-client-component": "warn",
  "nextjs/no-before-interactive-script-outside-document": "warn",
  "nextjs/no-css-tags": "warn",
  "nextjs/no-head-element": "warn",
  "nextjs/no-html-link-for-pages": "error",
  "nextjs/no-img-element": "warn",
  "nextjs/no-page-custom-font": "warn",
  "nextjs/no-styled-jsx-in-document": "warn",
  "nextjs/no-sync-scripts": "error",
  "nextjs/no-title-in-document-head": "warn",
  "nextjs/no-typos": "warn",
  "nextjs/no-unwanted-polyfillio": "warn",
  "nextjs/inline-script-id": "error",
  "nextjs/no-assign-module-variable": "error",
  "nextjs/no-document-import-in-page": "error",
  "nextjs/no-duplicate-head": "error",
  "nextjs/no-head-import-in-document": "error",
  "nextjs/no-script-component-in-head": "error",
  "react/display-name": "error",
  "react/jsx-key": "error",
  "react/jsx-no-comment-textnodes": "error",
  "react/jsx-no-duplicate-props": "error",
  "react/jsx-no-target-blank": "off",
  "react/jsx-no-undef": "error",
  "react/no-children-prop": "error",
  "react/no-danger-with-children": "error",
  "react/no-direct-mutation-state": "error",
  "react/no-find-dom-node": "error",
  "react/no-is-mounted": "error",
  "react/no-render-return-value": "error",
  "react/no-string-refs": "error",
  "react/no-unescaped-entities": "error",
  "react/no-unknown-property": "off",
  "react/no-unsafe": "off",
  "react/react-in-jsx-scope": "off",
  "import/no-anonymous-default-export": "warn",
  "jsx-a11y/alt-text": ["warn", { elements: ["img"], img: ["Image"] }],
  "jsx-a11y/aria-props": "warn",
  "jsx-a11y/aria-proptypes": "warn",
  "jsx-a11y/aria-unsupported-elements": "warn",
  "jsx-a11y/role-has-required-aria-props": "warn",
  "jsx-a11y/role-supports-aria-props": "warn",
  "react/rules-of-hooks": "error",
  "react/exhaustive-deps": "warn",
  "react/static-components": "error",
  "react/use-memo": "error",
  "react/preserve-manual-memoization": "error",
  "react/incompatible-library": "warn",
  "react/immutability": "error",
  "react/globals": "error",
  "react/refs": "error",
  "react/set-state-in-effect": "error",
  "react/error-boundaries": "error",
  "react/purity": "error",
  "react/set-state-in-render": "error",
  "react/unsupported-syntax": "warn",
};

/**
 * `typescript-eslint.recommended`, as converted by `@oxlint/migrate`
 */
const tseslintRecommended: DummyRuleMap = {
  "constructor-super": "off",
  "getter-return": "off",
  "no-class-assign": "off",
  "no-const-assign": "off",
  "no-dupe-class-members": "off",
  "no-dupe-keys": "off",
  "no-func-assign": "off",
  "no-import-assign": "off",
  "no-new-native-nonconstructor": "off",
  "no-obj-calls": "off",
  "no-redeclare": "off",
  "no-setter-return": "off",
  "no-this-before-super": "off",
  "no-unreachable": "off",
  "no-unsafe-negation": "off",
  "no-var": "error",
  "no-with": "off",
  "prefer-const": "error",
  "prefer-rest-params": "error",
  "prefer-spread": "error",
  "no-array-constructor": "error",
  "no-unused-expressions": "error",
  "no-unused-vars": "error",
  "typescript/ban-ts-comment": "error",
  "typescript/no-duplicate-enum-values": "error",
  "typescript/no-empty-object-type": "error",
  "typescript/no-explicit-any": "error",
  "typescript/no-extra-non-null-assertion": "error",
  "typescript/no-misused-new": "error",
  "typescript/no-namespace": "error",
  "typescript/no-non-null-asserted-optional-chain": "error",
  "typescript/no-require-imports": "error",
  "typescript/no-this-alias": "error",
  "typescript/no-unnecessary-type-constraint": "error",
  "typescript/no-unsafe-declaration-merging": "error",
  "typescript/no-unsafe-function-type": "error",
  "typescript/no-wrapper-object-types": "error",
  "typescript/prefer-as-const": "error",
  "typescript/prefer-namespace-keyword": "error",
  "typescript/triple-slash-reference": "error",
};

/**
 * `typescript-eslint.recommendedTypeChecked`, as converted by `@oxlint/migrate`
 */
const tseslintRecommendedTypeChecked: DummyRuleMap = {
  "no-implied-eval": "off",
  "no-throw-literal": "off",
  "prefer-promise-reject-errors": "off",
  "require-await": "off",
  "typescript/await-thenable": "error",
  "typescript/no-array-delete": "error",
  "typescript/no-base-to-string": "error",
  "typescript/no-duplicate-type-constituents": "error",
  "typescript/no-floating-promises": "error",
  "typescript/no-for-in-array": "error",
  "typescript/no-implied-eval": "error",
  "typescript/no-misused-promises": "error",
  "typescript/no-redundant-type-constituents": "error",
  "typescript/no-unnecessary-type-assertion": "error",
  "typescript/no-unsafe-argument": "error",
  "typescript/no-unsafe-assignment": "error",
  "typescript/no-unsafe-call": "error",
  "typescript/no-unsafe-enum-comparison": "error",
  "typescript/no-unsafe-member-access": "error",
  "typescript/no-unsafe-return": "error",
  "typescript/no-unsafe-unary-minus": "error",
  "typescript/only-throw-error": "error",
  "typescript/prefer-promise-reject-errors": "error",
  "typescript/require-await": "error",
  "typescript/restrict-plus-operands": "error",
  "typescript/restrict-template-expressions": "error",
  "typescript/unbound-method": "error",
};

/**
 * `typescript-eslint.stylisticTypeChecked`, as converted by `@oxlint/migrate`
 */
const tseslintStylisticTypeChecked: DummyRuleMap = {
  "no-empty-function": "error",
  "typescript/adjacent-overload-signatures": "error",
  "typescript/array-type": "error",
  "typescript/ban-tslint-comment": "error",
  "typescript/class-literal-property-style": "error",
  "typescript/consistent-generic-constructors": "error",
  "typescript/consistent-indexed-object-style": "error",
  "typescript/consistent-type-assertions": "error",
  "typescript/consistent-type-definitions": "error",
  "typescript/dot-notation": "error",
  "typescript/no-confusing-non-null-assertion": "error",
  "typescript/no-inferrable-types": "error",
  "typescript/non-nullable-type-assertion-style": "error",
  "typescript/prefer-find": "error",
  "typescript/prefer-for-of": "error",
  "typescript/prefer-function-type": "error",
  "typescript/prefer-includes": "error",
  "typescript/prefer-nullish-coalescing": "error",
  "typescript/prefer-regexp-exec": "error",
  "typescript/prefer-string-starts-ends-with": "error",
};

export default defineConfig({
  ignorePatterns: [
    ".next/**",
    ".react-email/**",
    "dist/**",
    // from eslint-config-next
    "out/**",
    "build/**",
    "next-env.d.ts",
  ],
  options: { typeAware: true, reportUnusedDisableDirectives: "warn" },
  plugins: ["nextjs", "react", "import", "jsx-a11y", "typescript"],
  // disable oxlint's default rule set for now
  categories: { correctness: "off" },
  env: { builtin: true, browser: true, node: true },
  rules: nextCoreWebVitals,
  overrides: [
    {
      files: ["**/*.ts", "**/*.tsx"],
      rules: {
        ...tseslintRecommended,
        ...tseslintRecommendedTypeChecked,
        ...tseslintStylisticTypeChecked,
        "typescript/no-deprecated": "warn",
        "typescript/array-type": "off",
        "typescript/consistent-type-definitions": "off",
        "typescript/consistent-type-imports": [
          "warn",
          { prefer: "type-imports", fixStyle: "inline-type-imports" },
        ],
        "no-unused-vars": [
          "warn",
          {
            args: "all",
            argsIgnorePattern: "^_",
            caughtErrors: "all",
            caughtErrorsIgnorePattern: "^_",
            destructuredArrayIgnorePattern: "^_",
            varsIgnorePattern: "^_",
            ignoreRestSiblings: true,
          },
        ],
        "typescript/require-await": "off",
        "typescript/no-misused-promises": [
          "error",
          { checksVoidReturn: { attributes: false } },
        ],
        ...allowImportsFrom("none"),
      },
    },
    {
      files: ["src/db/**/*.ts", "src/db/**/*.tsx"],
      rules: allowImportsFrom("prisma"),
    },
    {
      files: ["src/components/ui/**/*.ts", "src/components/ui/**/*.tsx"],
      rules: allowImportsFrom("radix"),
    },
    {
      files: ["src/lib/routing/*.ts", "src/lib/routing/*.tsx"],
      rules: allowImportsFrom("nextBuiltins"),
    },
    {
      files: ["src/emails/**/*.ts", "src/emails/**/*.tsx"],
      rules: allowImportsFrom("emails"),
    },
  ],
});
