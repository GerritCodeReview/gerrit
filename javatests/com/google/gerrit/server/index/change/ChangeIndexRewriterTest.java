// Copyright (C) 2013 The Android Open Source Project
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

package com.google.gerrit.server.index.change;

import static com.google.common.collect.ImmutableList.toImmutableList;
import static com.google.common.truth.Truth.assertThat;
import static com.google.gerrit.common.data.GlobalCapability.DEFAULT_MAX_QUERY_LIMIT;
import static com.google.gerrit.entities.Change.Status.ABANDONED;
import static com.google.gerrit.entities.Change.Status.MERGED;
import static com.google.gerrit.entities.Change.Status.NEW;
import static com.google.gerrit.index.query.Predicate.and;
import static com.google.gerrit.index.query.Predicate.not;
import static com.google.gerrit.index.query.Predicate.or;
import static com.google.gerrit.server.index.change.IndexedChangeQuery.convertOptions;
import static com.google.gerrit.server.query.change.ChangeStatusPredicate.open;
import static com.google.gerrit.testing.GerritJUnit.assertThrows;
import static org.junit.Assert.assertEquals;

import com.google.common.collect.ImmutableList;
import com.google.common.collect.ImmutableSet;
import com.google.gerrit.entities.Change;
import com.google.gerrit.entities.Project;
import com.google.gerrit.index.IndexConfig;
import com.google.gerrit.index.QueryOptions;
import com.google.gerrit.index.query.AndCardinalPredicate;
import com.google.gerrit.index.query.AndPredicate;
import com.google.gerrit.index.query.NotPredicate;
import com.google.gerrit.index.query.OrCardinalPredicate;
import com.google.gerrit.index.query.OrPredicate;
import com.google.gerrit.index.query.PostFilterPredicate;
import com.google.gerrit.index.query.PostFilterablePredicate;
import com.google.gerrit.index.query.Predicate;
import com.google.gerrit.index.query.QueryParseException;
import com.google.gerrit.server.query.change.AndChangeSource;
import com.google.gerrit.server.query.change.ChangeData;
import com.google.gerrit.server.query.change.ChangeIndexPredicate;
import com.google.gerrit.server.query.change.ChangePredicates;
import com.google.gerrit.server.query.change.ChangeQueryBuilder;
import com.google.gerrit.server.query.change.ChangeStatusPredicate;
import com.google.gerrit.server.query.change.OrSource;
import java.util.Arrays;
import java.util.EnumSet;
import java.util.Set;
import org.eclipse.jgit.lib.ObjectId;
import org.junit.Before;
import org.junit.Test;

public class ChangeIndexRewriterTest {
  private static final IndexConfig CONFIG = IndexConfig.createDefault();
  private static final int MAX_INDEX_QUERY_TERMS = 4;

  private FakeChangeIndex index;
  private ChangeIndexCollection indexes;
  private ChangeQueryBuilder queryBuilder;
  private ChangeIndexRewriter rewrite;

  @Before
  public void setUp() throws Exception {
    index = new FakeChangeIndex(FakeChangeIndex.V2);
    indexes = new ChangeIndexCollection();
    indexes.setSearchIndex(index);
    queryBuilder = new FakeQueryBuilder(indexes);
    rewrite =
        new ChangeIndexRewriter(
            indexes, IndexConfig.builder().maxTerms(MAX_INDEX_QUERY_TERMS).build());
  }

  @Test
  public void indexPredicate() throws Exception {
    Predicate<ChangeData> in = parse("file:a");
    assertThat(rewrite(in)).isEqualTo(query(in));
  }

  @Test
  public void nonIndexPredicate() throws Exception {
    Predicate<ChangeData> in = parse("foo:a");
    Predicate<ChangeData> out = rewrite(in);
    assertThat(out.getClass()).isSameInstanceAs(AndChangeSource.class);
    assertThat(out.getChildren())
        .containsExactly(
            query(
                orCardinal(
                    ChangeStatusPredicate.forStatus(NEW),
                    ChangeStatusPredicate.forStatus(MERGED),
                    ChangeStatusPredicate.forStatus(ABANDONED))),
            in)
        .inOrder();
  }

  @Test
  public void indexPredicates() throws Exception {
    Predicate<ChangeData> in = parse("file:a file:b");
    assertThat(rewrite(in)).isEqualTo(query(in));
  }

