// minimal textmate grammar for CAML (`: key :: value`) code fences, registered
// with shiki in markdown.ts. Keys color as tags, `::` as an operator; values stay
// plain except quoted strings and [[wikirefs]] (scopes chosen for the github themes).

import type { LanguageRegistration } from 'shiki';

export const camlGrammar: LanguageRegistration = {
  name: 'caml',
  scopeName: 'source.caml',
  patterns: [{ include: '#attr' }, { include: '#wikiref' }],
  repository: {
    attr: {
      begin: '^(\\s*)(:)\\s*([^:\\n]+?)\\s*(::)',
      beginCaptures: {
        '2': { name: 'punctuation.definition.annotation.caml' },
        '3': { name: 'entity.name.tag.caml' },
        '4': { name: 'keyword.operator.assignment.caml' },
      },
      end: '$',
      patterns: [{ include: '#wikiref' }, { include: '#string' }],
    },
    wikiref: {
      match: '(\\[\\[)([^\\]|#]+)((?:#[^\\]|]*)?)((?:\\|[^\\]]*)?)(\\]\\])',
      captures: {
        '1': { name: 'punctuation.definition.tag.caml' },
        '2': { name: 'string.other.link.caml' },
        '3': { name: 'string.other.link.fragment.caml' },
        '4': { name: 'string.unquoted.label.caml' },
        '5': { name: 'punctuation.definition.tag.caml' },
      },
    },
    string: {
      match: '"[^"\\n]*"',
      name: 'string.quoted.double.caml',
    },
  },
};
