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

package com.google.gerrit.index.query;

import static com.google.common.base.Preconditions.checkArgument;

import com.google.common.collect.ImmutableList;
import com.google.gerrit.index.FieldType;
import com.google.gerrit.index.FullTextMatcher;
import java.util.ArrayList;
import java.util.List;

/**
 * Full-text predicate that matches in memory with a {@link FullTextMatcher}, so that its results
 * agree with the index that provided the matcher.
 *
 * <p>The predicate keeps the field, operator and value of the predicate it replaces. Index
 * implementations therefore translate it into the same query as the original.
 */
public final class FullTextPredicate<I> extends IndexPredicate<I> {
  /**
   * Matches a full-text predicate against a document by querying the index. It is only called for
   * the rare documents that the matcher cannot decide in memory.
   *
   * <p>The answer comes from the indexed version of the document, which can be older than the
   * document in memory. Callers that use this predicate to agree with a search get the same answer
   * as the search.
   */
  @FunctionalInterface
  public interface IndexFallback<I> {
    /**
     * Returns whether the indexed version of {@code doc} matches {@code predicate}.
     *
     * @param predicate the full-text predicate as it was before the rewrite. It does not call this
     *     fallback, so the index may match it in memory without recursing. Its in-memory match uses
     *     the simplified matcher of {@link IndexPredicate}, so the fallback must query the index.
     */
    boolean match(IndexPredicate<I> predicate, I doc);
  }

  /**
   * Replaces each full-text leaf of {@code predicate} with a predicate that matches through {@code
   * matcher}. Other predicates are kept as they are.
   *
   * @param indexFallback decides the documents for which the matcher returns {@link
   *     FullTextMatcher.Result#NEEDS_INDEX}.
   * @return {@code predicate} itself if it has no full-text leaves.
   * @throws QueryParseException if the matcher rejects the value of a full-text leaf.
   * @throws IllegalArgumentException if a full-text leaf is inside an {@link IndexedQuery}. An
   *     {@code IndexedQuery} cannot be copied with new children, so rewrite the predicate before
   *     building index queries from it.
   */
  // Unchanged children are returned as the same instance, so identity tells whether one changed.
  @SuppressWarnings("ReferenceEquality")
  public static <I> Predicate<I> rewrite(
      Predicate<I> predicate, FullTextMatcher matcher, IndexFallback<I> indexFallback)
      throws QueryParseException {
    if (predicate instanceof IndexPredicate<I> indexPredicate
        && !(predicate instanceof FullTextPredicate)
        && indexPredicate.getType() == FieldType.FULL_TEXT) {
      return new FullTextPredicate<>(
          indexPredicate, matcher.parse(indexPredicate.getValue()), indexFallback);
    }
    if (predicate.getChildCount() == 0) {
      return predicate;
    }
    List<Predicate<I>> rewrittenChildren = new ArrayList<>(predicate.getChildCount());
    boolean isChildRewritten = false;
    for (Predicate<I> child : predicate.getChildren()) {
      Predicate<I> rewrittenChild = rewrite(child, matcher, indexFallback);
      isChildRewritten |= rewrittenChild != child;
      rewrittenChildren.add(rewrittenChild);
    }
    if (!isChildRewritten) {
      return predicate;
    }
    checkArgument(
        !(predicate instanceof IndexedQuery),
        "rewrite full-text predicates before building index queries: %s",
        predicate);
    return predicate.copy(rewrittenChildren);
  }

  private final IndexPredicate<I> original;
  private final FullTextMatcher.Phrase phrase;
  private final IndexFallback<I> indexFallback;

  private FullTextPredicate(
      IndexPredicate<I> original, FullTextMatcher.Phrase phrase, IndexFallback<I> indexFallback) {
    super(original.getField(), original.getOperator(), original.getValue());
    this.original = original;
    this.phrase = phrase;
    this.indexFallback = indexFallback;
  }

  @Override
  public boolean match(I doc) {
    return switch (phrase.match(getValues(doc))) {
      case MATCH -> true;
      case NO_MATCH -> false;
      case NEEDS_INDEX -> indexFallback.match(original, doc);
    };
  }

  @SuppressWarnings("unchecked")
  private Iterable<String> getValues(I doc) {
    Object value = getField().get(doc);
    if (value == null) {
      return ImmutableList.of();
    }
    if (getField().isRepeatable()) {
      return (Iterable<String>) value;
    }
    return ImmutableList.of((String) value);
  }
}