  @Test
  public void indexedOrSourceSubexpressions() throws Exception {
    Predicate<ChangeData> in = parse("(file:a bar:b) OR (file:c bar:d)");
    Predicate<ChangeData> out = rewrite(in);
    assertThat(out.getClass()).isSameInstanceAs(OrSource.class);
    assertThat(out.getChildCount()).isEqualTo(2);
    assertThat(out.getChild(0).getChildren())
        .containsExactly(query(parse("file:a")), parse("bar:b"))
        .inOrder();
    assertThat(out.getChild(1).getChildren())
        .containsExactly(query(parse("file:c")), parse("bar:d"))
        .inOrder();
  }

  @Test
  public void nonIndexPredicates() throws Exception {
    Predicate<ChangeData> in = parse("foo:a OR foo:b");
    Predicate<ChangeData> out = rewrite(in);
    assertThat(out.getClass()).isSameInstanceAs(AndChangeSource.class);
    assertThat(out.getChildren())
        .containsExactly(
            query(
                orCardinal(
                    ChangeStatusPredicate.forStatus(NEW),
                    ChangeStatusPredicate.forStatus(MERGED),
                    ChangeStatusPredicate.forStatus(ABANDONED))),
            in)
        .inOrder();
  }

  @Test
  public void nonIndexOrSourcePredicates() throws Exception {
    Predicate<ChangeData> in = parse("baz:a OR baz:b");
    Predicate<ChangeData> out = rewrite(in);
    assertThat(out.getClass()).isSameInstanceAs(OrSource.class);
    assertThat(out.getChildren()).containsExactly(parse("baz:a"), parse("baz:b")).inOrder();
  }

  @Test
  public void nonIndexAndSourcePredicates() throws Exception {
    Predicate<ChangeData> in = parse("baz:a baz:b");
    Predicate<ChangeData> out = rewrite(in);
    assertThat(out.getClass()).isSameInstanceAs(AndChangeSource.class);
    assertThat(out.getChildren()).containsExactly(parse("baz:a"), parse("baz:b")).inOrder();
  }

  @Test
  public void nonIndexAndWithRewrittenOrSourcePredicates() throws Exception {
    Predicate<ChangeData> in = parse("baz:a (baz:b OR baz:c)");
    Predicate<ChangeData> out = rewrite(in);

    // The OR is rewritten into an OrSource while baz:a remains a non-indexed datasource. No
    // indexed child exists, so the rewriter must not insert a match-all IndexedChangeQuery.
    assertThat(out.getClass()).isSameInstanceAs(AndChangeSource.class);
    assertThat(out.getChildCount()).isEqualTo(2);
    assertThat(out.getChild(0)).isEqualTo(parse("baz:a"));
    assertThat(out.getChild(1).getClass()).isSameInstanceAs(OrSource.class);
    assertThat(out.getChild(1).getChildren())
        .containsExactly(parse("baz:b"), parse("baz:c"))
        .inOrder();
  }

  @Test
  public void oneIndexPredicate() throws Exception {
    Predicate<ChangeData> in = parse("foo:a file:b");
    Predicate<ChangeData> out = rewrite(in);
    assertThat(out.getClass()).isSameInstanceAs(AndChangeSource.class);
    assertThat(out.getChildren()).containsExactly(query(parse("file:b")), parse("foo:a")).inOrder();
  }

  @Test
  public void threeLevelTreeWithAllIndexPredicates() throws Exception {
    Predicate<ChangeData> in = parse("-status:abandoned (file:a OR file:b)");
    assertThat(rewrite.rewrite(in, options(0, DEFAULT_MAX_QUERY_LIMIT))).isEqualTo(query(in));
  }

  @Test
  public void threeLevelTreeWithMultipleSources() throws Exception {
    Predicate<ChangeData> in = parse("-status:abandoned (foo:a OR file:b)");
    Predicate<ChangeData> out = rewrite(in);
    assertThat(out.getClass()).isSameInstanceAs(AndChangeSource.class);

    Predicate<ChangeData> firstIndexedSubQuery = parse("-status:abandoned");

    assertThat(out.getChild(0)).isEqualTo(query(firstIndexedSubQuery));

    assertThat(out.getChild(1).getClass()).isSameInstanceAs(OrPredicate.class);
    OrPredicate<ChangeData> indexedSubTree = (OrPredicate<ChangeData>) out.getChild(1);

    Predicate<ChangeData> secondIndexedSubQuery = parse("foo:a OR file:b");
    assertThat(indexedSubTree.getChildren())
        .containsExactly(
            query(secondIndexedSubQuery.getChild(1)), secondIndexedSubQuery.getChild(0))
        .inOrder();

    // Same at the assertions above, that were added for readability
    assertThat(out.getChild(0)).isEqualTo(query(parse("-status:abandoned")));
    assertThat(indexedSubTree.getChildren())
        .containsExactly(query(parse("file:b")), parse("foo:a"))
        .inOrder();
  }

