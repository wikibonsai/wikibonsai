# Contributing

The following are the baseline expectations of `wikibonsai` projects. Divergences are noted in the corresponding `CONTRIBUTING.md` of the project in question. This doc has two halves: [running the project](#running-the-project) is the manual for the tooling, and [code rules](#code-rules) is what your code must satisfy.

## running the project

Clone any repo:

```bash
$ git clone https://github.com/wikibonsai/<repo-name>
```

### node / typescript / javascript

Install:

```bash
$ yarn install
```

Build, or rebuild (which cleans the build files first):

```bash
$ yarn build
$ yarn rebuild
```

Test, or target specific scenarios:

```bash
$ yarn test
$ yarn test -g 'general test scenario; specific test scenario;'
```

Test a local install by adding the built files directly:

```bash
$ yarn add /path/to/build/files
```

Lint and format (both read-only; `format:fix` writes the fixes):

```bash
$ yarn lint
$ yarn format
$ yarn format:fix
```

Continuous integration runs tests, linters, and formatters, which should all come up green before merging to main or publishing:

```bash
$ yarn ci
```

Publish an npm package ([yarn publish docs](https://classic.yarnpkg.com/lang/en/docs/cli/publish/)): test the project, (re)build it, publish, then copy the build into the `releases/` dir (not tracked in the repo):

```bash
$ yarn publish
```

### python

For python packages (e.g. `aiml/growmo`). Install dependencies:

```bash
$ pip install -r requirements.txt
```

Run the server:

```bash
$ uvicorn src.main:app --reload
```

Run tests:

```bash
$ pytest
```

### gem / ruby

Install dependencies, or a local gem by path:

```bash
$ bundle install
$ bundle install --local /path/to/gem
```

Run tests:

```bash
$ bundle exec rspec spec
```

Build:

```bash
$ bundle exec rake build
```

Install a local gem for debugging:

```bash
$ gem 'gem-name'; path: /path/to/gem/
```

Run a jekyll project:

```bash
$ bundle exec jekyll serve --trace
```

Release to rubygems:

```bash
$ bundle exec rake release
```

## code rules

What your code must satisfy. Each rule notes how it is held: `(enforced: <rule>)` means the toolchain checks it, `(convention)` means it is upheld by review.

### imports

`@wikibonsai` packages, and stateless op-libs generally (flat verb collections like `scan`, `load`, `search`), use the namespace form aliased to the package's first segment, so the package name travels with the call site and generic verbs do not collide:

```ts
import * as wikirefs from '@wikibonsai/wikirefs';
import * as semtree from '@wikibonsai/semtree';

wikirefs.scan(content);
semtree.create('index', content);
```

Factory or stateful packages (e.g. `caudex`) use named imports instead:

```ts
import { create } from 'caudex';
```

(enforced: `wb/import-style`.)

Group imports into three contiguous tiers, in order: node builtins and third-party packages first, then `@wikibonsai/*` packages, then local (relative) imports.

```ts
import { readFileSync } from 'fs';                 // builtins / third-party
import * as wikirefs from '@wikibonsai/wikirefs';  // @wikibonsai
import { CONST } from './lib/var/const';           // local
```

(enforced: `wb/import-order`.)

### types

Every binding, parameter, and return on the `src/` surface carries a statically declared type; nothing is left to inference. Test scaffolding is exempt. (enforced: `@typescript-eslint/typedef` + `explicit-function-return-type`; canonical in CLAUDE.md "always use explicit types".)

A type lives with the module that owns it, and `index.ts` re-exports it explicitly alongside that module's functions (same contract as [exports](#exports)). `Embeddable` sits in `media.ts` next to `checkEmbeddable`; `Motif` in `motif.ts`. The type ships with the logic that produces it, so the two stay reviewable together.

Reserve a package's `types.ts` for genuinely cross-module shared shapes: a vocabulary several siblings depend on with no single natural home (e.g. `DocTypeData`, `AttrType`). Do not treat it as a catch-all; a `types.ts` that accretes every interface drifts and goes stale, and it must never hold runtime values (those belong in `const.ts`).

Shapes shared across packages are not a `types.ts` concern at all; they belong in `@wikibonsai/kernel-contract`, the ecosystem's shared vocabulary. (enforced: `type-placement` flags a `types.ts` type that one or zero modules import.)

### formatting

Formatting is applied by `yarn format` (`@stylistic` eslint rules; `yarn format:fix` writes). The house style:

- two-space indentation (switch cases indented one further level).
- single quotes (escape only to avoid backslashes).
- semicolons always.
- trailing commas on multi-line literals.
- a final newline at end of file, and no trailing whitespace.
- at most two consecutive blank lines.

Multi-line strings: an interior newline belongs inside a `+` string concatenation, never inside a single quoted literal. (enforced: the `@stylistic` set + `wb/no-interior-newline`.)

### comments

Keep a comment block to roughly a dozen lines at most, and move anything longer into a README, jsdoc, or spec doc. A comment describes the code as it stands now, not how it got here. Drop phrasings like "moved to", "was previously", or "retired", because git history already keeps that record. (enforced: `wb/comment-block-length`; canonical in CLAUDE.md / `design--claude-rules.md`.)

Public exports carry a doc comment stating their intent and contract. (convention.)

### functions

An exported function that edits content takes its data LAST, after the edit descriptors, e.g. `renameFileName(oldName, newName, content)`. (enforced: `wb/edit-param-order`.)

### exports

A package's public API is an explicit, curated contract declared in `index.ts`: re-export named symbols, never `export *`.

```ts
// index.ts: the package-public surface
export { getVal, setVal, updateVal } from './lib/attr/attrs';
export type { AttrType, AttrTypeData } from './lib/types';
```

There are two distinct levels, and they must stay separate:

- a module-level `export` is intra-package visibility: a sibling module may import it (e.g. `attrs.ts` importing `yamlGetVal` from `./yaml`).
- `index.ts` is the package-public surface: what consumers get from the package root.

`export *` collapses the two: any helper a sibling needs becomes public the moment it is exported, so internals leak and the public API drifts by accident. The explicit list keeps helpers sibling-visible without publishing them, and makes the whole public surface reviewable in one file, so widening the API is a deliberate edit to `index.ts`.

Consumers import from the package root (`@wikibonsai/<pkg>`), never from file subpaths (`.../lib/...`). (enforced: `no-restricted-syntax` bans `ExportAllDeclaration` in `src/index.ts`; the rule catches the form, this section is the intent.)

### tests

Libraries and packages keep a `test/` directory at the sibling level to `src/`, with this folder structure:

```bash
- test/
    - unit/ (unit test all vars/functions)
    - e2e/  (end-to-end tests that exercise full code paths)
    - api/  (illustrate what apis accomplish for users)
    - feat/ (illustrate realistic use-cases the api is used under)
```

Where possible, prefer parametrized tests with data fed into test runners:

```ts
// one curried runner owns the assertion mechanics...
const testSlug = (params: { content: string, expd: string }) => () => {
  const actl: string = slugify(params.content);
  assert.strictEqual(actl, params.expd);
};

describe('slugify', () => {

  // ...so each case is a one-liner: a description + its declared data, no test body
  it('lowercase',       testSlug({ content: 'MyNote',  expd: 'mynote' }));
  it('space to dash',   testSlug({ content: 'my note', expd: 'my-note' }));

});
```

(See regex tests in [`wikirefs`](https://github.com/wikibonsai/wikirefs/blob/main/test/regex.spec.ts) or [`caml`](https://github.com/wikibonsai/caml-mkdn/blob/main/test/regex.spec.ts).)

Pad with a blank line between describe/it blocks. (enforced: `wb/padded-spec-blocks`.)

```ts
// ✅
describe('test', () => {

  it('tests something', () => {
    expect(results).toEqual(true);
  });

});

// ❌
describe('test', () => {
  it('tests something', () => {
    expect(results).toEqual(true);
  });
});
```

The outer describe matches the filename. (convention.)

```ts
// for 'filename.spec.ts'

// ✅
describe('filename', () => {
});

// ❌
describe('test something', () => {
});
```

Break up test names into categorical describe blocks, where the test case names outline the feature or function hierarchy, split by semicolons, with optional further description after:

```ts
describe('test', () => {

  it('tests something', () => {
    expect(results).toEqual(true);
  });

  it('tests something', () => {
    expect(results).toEqual(true);
  });

});

describe('test', () => {

  it('tests something', () => {
    expect(results).toEqual(true);
  });

  it('tests something', () => {
    expect(results).toEqual(true);
  });

});
```

(See [wikirefs-spec test cases](https://github.com/wikibonsai/wikirefs/tree/main/spec/cases) and [caml-spec](https://github.com/wikibonsai/caml-spec/tree/main/spec/cases) for reference.)

`test/before.spec.ts` logs the package's own suite preamble (a `  <shortName> tests` line) so a fleet-wide run labels which package is reporting. (enforced: `before-spec`.)

### dependencies

Reuse regex, constants, and other utilities from base packages rather than re-implementing them, so long as it does not pull in an extraneous dependency. Depend vertically, never sideways or circularly:

```
wikirefs (base)   →  marked-/markdown-it-/remark-wikirefs (parsers)  →  apps / ssgs
caml-mkdn (base)  →  marked-/markdown-it-/remark-caml (parsers)      →  apps / ssgs
```

A wikirefs parser already depends on the base `wikirefs` lib, so it should reuse `wikirefs.RGX` / `wikirefs.CONST` / `wikirefs.slugify` instead of hand-rolling them. But a `*-caml` parser must not add a `wikirefs` dependency just to borrow a regex; caml parsers stay standalone (they depend only on `caml-mkdn`), so they duplicate the small bit of logic instead. Duplicate before you couple sideways.
