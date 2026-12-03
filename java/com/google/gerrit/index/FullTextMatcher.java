// Copyright (C) 2026 The Android Open Source Project
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
// http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

package com.google.gerrit.index;

import com.google.gerrit.index.query.QueryParseException;

/**
 * Matches full-text fields in memory like the index does. Apply it with {@link
 * com.google.gerrit.index.query.FullTextPredicate#rewrite}.
 */
public interface FullTextMatcher {
  enum Result {
    MATCH,
    NO_MATCH,
    /** Cannot be decided in memory. */
    NEEDS_INDEX
  }

  /** A query value analyzed by the index. */
  interface Phrase {
    /** Matches the values of a field, given in any order. */
    Result match(Iterable<String> values);
  }

  /**
   * Analyzes a query value like the index does.
   *
   * @throws QueryParseException if the index rejects the value.
   */
  Phrase parse(String value) throws QueryParseException;
}