  @Test
  public void threeLevelTreeWithSomeIndexPredicates() throws Exception {
    Predicate<ChangeData> in = parse("-foo:a (file:b OR file:c)");
    Predicate<ChangeData> out = rewrite(in);
    assertThat(out.getClass()).isSameInstanceAs(AndChangeSource.class);
    assertThat(out.getChildren())
        .containsExactly(query(parse("file:b OR file:c")), parse("-foo:a"))
        .inOrder();
  }

  @Test
  public void multipleIndexPredicates() throws Exception {
    Predicate<ChangeData> in = parse("file:a OR file:b OR file:c");
    Predicate<ChangeData> out = rewrite(in);
    assertThat(out.getClass()).isSameInstanceAs(IndexedChangeQuery.class);
    assertEquals(query(in), out);
  }

  @Test
  public void emptyOrPredicate() throws Exception {
    Predicate<ChangeData> in = Predicate.or(ImmutableList.of());
    assertThat(rewrite(in)).isEqualTo(query(ChangeIndexPredicate.none()));
  }

  @Test
  public void emptyOrPredicateInsideAnd() throws Exception {
    Predicate<ChangeData> fileA = parse("file:a");
    Predicate<ChangeData> in = Predicate.and(fileA, Predicate.or(ImmutableList.of()));
    assertThat(rewrite(in)).isEqualTo(query(ChangeIndexPredicate.none()));
  }

  @Test
  public void noneChildInAndInsideOrStaysChangeDataSource() throws Exception {
    // An AND with a none() child short-circuits to none(). When that AND is nested inside an OR,
    // the none() must remain a ChangeDataSource so the OR folds into an OrSource. Otherwise the
    // top-level rewrite() falls back to and(or(open,closed), in), degenerating into a full index
    // scan.
    Predicate<ChangeData> andWithNone =
        Predicate.and(ChangeIndexPredicate.none(), parse("status:new"));
    Predicate<ChangeData> in = Predicate.or(parse("file:a"), andWithNone);
    Predicate<ChangeData> out = rewrite(in);
    assertThat(out.getClass()).isSameInstanceAs(OrSource.class);
    assertThat(out.getChildren())
        .containsExactly(query(parse("file:a")), query(ChangeIndexPredicate.none()))
        .inOrder();
  }

  @Test
  public void emptyOrInAndInsideOrStaysChangeDataSource() throws Exception {
    // An empty OrPredicate short-circuits to a none() wrapped in an IndexedChangeQuery, which is a
    // ChangeDataSource. When it appears in an AND nested inside an OR, the AND still collapses to
    // none() (isNone recognizes the wrapped form) and the enclosing OR folds into an OrSource,
    // rather than triggering the top-level and(or(open,closed), in) full-index-scan fallback.
    // (An empty OR directly inside an OR cannot be tested: OrPredicate flattens same-class
    // children, so the empty child is absorbed before rewriting.)
    Predicate<ChangeData> andWithEmptyOr =
        Predicate.and(parse("status:new"), Predicate.or(ImmutableList.of()));
    Predicate<ChangeData> in = Predicate.or(parse("file:a"), andWithEmptyOr);
    Predicate<ChangeData> out = rewrite(in);
    assertThat(out.getClass()).isSameInstanceAs(OrSource.class);
    assertThat(out.getChildren())
        .containsExactly(query(parse("file:a")), query(ChangeIndexPredicate.none()))
        .inOrder();
  }

  @Test
  public void indexAndNonIndexPredicates() throws Exception {
    Predicate<ChangeData> in = parse("status:new bar:p file:a");
    Predicate<ChangeData> out = rewrite(in);
    assertThat(out.getClass()).isSameInstanceAs(AndChangeSource.class);
    assertThat(out.getChildren())
        .containsExactly(query(andCardinal(parse("status:new"), parse("file:a"))), parse("bar:p"))
        .inOrder();
  }

