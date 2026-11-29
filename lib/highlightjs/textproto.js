/**
 * @license
 * Copyright (C) 2026 The Android Open Source Project
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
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
  // characters, e.g. [com.example.ext] or
  // [type.googleapis.com/com.example.Message]. The \b keeps matching linear
  // on long unquoted tokens.
  const FIELD_NAME = {
    scope: 'attr',
    match: /(\[[\w \t./%~-]+\]|\b[A-Za-z_]\w*)(?=\s*[:{<])/,
    relevance: 0,
  };

  // PolyGerrit highlights with ignoreIllegals, which disables the newline
  // check of hljs.QUOTE_STRING_MODE. End strings and escapes at the end of
  // the line so that a stray quote doesn't color the rest of the file.
  const ESCAPE = {begin: /\\./, relevance: 0};
  const DOUBLE_QUOTED = {
    scope: 'string',
    begin: '"',
    end: /"|$/,
    contains: [ESCAPE],
  };
  const SINGLE_QUOTED = {
    scope: 'string',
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
      hljs.HASH_COMMENT_MODE,
      DOUBLE_QUOTED,
      SINGLE_QUOTED,
      FIELD_NAME,
      hljs.C_NUMBER_MODE,
    ],
  };
}
