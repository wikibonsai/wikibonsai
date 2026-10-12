# Contributing

The following are the baseline expectations of `wikibonsai` projects. Divergences are noted in the corresponding `CONTRIBUTING.md` of the project in question. This doc has two halves: [running the project](#running-the-project) is the manual for the tooling, and [code rules](#code-rules) is what your code must satisfy.

## running the project

Clone any repo:

```bash
$ git clone https://github.com/wikibonsai/<repo-name>
```

### node / typescript / javascript

The node toolchain and its code rules are canonical in the soil-kit README ([`base/soil-kit/README.md`](https://github.com/wikibonsai/soil-kit#code-rules)); the commands below are the day-to-day surface.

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

The node / TypeScript code rules live in the soil-kit toolchain README: [`base/soil-kit/README.md`](https://github.com/wikibonsai/soil-kit#code-rules). The sections above cover project-wide and non-node guidance (python, gem/ruby); per-project divergences are noted in each repo's own `CONTRIBUTING.md`.
