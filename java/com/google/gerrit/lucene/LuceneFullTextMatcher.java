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

import com.google.common.collect.ImmutableList;
import com.google.gerrit.index.FullTextMatcher;
import com.google.gerrit.index.query.QueryParseException;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import org.apache.lucene.analysis.Analyzer;
import org.apache.lucene.analysis.TokenStream;
import org.apache.lucene.analysis.tokenattributes.CharTermAttribute;

/**
 * Matches full-text fields in memory the way {@link QueryBuilder} queries them.
 *
 * <p>The query value becomes a phrase of analyzed tokens that must appear next to each other and in
 * order. The analyzer places the values of a repeated field next to each other, so a phrase can
 * start in one value and end in the next. Whether it does depends on the order in which the values
 * were indexed. That order cannot be recovered in memory, so such documents are left to the index.
 */
final class LuceneFullTextMatcher implements FullTextMatcher {
  private final Analyzer analyzer;

  /**
   * @param analyzer the analyzer that the index writes full-text fields with. Its position
   *     increment gap between values must be zero.
   */
  LuceneFullTextMatcher(Analyzer analyzer) {
    this.analyzer = analyzer;
  }

  @Override
  public Phrase parse(String value) throws QueryParseException {
    // The messages match those of QueryBuilder.fullTextQuery.
    if (value == null) {
      throw new QueryParseException("Full-text search over empty string not supported");
    }
    ImmutableList<String> phraseTokens = analyze(value);
    if (phraseTokens.isEmpty()) {
      throw new QueryParseException("Cannot create full-text query with value: " + value);
    }
    return values -> match(phraseTokens, values);
  }

  private Result match(ImmutableList<String> phraseTokens, Iterable<String> values) {
    List<String> lowerCaseValues = new ArrayList<>();
    for (String value : values) {
      lowerCaseValues.add(toLowerCase(value));
    }
    // Analyzing is much slower than searching, and most documents do not contain every token.
    if (!containsEachToken(lowerCaseValues, phraseTokens)) {
      return Result.NO_MATCH;
    }
    // A phrase within one value matches in any order of the values.
    List<ImmutableList<String>> tokensByValue = new ArrayList<>();
    for (String value : values) {
      ImmutableList<String> valueTokens = analyze(value);
      if (Collections.indexOfSubList(valueTokens, phraseTokens) >= 0) {
        return Result.MATCH;
      }
      // A value without tokens takes no positions, so it cannot separate other values.
      if (!valueTokens.isEmpty()) {
        tokensByValue.add(valueTokens);
      }
    }
    return mayMatchAcrossValues(phraseTokens, tokensByValue) ? Result.NEEDS_INDEX : Result.NO_MATCH;
  }

  /**
   * Returns whether some order of the values could place the phrase across the boundary between two
   * values. That requires a value that ends with the start of the phrase, followed by another value
   * that agrees with the rest of the phrase where they overlap. If the phrase is longer than both,
   * it may still need a third value, so a true result is not a match.
   */
  private static boolean mayMatchAcrossValues(
      List<String> phraseTokens, List<ImmutableList<String>> tokensByValue) {
    for (int prefixLength = 1; prefixLength < phraseTokens.size(); prefixLength++) {
      List<String> phrasePrefix = phraseTokens.subList(0, prefixLength);
      for (int first = 0; first < tokensByValue.size(); first++) {
        if (!endsWith(tokensByValue.get(first), phrasePrefix)) {
          continue;
        }
        for (int next = 0; next < tokensByValue.size(); next++) {
          if (next == first) {
            continue;
          }
          ImmutableList<String> nextTokens = tokensByValue.get(next);
          int overlapLength = Math.min(nextTokens.size(), phraseTokens.size() - prefixLength);
          if (nextTokens
              .subList(0, overlapLength)
              .equals(phraseTokens.subList(prefixLength, prefixLength + overlapLength))) {
            return true;
          }
        }
      }
    }
    return false;
  }

  private static boolean endsWith(List<String> tokens, List<String> suffix) {
    return tokens.size() >= suffix.size()
        && tokens.subList(tokens.size() - suffix.size(), tokens.size()).equals(suffix);
  }

  /**
   * Returns whether each token occurs as a substring of some value. Every token that the analyzer
   * produces from a value is a substring of that value lowercased by {@link #toLowerCase}, so a
   * missing token means the phrase cannot match.
   */
  private static boolean containsEachToken(List<String> lowerCaseValues, List<String> tokens) {
    for (String token : tokens) {
      boolean isTokenFound = false;
      for (String value : lowerCaseValues) {
        if (value.contains(token)) {
          isTokenFound = true;
          break;
        }
      }
      if (!isTokenFound) {
        return false;
      }
    }
    return true;
  }

  /**
   * Lowercases each code point the way Lucene's {@code LowerCaseFilter} does. {@link
   * String#toLowerCase} is not used because it can map one character to several.
   */
  private static String toLowerCase(String value) {
    StringBuilder lowerCase = new StringBuilder(value.length());
    value.codePoints().map(Character::toLowerCase).forEach(lowerCase::appendCodePoint);
    return lowerCase.toString();
  }

  private ImmutableList<String> analyze(String text) {
    ImmutableList.Builder<String> tokens = ImmutableList.builder();
    try (TokenStream stream = analyzer.tokenStream("", text)) {
      CharTermAttribute term = stream.addAttribute(CharTermAttribute.class);
      stream.reset();
      while (stream.incrementToken()) {
        tokens.add(term.toString());
      }
      stream.end();
    } catch (IOException e) {
      // The text is read from a string, so this cannot happen.
      throw new UncheckedIOException(e);
    }
    return tokens.build();
  }
}
