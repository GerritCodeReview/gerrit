/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {HighlightJS} from '../types/types';

/**
 * Highlight.js grammar for Emboss (.emb) binary data definitions.
 *
 * Adapted from https://github.com/google/emboss/commit/2bcf5ae89ee0932cb416e7c24e45e7f722d04e54
 * (integration/highlightjs/emboss.js). Uses `className` (rather than `scope`)
 * for Highlight.js v10 and v11 compatibility.
 */
export function embossLanguage(hljs: HighlightJS): Record<string, unknown> {
  const CAMEL_WORD = /\b[A-Z][A-Z0-9]*[a-z][a-zA-Z0-9]*\b/;
  const SHOUTY_WORD = /\b[A-Z][0-9]*[A-Z_][A-Z_0-9]*\b/;

  const HASH_COMMENT = hljs.HASH_COMMENT_MODE ?? {
    className: 'comment',
    begin: '#',
    end: '$',
  };
  const DASH_RUN = {begin: /-{3,}/, relevance: 0};
  const DOC_COMMENT = hljs.COMMENT
    ? // eslint-disable-next-line new-cap
      hljs.COMMENT(/--(?: |$)/, '$', {relevance: 0})
    : {className: 'comment', begin: /--(?: |$)/, end: '$', relevance: 0};

  const STRING = {
    className: 'string',
    begin: '"',
    end: '"',
    illegal: '\n',
    contains: [{begin: /\\[n\\"]/, relevance: 0}],
    relevance: 0,
  };

  const NUMBER = {
    className: 'number',
    variants: [
      {
        begin:
          /\b0x(?:[0-9a-fA-F]+|_?[0-9a-fA-F]{1,4}(?:_[0-9a-fA-F]{4})*|_?[0-9a-fA-F]{1,8}(?:_[0-9a-fA-F]{8})*)\b/,
      },
      {
        begin:
          /\b0b(?:[01]+|_?[01]{1,4}(?:_[01]{4})*|_?[01]{1,8}(?:_[01]{8})*)\b/,
      },
      {begin: /\b(?:[0-9]{1,3}(?:_[0-9]{3})+|[0-9]+)\b/},
    ],
    relevance: 0,
  };

  const UNIQUE_BUILTINS =
    /\$(?:is_statically_sized|lower_bound|max_size_in_bits|max_size_in_bytes|min_size_in_bits|min_size_in_bytes|size_in_bits|size_in_bytes|static_size_in_bits|upper_bound)\b/;

  const BUILTIN = {
    className: 'built_in',
    variants: [
      {begin: UNIQUE_BUILTINS, relevance: 2},
      {begin: /\$(?:max|present)(?=[ \t]*\()/, relevance: 2},
      {begin: /\$next\b/, relevance: 1},
      {begin: /\$[a-z][a-z0-9_]*\b/, relevance: 0},
    ],
  };

  // Zero-markup relevance boost for Emboss `[+size]` field location syntax.
  const FIELD_SIZE = {
    begin: /\[\+(?=[ \t]*[\w$(+-])/,
    relevance: 2,
  };

  const ATTRIBUTE_HEADER = {
    begin:
      /\[(?=[ \t]*(?:\([ \t]*[a-z][a-z_0-9]*[ \t]*\)[ \t]*)?(?:\$default\b[ \t]*)?[a-z][a-z_0-9]*[ \t]*:)/,
    end: /[:\n]/,
    excludeEnd: true,
    relevance: 0,
    contains: [
      {
        className: 'built_in',
        begin: /\$default\b/,
        relevance: 2,
      },
      {
        className: 'meta',
        begin: /\([ \t]*[a-z][a-z_0-9]*[ \t]*\)/,
        relevance: 2,
      },
      {
        className: 'attr',
        begin: /\b[a-z][a-z_0-9]*\b/,
        relevance: 0,
      },
    ],
  };

  const TYPE_DECLARATION = {
    beginKeywords: 'struct bits enum external',
    end: /[:(\n#]|--/,
    returnEnd: true,
    illegal: /[;{}]/,
    contains: [
      {
        className: 'title',
        begin: CAMEL_WORD,
        relevance: 0,
      },
    ],
  };

  const TYPE_NAME = {
    className: 'type',
    begin: CAMEL_WORD,
    relevance: 0,
  };

  const ENUM_VALUE = {
    className: 'literal',
    begin: SHOUTY_WORD,
    relevance: 0,
  };

  return {
    name: 'Emboss',
    aliases: ['emb'],
    illegal: /[;{}]/,
    keywords: {
      keyword: 'struct bits enum external import as if let',
      literal: 'true false',
      built_in: 'this',
    },
    contains: [
      HASH_COMMENT,
      DASH_RUN,
      DOC_COMMENT,
      STRING,
      FIELD_SIZE,
      ATTRIBUTE_HEADER,
      TYPE_DECLARATION,
      BUILTIN,
      NUMBER,
      TYPE_NAME,
      ENUM_VALUE,
    ],
  };
}

/**
 * Registers non-core Highlight.js language grammars bundled with PolyGerrit.
 * Safe to call repeatedly on the same Highlight.js instance.
 */
export function registerExtraSyntaxLanguages(hljs: HighlightJS): void {
  if (hljs.registerLanguage && !hljs.getLanguage('emboss')) {
    hljs.registerLanguage('emboss', embossLanguage);
  }
}
