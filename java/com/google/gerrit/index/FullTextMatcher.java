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
 * Matches full-text fields in memory the way an index matches them in a query.
 *
 * <p>Unlike the simplified matcher of {@link
 * com.google.gerrit.index.query.IndexPredicate#match(Object)}, it agrees with the index. Get it
 * from {@link Index#getFullTextMatcher()} and apply it with {@link
 * com.google.gerrit.index.query.FullTextPredicate#rewrite}.
 */
public interface FullTextMatcher {
  /** Result of matching a query value against a document. */
  enum Result {
    MATCH,
    NO_MATCH,
    /** The matcher cannot decide in memory, so query the index. */
    NEEDS_INDEX
  }

  /** A query value analyzed by the index. */
  interface Phrase {
    /**
     * Matches a document whose field has these values.
     *
     * @param values the field values, in any order.
     */
    Result match(Iterable<String> values);
  }

  /**
   * Analyzes a query value the way the index does.
   *
   * @throws QueryParseException if the index rejects the value.
   */
  Phrase parse(String value) throws QueryParseException;
}
