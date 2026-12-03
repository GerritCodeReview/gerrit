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

package com.google.gerrit.server.query.change;

import com.google.gerrit.index.FullTextMatcher;
import com.google.gerrit.index.query.FullTextPredicate;
import com.google.gerrit.index.query.IndexPredicate;
import com.google.gerrit.index.query.Predicate;
import com.google.gerrit.index.query.QueryParseException;
import com.google.gerrit.server.config.GerritServerConfig;
import com.google.gerrit.server.index.change.ChangeIndex;
import com.google.gerrit.server.index.change.ChangeIndexCollection;
import com.google.inject.Inject;
import com.google.inject.Provider;
import com.google.inject.Singleton;
import java.util.Optional;
import org.eclipse.jgit.lib.Config;

/**
 * Rewrites change predicates that are matched in memory, so that their full-text leaves match like
 * the change index.
 *
 * <p>The leaves match through the {@link FullTextMatcher} of the search index. If the matcher
 * cannot decide a change in memory, the simplified matcher of {@link IndexPredicate#match(Object)}
 * decides. If {@code index.fullTextIndexFallback} is set, the index decides instead.
 */
@Singleton
public class FullTextPredicateRewriter {
  private final ChangeIndexCollection indexes;
  private final Provider<InternalChangeQuery> queryProvider;
  private final boolean isIndexFallbackEnabled;

  @Inject
  FullTextPredicateRewriter(
      ChangeIndexCollection indexes,
      Provider<InternalChangeQuery> queryProvider,
      @GerritServerConfig Config cfg) {
    this.indexes = indexes;
    this.queryProvider = queryProvider;
    isIndexFallbackEnabled = cfg.getBoolean("index", null, "fullTextIndexFallback", false);
  }

  /**
   * Replaces each full-text leaf of {@code predicate} with one that matches like the search index.
   *
   * @return {@code predicate} itself if the search index has no full-text matcher.
   * @throws QueryParseException if the search index rejects the value of a full-text leaf.
   */
  public Predicate<ChangeData> rewrite(Predicate<ChangeData> predicate) throws QueryParseException {
    ChangeIndex index = indexes.getSearchIndex();
    Optional<FullTextMatcher> matcher =
        index != null ? index.getFullTextMatcher() : Optional.empty();
    if (matcher.isEmpty()) {
      return predicate;
    }
    if (isIndexFallbackEnabled) {
      return FullTextPredicate.rewrite(predicate, matcher.get(), this::matchesInIndex);
    }
    return FullTextPredicate.rewrite(predicate, matcher.get());
  }

  private boolean matchesInIndex(IndexPredicate<ChangeData> predicate, ChangeData change) {
    Predicate<ChangeData> changeInIndex =
        Predicate.and(
            ChangePredicates.project(change.project()),
            ChangePredicates.idStr(change.getId()),
            predicate);
    return !queryProvider.get().noFields().setLimit(1).query(changeInIndex).isEmpty();
  }
}
