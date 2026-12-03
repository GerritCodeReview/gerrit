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
 * Full-text predicate that matches in memory with the {@link FullTextMatcher} of an index, so that
 * it agrees with that index.
 *
 * <p>It keeps the field, operator and value of the replaced predicate, so indexes translate it into
 * the same query.
 */
public final class FullTextPredicate<I> extends IndexPredicate<I> {
  /**
   * Queries the index when the matcher cannot decide in memory.
   *
   * <p>The answer comes from the indexed version of the document, which can be older than the one
   * in memory, so the result still agrees with a search.
   */
  @FunctionalInterface
  public interface IndexFallback<I> {
    /**
     * Returns whether the indexed version of {@code doc} matches {@code predicate}.
     *
     * @param predicate the predicate before the rewrite. It never calls this fallback, so there is
     *     no recursion. Its in-memory match is the simplified one, so query the index instead.
     */
    boolean match(IndexPredicate<I> predicate, I doc);
  }

  /**
   * Replaces each full-text leaf of {@code predicate} with one that matches through {@code
   * matcher}.
   *
   * <p>Documents for which the matcher returns {@link FullTextMatcher.Result#NEEDS_INDEX} are
   * decided by the simplified matcher of {@link IndexPredicate#match(Object)}, so they can still
   * disagree with the index.
   *
   * @return {@code predicate} itself if it has no full-text leaves.
   * @throws QueryParseException if the matcher rejects the value of a leaf.
   * @throws IllegalArgumentException if a full-text leaf is inside an {@link IndexedQuery}, which
   *     cannot be copied with new children. Rewrite before building index queries.
   */
  public static <I> Predicate<I> rewrite(Predicate<I> predicate, FullTextMatcher matcher)
      throws QueryParseException {
    return rewrite(predicate, matcher, IndexPredicate::match);
  }

  /**
   * Replaces each full-text leaf of {@code predicate} with one that matches through {@code
   * matcher}.
   *
   * @param indexFallback decides documents for which the matcher returns {@link
   *     FullTextMatcher.Result#NEEDS_INDEX}.
   * @return {@code predicate} itself if it has no full-text leaves.
   * @throws QueryParseException if the matcher rejects the value of a leaf.
   * @throws IllegalArgumentException if a full-text leaf is inside an {@link IndexedQuery}, which
   *     cannot be copied with new children. Rewrite before building index queries.
   */
  // Unchanged children keep their identity, which tells whether one was rewritten.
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