  @Test
  public void duplicateCompoundNonIndexOnlyPredicates() throws Exception {
    Predicate<ChangeData> in = parse("status:new bar:p file:a");
    Predicate<ChangeData> out = rewrite(in);
    assertThat(out.getClass()).isEqualTo(AndChangeSource.class);
    assertThat(out.getChildren())
        .containsExactly(query(andCardinal(parse("status:new"), parse("file:a"))), parse("bar:p"))
        .inOrder();
  }

  @Test
  public void duplicateCompoundIndexOnlyPredicates() throws Exception {
    Predicate<ChangeData> in = parse("(status:new OR file:a) bar:p file:b");
    Predicate<ChangeData> out = rewrite(in);
    assertThat(out.getClass()).isEqualTo(AndChangeSource.class);
    assertThat(out.getChildren())
        .containsExactly(query(and(parse("status:new OR file:a"), parse("file:b"))), parse("bar:p"))
        .inOrder();
  }

  @Test
  public void optionsArgumentOverridesAllLimitPredicates() throws Exception {
    Predicate<ChangeData> in = parse("limit:1 file:a limit:3");
    Predicate<ChangeData> out = rewrite(in, options(0, 5));
    assertThat(out.getClass()).isEqualTo(AndChangeSource.class);
    assertThat(out.getChildren())
        .containsExactly(query(parse("file:a"), 5), parse("limit:5"), parse("limit:5"))
        .inOrder();
  }

  @Test
  public void startIncreasesLimitInQueryButNotPredicate() throws Exception {
    int n = 3;
    Predicate<ChangeData> f = parse("file:a");
    Predicate<ChangeData> l = parse("limit:" + n);
    Predicate<ChangeData> in = AndPredicate.and(f, l);
    assertThat(rewrite.rewrite(in, options(0, n))).isEqualTo(andSource(query(f, 3), l));
    assertThat(rewrite.rewrite(in, options(1, n))).isEqualTo(andSource(query(f, 4), l));
    assertThat(rewrite.rewrite(in, options(2, n))).isEqualTo(andSource(query(f, 5), l));
  }

  @Test
  public void getPossibleStatus() throws Exception {
    Set<Change.Status> all = EnumSet.allOf(Change.Status.class);
    assertThat(status("file:a")).isEqualTo(all);
    assertThat(status("is:new")).containsExactly(NEW);
    assertThat(status("is:new OR is:merged")).containsExactly(NEW, MERGED);

    assertThat(status("is:new is:merged")).isEmpty();
    assertThat(status("(is:new) (is:merged)")).isEmpty();
    assertThat(status("(is:new) (is:merged)")).isEmpty();
  }

  @Test
  public void unsupportedIndexOperator() throws Exception {
    Predicate<ChangeData> in = parse("status:merged file:a");
    assertThat(rewrite(in)).isEqualTo(query(in));

    indexes.setSearchIndex(new FakeChangeIndex(FakeChangeIndex.V1));

    QueryParseException thrown = assertThrows(QueryParseException.class, () -> rewrite(in));
    assertThat(thrown).hasMessageThat().contains("Unsupported index predicate: file:a");
  }

  @Test
  public void tooManyTerms() throws Exception {
    String q = "file:a OR file:b OR file:c OR file:d";
    Predicate<ChangeData> in = parse(q);
    assertEquals(query(in), rewrite(in));

    QueryParseException thrown =
        assertThrows(QueryParseException.class, () -> rewrite(parse(q + " OR file:e")));
    assertThat(thrown).hasMessageThat().contains("too many terms in query");
  }

  @Test
  public void postFilterableWithinMaxTermsStaysInIndex() throws Exception {
    useProjectAndRefIndex();
    // 4 terms, exactly MAX_INDEX_QUERY_TERMS.
    Predicate<ChangeData> in = branches("a", "b");

    assertThat(rewrite(in)).isEqualTo(query(in));
  }

  @Test
  public void postFilterableOverMaxTermsIsPostFiltered() throws Exception {
    useProjectAndRefIndex();
    // 1 + 6 terms.
    Predicate<ChangeData> branches = branches("a", "b", "c");
    Predicate<ChangeData> in = and(open(), branches);

    Predicate<ChangeData> out = rewrite(in);

    assertThat(out.getClass()).isSameInstanceAs(AndChangeSource.class);
    assertThat(out.getChildCount()).isEqualTo(2);
    assertThat(out.getChild(0)).isEqualTo(query(open()));
    assertPostFilterOf(out.getChild(1), branches);
  }

