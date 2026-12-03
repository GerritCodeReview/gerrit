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

import static com.google.common.truth.Truth.assertThat;
import static com.google.gerrit.testing.GerritJUnit.assertThrows;

import com.google.common.collect.Iterables;
import com.google.gerrit.index.FullTextMatcher;
import com.google.gerrit.index.IndexedField;
import com.google.gerrit.index.SchemaFieldDefs.SchemaField;
import java.util.ArrayList;
import java.util.List;
import org.junit.Test;

public class FullTextPredicateTest {
  private static final IndexedField<String, String> TEXT_FIELD =
      IndexedField.<String>stringBuilder("Text").build(doc -> doc);
  private static final IndexedField<String, String>.SearchSpec FULL_TEXT =
      TEXT_FIELD.fullText("text");
  private static final IndexedField<String, String>.SearchSpec EXACT = TEXT_FIELD.exact("exact");

  /**
   * Matches documents equal to the value, rejects "rejected" and leaves "undecided" to the index.
   */
  private static final FullTextMatcher WHOLE_VALUE_MATCHER =
      value -> {
        if (value.equals("rejected")) {
          throw new QueryParseException("rejected");
        }
        return values -> {
          if (Iterables.contains(values, "undecided")) {
            return FullTextMatcher.Result.NEEDS_INDEX;
          }
          return Iterables.contains(values, value)
              ? FullTextMatcher.Result.MATCH
              : FullTextMatcher.Result.NO_MATCH;
        };
      };

  private final List<String> docsSentToIndex = new ArrayList<>();
  private final List<IndexPredicate<String>> predicatesSentToIndex = new ArrayList<>();

  /** Records what reached the index and matches all documents. */
  private final FullTextPredicate.IndexFallback<String> indexFallback =
      (predicate, doc) -> {
        predicatesSentToIndex.add(predicate);
        docsSentToIndex.add(doc);
        return true;
      };

  private static class TestIndexPredicate extends IndexPredicate<String> {
    TestIndexPredicate(SchemaField<String, ?> field, String value) {
      super(field, value);
    }
  }

  @Test
  public void fullTextLeafMatchesThroughMatcher() throws Exception {
    // The default matcher splits on spaces and would match "a b c".
    Predicate<String> original = new TestIndexPredicate(FULL_TEXT, "a b");

    Predicate<String> rewritten = rewrite(original);

    assertThat(rewritten).isInstanceOf(FullTextPredicate.class);
    IndexPredicate<String> rewrittenLeaf = (IndexPredicate<String>) rewritten;
    assertThat(rewrittenLeaf.getField()).isSameInstanceAs(FULL_TEXT);
    assertThat(rewrittenLeaf.getOperator()).isEqualTo("text");
    assertThat(rewrittenLeaf.getValue()).isEqualTo("a b");
    assertThat(rewrittenLeaf.match("a b")).isTrue();
    assertThat(rewrittenLeaf.match("a b c")).isFalse();
  }

  @Test
  public void otherLeavesAreKept() throws Exception {
    Predicate<String> exact = new TestIndexPredicate(EXACT, "a b");
    Predicate<String> tree = Predicate.and(exact, Predicate.not(exact));

    assertThat(rewrite(exact)).isSameInstanceAs(exact);
    assertThat(rewrite(tree)).isSameInstanceAs(tree);
  }

  @Test
  public void nestedFullTextLeavesAreRewritten() throws Exception {
    Predicate<String> exact = new TestIndexPredicate(EXACT, "x");
    Predicate<String> fullText = new TestIndexPredicate(FULL_TEXT, "a b");
    Predicate<String> tree = Predicate.or(exact, Predicate.not(fullText));

    Predicate<String> rewritten = rewrite(tree);

    assertThat(rewritten).isInstanceOf(OrPredicate.class);
    assertThat(rewritten.getChild(0)).isSameInstanceAs(exact);
    assertThat(rewritten.getChild(1)).isInstanceOf(NotPredicate.class);
    assertThat(rewritten.getChild(1).getChild(0)).isInstanceOf(FullTextPredicate.class);
    assertThat(rewritten.asMatchable().match("a b")).isFalse();
    assertThat(rewritten.asMatchable().match("a b c")).isTrue();
  }

  @Test
  public void rewrittenLeafIsNotRewrittenAgain() throws Exception {
    Predicate<String> rewritten = rewrite(new TestIndexPredicate(FULL_TEXT, "a"));

    assertThat(rewrite(rewritten)).isSameInstanceAs(rewritten);
  }

  @Test
  public void rejectedValueFailsRewrite() {
    Predicate<String> tree =
        Predicate.or(
            new TestIndexPredicate(FULL_TEXT, "a"), new TestIndexPredicate(FULL_TEXT, "rejected"));

    QueryParseException thrown = assertThrows(QueryParseException.class, () -> rewrite(tree));
    assertThat(thrown).hasMessageThat().isEqualTo("rejected");
  }

  @Test
  public void undecidedDocumentIsMatchedByIndex() throws Exception {
    Predicate<String> original = new TestIndexPredicate(FULL_TEXT, "a");
    Predicate<String> rewritten = rewrite(original);

    assertThat(rewritten.asMatchable().match("a")).isTrue();
    assertThat(rewritten.asMatchable().match("b")).isFalse();
    assertThat(docsSentToIndex).isEmpty();
    assertThat(rewritten.asMatchable().match("undecided")).isTrue();
    assertThat(docsSentToIndex).containsExactly("undecided");
    // Passing the rewritten predicate would recurse into the fallback.
    assertThat(Iterables.getOnlyElement(predicatesSentToIndex)).isSameInstanceAs(original);
  }

  @Test
  public void undecidedDocumentIsMatchedBySimplifiedMatcherWithoutFallback() throws Exception {
    Predicate<String> matchingQuery =
        FullTextPredicate.rewrite(
            new TestIndexPredicate(FULL_TEXT, "undecided"), WHOLE_VALUE_MATCHER);
    Predicate<String> otherQuery =
        FullTextPredicate.rewrite(new TestIndexPredicate(FULL_TEXT, "a"), WHOLE_VALUE_MATCHER);

    assertThat(matchingQuery.asMatchable().match("undecided")).isTrue();
    assertThat(otherQuery.asMatchable().match("undecided")).isFalse();
    // The matcher still decides other documents.
    assertThat(otherQuery.asMatchable().match("a")).isTrue();
    assertThat(otherQuery.asMatchable().match("a b")).isFalse();
  }

  private Predicate<String> rewrite(Predicate<String> predicate) throws QueryParseException {
    return FullTextPredicate.rewrite(predicate, WHOLE_VALUE_MATCHER, indexFallback);
  }
}
