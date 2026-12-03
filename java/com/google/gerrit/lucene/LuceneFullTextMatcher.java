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
 * start in one value and end in the next.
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
    return values -> matches(phraseTokens, values);
  }

  private boolean matches(ImmutableList<String> phraseTokens, Iterable<String> values) {
    List<String> lowerCaseValues = new ArrayList<>();
    for (String value : values) {
      lowerCaseValues.add(toLowerCase(value));
    }
    // Analyzing is much slower than searching, and most documents do not contain every token.
    if (!containsEachToken(lowerCaseValues, phraseTokens)) {
      return false;
    }
    List<String> documentTokens = new ArrayList<>();
    for (String value : values) {
      documentTokens.addAll(analyze(value));
    }
    return Collections.indexOfSubList(documentTokens, phraseTokens) >= 0;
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
