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
import org.junit.Test;

public class FullTextPredicateTest {
  private static final IndexedField<String, String> TEXT_FIELD =
      IndexedField.<String>stringBuilder("Text").build(doc -> doc);
  private static final IndexedField<String, String>.SearchSpec FULL_TEXT =
      TEXT_FIELD.fullText("text");
  private static final IndexedField<String, String>.SearchSpec EXACT = TEXT_FIELD.exact("exact");

  /** Matches documents equal to the query value and rejects the value "rejected". */
  private static final FullTextMatcher WHOLE_VALUE_MATCHER =
      value -> {
        if (value.equals("rejected")) {
          throw new QueryParseException("rejected");
        }
        return values -> Iterables.contains(values, value);
      };

  private static class TestIndexPredicate extends IndexPredicate<String> {
    TestIndexPredicate(SchemaField<String, ?> field, String value) {
      super(field, value);
    }
  }

  @Test
  public void fullTextLeafMatchesThroughMatcher() throws Exception {
    // The default in-memory matcher splits on spaces, so it would match "a b c".
    Predicate<String> original = new TestIndexPredicate(FULL_TEXT, "a b");

    Predicate<String> rewritten = FullTextPredicate.rewrite(original, WHOLE_VALUE_MATCHER);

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

    assertThat(FullTextPredicate.rewrite(exact, WHOLE_VALUE_MATCHER)).isSameInstanceAs(exact);
    assertThat(FullTextPredicate.rewrite(tree, WHOLE_VALUE_MATCHER)).isSameInstanceAs(tree);
  }

  @Test
  public void nestedFullTextLeavesAreRewritten() throws Exception {
    Predicate<String> exact = new TestIndexPredicate(EXACT, "x");
    Predicate<String> fullText = new TestIndexPredicate(FULL_TEXT, "a b");
    Predicate<String> tree = Predicate.or(exact, Predicate.not(fullText));

    Predicate<String> rewritten = FullTextPredicate.rewrite(tree, WHOLE_VALUE_MATCHER);

    assertThat(rewritten).isInstanceOf(OrPredicate.class);
    assertThat(rewritten.getChild(0)).isSameInstanceAs(exact);
    assertThat(rewritten.getChild(1)).isInstanceOf(NotPredicate.class);
    assertThat(rewritten.getChild(1).getChild(0)).isInstanceOf(FullTextPredicate.class);
    assertThat(rewritten.asMatchable().match("a b")).isFalse();
    assertThat(rewritten.asMatchable().match("a b c")).isTrue();
  }

  @Test
  public void rewrittenLeafIsNotRewrittenAgain() throws Exception {
    Predicate<String> rewritten =
        FullTextPredicate.rewrite(new TestIndexPredicate(FULL_TEXT, "a"), WHOLE_VALUE_MATCHER);

    assertThat(FullTextPredicate.rewrite(rewritten, WHOLE_VALUE_MATCHER))
        .isSameInstanceAs(rewritten);
  }

  @Test
  public void rejectedValueFailsRewrite() {
    Predicate<String> tree =
        Predicate.or(
            new TestIndexPredicate(FULL_TEXT, "a"), new TestIndexPredicate(FULL_TEXT, "rejected"));

    QueryParseException thrown =
        assertThrows(
            QueryParseException.class, () -> FullTextPredicate.rewrite(tree, WHOLE_VALUE_MATCHER));
    assertThat(thrown).hasMessageThat().isEqualTo("rejected");
  }
}
