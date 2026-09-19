# Contributing

The following are the basic expectations of `wikibonsai` projects. Divergences will be noted in the corresponding `CONTRIBUTING.md` of other projects.

## clone

```bash
$ git clone https://github.com/wikibonsai/<repo-name>
```

## node / typescript / javascript

### install

```bash
$ yarn install
```

### build

```bash
$ yarn build
```

### rebuild

will clean/rm build files and rebuild the project.

```bash
$ yarn rebuild
```

### test

```bash
$ yarn test
```

### test local install

```bash
$ yarn add /path/to/build/files
```

### test commands

Basic:

```bash
$ yarn test
```

Targeted:

```bash
$ yarn test -g 'general test scenario; specific test scenario;'
```

### [publish] npm package

1. Test project (see 'test' above).

2. (Re)Build project (see '(re)build' above).

3. Publish package.

```bash
yarn publish
```

4. Copy build into `releases/` dir (not in repo).

## python

#todo

## gem / ruby

### Install local dependencies:

```
$ bundle install --local /path/to/gem
```

### Install dependencies:

```
$ bundle install
```

### Run tests:

```
$ bundle exec rspec spec
```

### Build project:

```
$ bundle exec rake build
```

### Install local gem for debugging:

```
gem 'gem-name'; path: /path/to/gem/
```

### Run jekyll project:

```
$ bundle exec jekyll serve --trace
```

### Release to rubygems:

```
$ bundle exec rake release
```

[publish]: <https://classic.yarnpkg.com/lang/en/docs/cli/publish/>

## formatting

### code

- imports
    - stateless op-libs (flat verb collections: `scan`, `load`, `search`...) → namespace import, so the package name travels with the call site and generic verbs don't collide:

      ```ts
      import * as wikirefs from 'wikirefs';

      wikirefs.scan(content);
      ```

    - factory/stateful packages (e.g. `caudex`) → named imports:

      ```ts
      import { create } from 'caudex';
      ```

- #todo
    - `.prettierrc`
    - jsdoc strings?

### tests

Prefer test runners with data test declarations where possible.

(See regex tests in [`wikirefs`](https://github.com/wikibonsai/wikirefs/blob/main/test/regex.spec.ts) or [`caml`](https://github.com/wikibonsai/caml-mkdn/blob/main/test/regex.spec.ts))

```ts
// one curried runner owns the assertion mechanics...
const testSlug = (params: { content: string, expd: string }) => () => {
  const actl: string = slugify(params.content);
  assert.strictEqual(actl, params.expd);
};

describe('slugify', () => {

  // ...so each case is a one-liner: a description + its declared data, no test body
  it('lowercase',       testSlug({ content: 'MyNote',  expd: 'mynote' }));
  it('space -> dash',   testSlug({ content: 'my note', expd: 'my-note' }));

});
```

Pad with a blank line between describe/it blocks.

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

Outer describe should match the filename

```ts
// for 'filename.spec.ts'

// ✅
describe('filename', () => {
});

// ❌
describe('test something', () => {
});
```

Break up test names into categorical describe blocks where test case names outline feature/function hierarchy descriptions split by semi-colons with optionally more description after if necessary.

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

(See [wikirefs-spec test cases](https://github.com/wikibonsai/wikirefs/tree/main/spec/cases) and [caml-spec](https://github.com/wikibonsai/caml-spec/tree/main/spec/cases) for reference)


## dependencies

Reuse regex, constants, and other utilities from base packages rather than re-implementing them — **so long as it doesn't pull in an extraneous dependency**. Depend *vertically*, never sideways or circularly:

```
wikirefs (base)   →  marked-/markdown-it-/remark-wikirefs (parsers)  →  apps / ssgs
caml-mkdn (base)  →  marked-/markdown-it-/remark-caml (parsers)      →  apps / ssgs
```

A wikirefs parser already depends on the base `wikirefs` lib, so it *should* reuse `wikirefs.RGX` / `wikirefs.CONST` / `wikirefs.slugify` instead of hand-rolling them. But a `*-caml` parser must **not** add a `wikirefs` dependency just to borrow a regex — caml parsers stay standalone (they depend only on `caml-mkdn`), so they duplicate the small bit of logic instead. Duplicate before you couple sideways.