  @Test
  public void largestPostFilterableIsPostFilteredFirst() throws Exception {
    useProjectAndRefIndex();
    Predicate<ChangeData> small = branches("a");
    Predicate<ChangeData> large = branches("b", "c");
    // 1 + 2 + 4 terms: post-filtering only the large set brings the query down to 3 terms.
    Predicate<ChangeData> in = and(open(), small, large);

    Predicate<ChangeData> out = rewrite(in);

    assertThat(out.getClass()).isSameInstanceAs(AndChangeSource.class);
    assertThat(out.getChildCount()).isEqualTo(2);
    Predicate<ChangeData> indexed = out.getChild(0);
    assertThat(indexed).isInstanceOf(IndexedChangeQuery.class);
    assertThat(indexed.getChild(0).getChildren()).containsExactly(open(), small).inOrder();
    assertPostFilterOf(out.getChild(1), large);
  }

  @Test
  public void negatedPostFilterableOverMaxTermsIsPostFiltered() throws Exception {
    useProjectAndRefIndex();
    Predicate<ChangeData> branches = branches("a", "b", "c");
    Predicate<ChangeData> in = and(open(), not(branches));

    Predicate<ChangeData> out = rewrite(in);

    assertThat(out.getClass()).isSameInstanceAs(AndChangeSource.class);
    assertThat(out.getChildCount()).isEqualTo(2);
    assertThat(out.getChild(0)).isEqualTo(query(open()));
    assertThat(out.getChild(1)).isInstanceOf(NotPredicate.class);
    assertPostFilterOf(out.getChild(1).getChild(0), branches);
  }

  @Test
  public void postFilterableAloneIsPostFilteredOverAllChanges() throws Exception {
    useProjectAndRefIndex();
    Predicate<ChangeData> branches = branches("a", "b", "c");

    Predicate<ChangeData> out = rewrite(branches);

    assertThat(out.getClass()).isSameInstanceAs(AndChangeSource.class);
    assertThat(out.getChildCount()).isEqualTo(2);
    assertThat(out.getChild(0)).isInstanceOf(IndexedChangeQuery.class);
    assertPostFilterOf(out.getChild(1), branches);
  }

  @Test
  public void postFilterableInOrIsNotPostFiltered() throws Exception {
    useProjectAndRefIndex();
    // Post-filtering the branches would leave file:a without an index source, so it would be
    // checked with match(), which may not agree with the index.
    Predicate<ChangeData> in = or(branches("a", "b", "c"), parse("file:a"));

    QueryParseException thrown = assertThrows(QueryParseException.class, () -> rewrite(in));
    assertThat(thrown).hasMessageThat().contains("too many terms in query");
  }

  @Test
  public void postFilterableInNegatedSubtreeIsNotPostFiltered() throws Exception {
    useProjectAndRefIndex();
    Predicate<ChangeData> in = and(open(), not(and(parse("file:a"), branches("a", "b", "c"))));

    QueryParseException thrown = assertThrows(QueryParseException.class, () -> rewrite(in));
    assertThat(thrown).hasMessageThat().contains("too many terms in query");
  }

  @Test
  public void tooManyTermsWithoutPostFilterableStillFails() throws Exception {
    useProjectAndRefIndex();
    Predicate<ChangeData> in = parse("file:a OR file:b OR file:c OR file:d OR file:e");

    QueryParseException thrown = assertThrows(QueryParseException.class, () -> rewrite(in));
    assertThat(thrown).hasMessageThat().contains("too many terms in query");
  }

  @Test
  public void tooManyTermsAfterPostFilteringStillFails() throws Exception {
    useProjectAndRefIndex();
    Predicate<ChangeData> in =
        and(branches("a"), parse("file:a OR file:b OR file:c OR file:d OR file:e"));

    QueryParseException thrown = assertThrows(QueryParseException.class, () -> rewrite(in));
    assertThat(thrown).hasMessageThat().contains("too many terms in query");
  }

  @Test
  public void postFilteredPredicateMatchesSameChanges() throws Exception {
    useProjectAndRefIndex();
    Predicate<ChangeData> out = rewrite(and(open(), branches("a", "b", "c")));

    Predicate<ChangeData> postFilter = out.getChild(1);
    assertThat(postFilter.asMatchable().match(changeOn("a"))).isTrue();
    assertThat(postFilter.asMatchable().match(changeOn("c"))).isTrue();
    assertThat(postFilter.asMatchable().match(changeOn("d"))).isFalse();
  }

