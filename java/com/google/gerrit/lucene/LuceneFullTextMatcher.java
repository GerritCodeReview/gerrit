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
 * <p>The query value becomes a phrase of adjacent tokens in order. The analyzer also places the
 * values of a repeated field next to each other, so a phrase can span two values depending on their
 * indexed order. That order is unknown in memory, so such documents are left to the index.
 */
final class LuceneFullTextMatcher implements FullTextMatcher {
  private final Analyzer analyzer;

  /**
   * @param analyzer the analyzer the index writes with. Its position increment gap must be 0.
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
    // Skips the slow analysis for most documents, which lack some token.
    if (!containsEachToken(lowerCaseValues, phraseTokens)) {
      return Result.NO_MATCH;
    }
    // A match within one value does not depend on the order of the values.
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
   * Returns whether, in some order, the phrase could span two adjacent values. The first must end
   * with a start of the phrase and the next must agree with the rest where they overlap. A longer
   * phrase may also need a third value, so true does not mean a match.
   */
  private static boolean mayMatchAcrossValues(
      List<String> phraseTokens, List<ImmutableList<String>> tokensByValue) {
    if (tokensByValue.size() < 2) {
      return false;
    }
    for (int prefixLength = 1; prefixLength < phraseTokens.size(); prefixLength++) {
      List<String> phrasePrefix = phraseTokens.subList(0, prefixLength);
      for (int first = 0; first < tokensByValue.size(); first++) {
        if (!endsWith(tokensByValue.get(first), phrasePrefix)) {
          continue;
        }
        for (int next = 0; next < tokensByValue.size(); next++) {
          if (next != first
              && matchesPhraseContinuation(tokensByValue.get(next), phraseTokens, prefixLength)) {
            return true;
          }
        }
      }
    }
    return false;
  }

  private static boolean matchesPhraseContinuation(
      List<String> valueTokens, List<String> phraseTokens, int offset) {
    int overlapLength = Math.min(valueTokens.size(), phraseTokens.size() - offset);
    return valueTokens
        .subList(0, overlapLength)
        .equals(phraseTokens.subList(offset, offset + overlapLength));
  }

  private static boolean endsWith(List<String> tokens, List<String> suffix) {
    return tokens.size() >= suffix.size()
        && tokens.subList(tokens.size() - suffix.size(), tokens.size()).equals(suffix);
  }

  /**
   * Returns whether each token is a substring of some value. Analyzed tokens are substrings of the
   * value lowercased by {@link #toLowerCase}, so a missing token rules out a match.
   */
  private static boolean containsEachToken(List<String> lowerCaseValues, List<String> tokens) {
    for (String token : tokens) {
      if (!anyValueContains(lowerCaseValues, token)) {
        return false;
      }
    }
    return true;
  }

  private static boolean anyValueContains(List<String> values, String substring) {
    for (String value : values) {
      if (value.contains(substring)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Lowercases per code point like Lucene's {@code LowerCaseFilter}. Unlike {@link
   * String#toLowerCase}, it never maps one character to several.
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
      // Reading from a string cannot fail.
      throw new UncheckedIOException(e);
    }
    return tokens.build();
  }
}
