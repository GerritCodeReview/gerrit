/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {
  HighlightJS,
  HighlightJSLanguage,
  HighlightJSMode,
} from '../../types/types';

// Same as hljs.C_NUMBER_RE, for Highlight.js builds that don't expose
// C_NUMBER_MODE.
const C_NUMBER_RE =
  '(-?)(\\b0[xX][a-fA-F0-9]+|(\\b\\d+(\\.\\d*)?|\\.\\d+)([eE][-+]?\\d+)?)';

/**
 * Highlight.js grammar for the protocol buffer text format
 * (text/x-text-proto), see
 * https://protobuf.dev/reference/protobuf/textformat-spec/.
 *
 * Uses `className` and `begin` (rather than `scope` and `match`) for
 * Highlight.js v10 and v11 compatibility.
 */
export function textprotoLanguage(hljs: HighlightJS): HighlightJSLanguage {
  const hashCommentMode: HighlightJSMode = hljs.HASH_COMMENT_MODE ?? {
    className: 'comment',
    begin: '#',
    end: '$',
  };
  const cNumberMode: HighlightJSMode = hljs.C_NUMBER_MODE ?? {
    className: 'number',
    begin: C_NUMBER_RE,
    relevance: 0,
  };

  // A field name is followed by ':', or by '{' or '<' for message values.
  // Extension and Any field names are bracketed and may contain URL
  // characters, e.g. [com.example.ext] or
  // [type.googleapis.com/com.example.Message]. The \b keeps matching linear
  // on long unquoted tokens.
  const FIELD_NAME: HighlightJSMode = {
    className: 'attr',
    begin: /(\[[\w \t./%~-]+\]|\b[A-Za-z_]\w*)(?=\s*[:{<])/,
    relevance: 0,
  };

  // The syntax worker highlights with ignoreIllegals, which disables the
  // usual `illegal: '\n'` guard on strings. End strings and escapes at the
  // end of the line so that a stray quote doesn't color the rest of the file.
  const ESCAPE: HighlightJSMode = {begin: /\\./, relevance: 0};
  const DOUBLE_QUOTED: HighlightJSMode = {
    className: 'string',
    begin: '"',
    end: /"|$/,
    contains: [ESCAPE],
  };
  const SINGLE_QUOTED: HighlightJSMode = {
    className: 'string',
    begin: "'",
    end: /'|$/,
    contains: [ESCAPE],
  };

  return {
    name: 'Protocol Buffer Text Format',
    keywords: {
      literal: 'true false True False',
    },
    contains: [
      hashCommentMode,
      DOUBLE_QUOTED,
      SINGLE_QUOTED,
      FIELD_NAME,
      cNumberMode,
    ],
  };
}