  @Test
  public void testConvertOptions() throws Exception {
    assertEquals(options(0, 3), convertOptions(options(0, 3)));
    assertEquals(options(0, 4), convertOptions(options(1, 3)));
    assertEquals(options(0, 5), convertOptions(options(2, 3)));
  }

  @Test
  public void addingStartToLimitDoesNotExceedBackendLimit() throws Exception {
    int max = CONFIG.maxLimit();
    assertEquals(options(0, max), convertOptions(options(0, max)));
    assertEquals(options(0, max), convertOptions(options(1, max)));
    assertEquals(options(0, max), convertOptions(options(1, max - 1)));
    assertEquals(options(0, max), convertOptions(options(2, max - 1)));
  }

  private Predicate<ChangeData> parse(String query) throws QueryParseException {
    return queryBuilder.parse(query);
  }

  @SafeVarargs
  private static AndChangeSource andSource(Predicate<ChangeData>... preds) {
    return new AndChangeSource(Arrays.asList(preds), IndexConfig.createDefault());
  }

  @SafeVarargs
  private static AndCardinalPredicate<ChangeData> andCardinal(Predicate<ChangeData>... preds) {
    return new AndCardinalPredicate<>(Arrays.asList(preds));
  }

  @SafeVarargs
  private static OrCardinalPredicate<ChangeData> orCardinal(Predicate<ChangeData>... preds) {
    return new OrCardinalPredicate<>(Arrays.asList(preds));
  }

  private Predicate<ChangeData> rewrite(Predicate<ChangeData> in) throws QueryParseException {
    return rewrite.rewrite(in, options(0, DEFAULT_MAX_QUERY_LIMIT));
  }

  private Predicate<ChangeData> rewrite(Predicate<ChangeData> in, QueryOptions opts)
      throws QueryParseException {
    return rewrite.rewrite(in, opts);
  }

  private IndexedChangeQuery query(Predicate<ChangeData> p) throws QueryParseException {
    return query(p, DEFAULT_MAX_QUERY_LIMIT);
  }

  private IndexedChangeQuery query(Predicate<ChangeData> p, int limit) throws QueryParseException {
    return new IndexedChangeQuery(index, p, options(0, limit));
  }

  private static QueryOptions options(int start, int limit) {
    return IndexedChangeQuery.createOptions(CONFIG, start, limit, ImmutableSet.of());
  }

  private Set<Change.Status> status(String query) throws QueryParseException {
    return ChangeIndexRewriter.getPossibleStatus(parse(query));
  }

  /** Uses an index with project and ref fields, so the test predicates are index predicates. */
  private void useProjectAndRefIndex() {
    index = new FakeChangeIndex(FakeChangeIndex.V3);
    indexes.setSearchIndex(index);
  }

  private static Predicate<ChangeData> branches(String... projects) {
    return new TestPostFilterable(projects);
  }

  private static ChangeData changeOn(String project) {
    return ChangeData.createForTest(Project.nameKey(project), Change.id(1), 1, ObjectId.zeroId());
  }

  /**
   * Matches changes in any of the given projects. Like a branch set, it sends a project and a ref
   * term per project to the index, but {@code match()} is a set lookup.
   */
  private static class TestPostFilterable extends OrPredicate<ChangeData>
      implements PostFilterablePredicate<ChangeData> {
    private final ImmutableSet<String> projects;

    TestPostFilterable(String... projects) {
      super(
          Arrays.stream(projects)
              .map(
                  p ->
                      and(
                          ChangePredicates.project(Project.nameKey(p)),
                          ChangePredicates.ref("refs/heads/master")))
              .collect(toImmutableList()));
      this.projects = ImmutableSet.copyOf(projects);
    }

    @Override
    public boolean match(ChangeData cd) {
      return projects.contains(cd.project().get());
    }

    @Override
    public String toString() {
      return "TestPostFilterable" + super.toString();
    }
  }

  private static void assertPostFilterOf(Predicate<ChangeData> p, Predicate<ChangeData> source) {
    assertThat(p).isInstanceOf(PostFilterPredicate.class);
    assertThat(p.getChildCount()).isEqualTo(0);
    assertThat(p.toString()).contains(source.toString());
  }
}
