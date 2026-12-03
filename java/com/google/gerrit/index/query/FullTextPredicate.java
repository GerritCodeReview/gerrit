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
   * Replaces each full-text leaf of {@code predicate} with a predicate that matches through {@code
   * matcher}. Other predicates are kept as they are.
   *
   * @return {@code predicate} itself if it has no full-text leaves.
   * @throws QueryParseException if the matcher rejects the value of a full-text leaf.
   */
  // Unchanged children are returned as the same instance, so identity tells whether one changed.
  @SuppressWarnings("ReferenceEquality")
  public static <I> Predicate<I> rewrite(Predicate<I> predicate, FullTextMatcher matcher)
      throws QueryParseException {
    if (predicate instanceof IndexPredicate<I> indexPredicate
        && !(predicate instanceof FullTextPredicate)
        && indexPredicate.getType() == FieldType.FULL_TEXT) {
      return new FullTextPredicate<>(indexPredicate, matcher.parse(indexPredicate.getValue()));
    }
    if (predicate.getChildCount() == 0) {
      return predicate;
    }
    List<Predicate<I>> rewrittenChildren = new ArrayList<>(predicate.getChildCount());
    boolean isChildRewritten = false;
    for (Predicate<I> child : predicate.getChildren()) {
      Predicate<I> rewrittenChild = rewrite(child, matcher);
      isChildRewritten |= rewrittenChild != child;
      rewrittenChildren.add(rewrittenChild);
    }
    return isChildRewritten ? predicate.copy(rewrittenChildren) : predicate;
  }

  private final FullTextMatcher.Phrase phrase;

  private FullTextPredicate(IndexPredicate<I> original, FullTextMatcher.Phrase phrase) {
    super(original.getField(), original.getOperator(), original.getValue());
    this.phrase = phrase;
  }

  @Override
  public boolean match(I doc) {
    return phrase.matches(getValues(doc));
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
