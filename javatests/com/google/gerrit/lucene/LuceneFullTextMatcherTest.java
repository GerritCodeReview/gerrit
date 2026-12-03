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

package com.google.gerrit.lucene;

import static com.google.common.truth.Truth.assertThat;
import static com.google.common.truth.Truth.assertWithMessage;

import com.google.common.collect.ImmutableList;
import com.google.common.collect.ImmutableMap;
import com.google.gerrit.index.FullTextMatcher.Phrase;
import com.google.gerrit.index.FullTextMatcher.Result;
import org.apache.lucene.analysis.CharArraySet;
import org.apache.lucene.analysis.standard.StandardAnalyzer;
import org.junit.Test;

public class LuceneFullTextMatcherTest {
  private final LuceneFullTextMatcher matcher =
      new LuceneFullTextMatcher(GerritIndexWriterConfig.createAnalyzer());

  @Test
  public void eachTextMatchesItself() throws Exception {
    // Fails if the analyzer produces tokens that the substring prefilter cannot find.
    for (String text :
        ImmutableList.of(
            "[A:B] Fix WiFi-6E",
            "Run Test_Suite.Name",
            "See https://gerrit.local for 1,000 items",
            "Grüße aus STRASSE",
            "İstanbul Iğdır",
            "ΟΔΟΣ Σοφοκλέους",
            "ǅemal ǄEMAL",
            "ﬁle ﬂow",
            "ＡＢＣ　ｄｅｆ",
            "Ⅻ ⅻ",
            "cafe\u0301 café",
            "日本語のテキスト",
            "한국어 텍스트",
            "👍 ok 🇩🇪",
            "\uD801\uDC00 Deseret")) {
      assertWithMessage(text)
          .that(matcher.parse(text).match(ImmutableList.of(text)))
          .isEqualTo(Result.MATCH);
    }
  }

  @Test
  public void phraseWithinOneValueMatchesInAnyOrder() throws Exception {
    Phrase phrase = matcher.parse("fix wifi");

    assertThat(phrase.match(ImmutableList.of("other", "[A:B] Fix WiFi-6E")))
        .isEqualTo(Result.MATCH);
    assertThat(phrase.match(ImmutableList.of("[A:B] Fix WiFi-6E", "other")))
        .isEqualTo(Result.MATCH);
  }

  @Test
  public void phraseThatCannotSpanValuesDoesNotMatch() throws Exception {
    Phrase phrase = matcher.parse("fix wifi");

    assertThat(phrase.match(ImmutableList.of("wifi fix"))).isEqualTo(Result.NO_MATCH);
    assertThat(phrase.match(ImmutableList.of("fix it", "wifi"))).isEqualTo(Result.NO_MATCH);
    assertThat(phrase.match(ImmutableList.of("fix", "no wifi"))).isEqualTo(Result.NO_MATCH);
  }

  @Test
  public void phraseThatMaySpanValuesNeedsIndex() throws Exception {
    Phrase phrase = matcher.parse("an c0");

    assertThat(phrase.match(ImmutableList.of("an", "c0"))).isEqualTo(Result.NEEDS_INDEX);
    assertThat(phrase.match(ImmutableList.of("c0", "an"))).isEqualTo(Result.NEEDS_INDEX);
    assertThat(phrase.match(ImmutableList.of("x an", "!!!", "c0 y"))).isEqualTo(Result.NEEDS_INDEX);
  }

  @Test
  public void phraseWithMismatchedOverlapDoesNotMatch() throws Exception {
    Phrase phrase = matcher.parse("a b c");

    assertThat(phrase.match(ImmutableList.of("a", "b x c"))).isEqualTo(Result.NO_MATCH);
    assertThat(phrase.match(ImmutableList.of("b x c", "a"))).isEqualTo(Result.NO_MATCH);
  }

  @Test
  public void phraseWithMatchingOverlapNeedsIndex() throws Exception {
    Phrase phrase = matcher.parse("a b c d");

    assertThat(phrase.match(ImmutableList.of("x a", "b c d y"))).isEqualTo(Result.NEEDS_INDEX);
    assertThat(phrase.match(ImmutableList.of("x a b", "c d y"))).isEqualTo(Result.NEEDS_INDEX);
    assertThat(phrase.match(ImmutableList.of("x a", "b c", "d y"))).isEqualTo(Result.NEEDS_INDEX);
    assertThat(phrase.match(ImmutableList.of("d y", "b c", "x a"))).isEqualTo(Result.NEEDS_INDEX);
  }

  @Test
  public void singleTokenNeverNeedsIndex() throws Exception {
    Phrase phrase = matcher.parse("an");

    assertThat(phrase.match(ImmutableList.of("c0", "an"))).isEqualTo(Result.MATCH);
    assertThat(phrase.match(ImmutableList.of("c0", "and"))).isEqualTo(Result.NO_MATCH);
  }

  @Test
  public void textWithSkippedPositionNeedsIndex() throws Exception {
    LuceneFullTextMatcher stopWordMatcher =
        new LuceneFullTextMatcher(
            new StandardAnalyzer(new CharArraySet(ImmutableList.of("the"), true)));

    assertThat(stopWordMatcher.parse("fix wifi").match(ImmutableList.of("fix the wifi")))
        .isEqualTo(Result.NEEDS_INDEX);
    assertThat(stopWordMatcher.parse("fix the wifi").match(ImmutableList.of("fix the wifi")))
        .isEqualTo(Result.NEEDS_INDEX);
    assertThat(stopWordMatcher.parse("fix the wifi").match(ImmutableList.of("fix it")))
        .isEqualTo(Result.NO_MATCH);
  }

  @Test
  public void positionGapPreventsSpanningValues() throws Exception {
    LuceneFullTextMatcher gapMatcher =
        new LuceneFullTextMatcher(
            new CustomMappingAnalyzer(
                new StandardAnalyzer(CharArraySet.EMPTY_SET), ImmutableMap.of()) {
              @Override
              public int getPositionIncrementGap(String fieldName) {
                return 100;
              }
            });

    assertThat(gapMatcher.parse("an c0").match(ImmutableList.of("an", "c0")))
        .isEqualTo(Result.NO_MATCH);
    assertThat(gapMatcher.parse("an c0").match(ImmutableList.of("an c0", "x")))
        .isEqualTo(Result.MATCH);
  }
}
