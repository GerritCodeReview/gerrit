/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * highlight.js definition for the protocol buffer text format
 * (text/x-text-proto).
 *
 * @see https://protobuf.dev/reference/protobuf/textformat-spec/
 */
export default function (hljs) {
  // A field name is followed by ':', or by '{' or '<' for message values.
  // Extension and Any field names are bracketed and may contain URL
  // characters and spaces, e.g. [ com.example.ext ] or
  // [type.googleapis.com/com.example.Message].
  const FIELD_NAME = {
    scope: 'attr',
    match: /(\[[\w\s./%~-]+\]|[A-Za-z_]\w*)(?=\s*[:{<])/,
    relevance: 0,
  };

  return {
    name: 'Protocol Buffer Text Format',
    keywords: {
      literal: 'true false True False',
    },
    contains: [
      hljs.HASH_COMMENT_MODE,
      hljs.QUOTE_STRING_MODE,
      hljs.APOS_STRING_MODE,
      FIELD_NAME,
      hljs.C_NUMBER_MODE,
    ],
  };
}
