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
 * Full-text predicate that matches in memory with the {@link FullTextMatcher} of an index. It keeps
 * the field, operator and value of the original, so indexes query it the same way.
 */
public final class FullTextPredicate<I> extends IndexPredicate<I> {
  /** Decides documents the matcher cannot, by querying the index. */
  @FunctionalInterface
  public interface IndexFallback<I> {
    /** Returns whether the indexed {@code doc} matches the original {@code predicate}. */
    boolean match(IndexPredicate<I> predicate, I doc);
  }

  /**
   * Like {@link #rewrite(Predicate, FullTextMatcher, IndexFallback)}, but the simplified matcher
   * decides documents that {@code matcher} cannot.
   */
  public static <I> Predicate<I> rewrite(Predicate<I> predicate, FullTextMatcher matcher)
      throws QueryParseException {
    return rewrite(predicate, matcher, IndexPredicate::match);
  }

  /**
   * Replaces each full-text leaf of {@code predicate} with one that matches through {@code
   * matcher}.
   *
   * @param indexFallback decides documents that {@code matcher} cannot.
   * @return {@code predicate} itself if it has no full-text leaves.
   * @throws QueryParseException if {@code matcher} rejects a value.
   * @throws IllegalArgumentException if a full-text leaf is inside an {@link IndexedQuery}. Rewrite
   *     before building index queries.
   */
  // Identity tells whether a child was rewritten.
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
