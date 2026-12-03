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
 * Matches the values of a full-text field in memory the same way an index implementation matches
 * them when it is queried.
 *
 * <p>{@link com.google.gerrit.index.query.IndexPredicate#match(Object)} uses a simplified matcher
 * that does not depend on the index implementation. Callers that need in-memory results to agree
 * with a search can get a matcher from {@link Index#getFullTextMatcher()} and apply it with {@link
 * com.google.gerrit.index.query.FullTextPredicate#rewrite}.
 */
public interface FullTextMatcher {
  /** Result of matching a full-text query value against a document in memory. */
  enum Result {
    MATCH,
    NO_MATCH,
    /**
     * The matcher cannot decide in memory, so the index must determine whether the document
     * matches.
     */
    NEEDS_INDEX
  }

  /** A full-text query value that has been analyzed by the index implementation. */
  interface Phrase {
    /**
     * Matches a document whose full-text field has these values.
     *
     * @param values the values of the field, in any order.
     */
    Result match(Iterable<String> values);
  }

  /**
   * Analyzes a full-text query value the way the index does.
   *
   * @throws QueryParseException if the index rejects a query with this value.
   */
  Phrase parse(String value) throws QueryParseException;
}
