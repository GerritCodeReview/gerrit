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

import static com.google.gerrit.server.query.change.ChangeStatusPredicate.closed;
import static com.google.gerrit.server.query.change.ChangeStatusPredicate.open;
import static java.util.concurrent.TimeUnit.MINUTES;

import com.google.common.collect.ImmutableSet;
import com.google.common.collect.Lists;
import com.google.common.collect.Sets;
import com.google.common.flogger.FluentLogger;
import com.google.gerrit.common.Nullable;
import com.google.gerrit.entities.Change;
import com.google.gerrit.entities.Change.Status;
import com.google.gerrit.index.IndexConfig;
import com.google.gerrit.index.IndexRewriter;
import com.google.gerrit.index.QueryOptions;
import com.google.gerrit.index.Schema;
import com.google.gerrit.index.SchemaFieldDefs.SchemaField;
import com.google.gerrit.index.query.AndCardinalPredicate;
import com.google.gerrit.index.query.AndPredicate;
import com.google.gerrit.index.query.HasCardinality;
import com.google.gerrit.index.query.IndexPredicate;
import com.google.gerrit.index.query.LimitPredicate;
import com.google.gerrit.index.query.NotPredicate;
import com.google.gerrit.index.query.OrCardinalPredicate;
import com.google.gerrit.index.query.OrPredicate;
import com.google.gerrit.index.query.PostFilterPredicate;
import com.google.gerrit.index.query.PostFilterablePredicate;
import com.google.gerrit.index.query.Predicate;
import com.google.gerrit.index.query.QueryParseException;
import com.google.gerrit.index.query.TooManyTermsInQueryException;
import com.google.gerrit.server.query.change.AndChangeSource;
import com.google.gerrit.server.query.change.ChangeData;
import com.google.gerrit.server.query.change.ChangeDataSource;
import com.google.gerrit.server.query.change.ChangeIndexPredicate;
import com.google.gerrit.server.query.change.ChangeQueryBuilder;
import com.google.gerrit.server.query.change.ChangeStatusPredicate;
import com.google.gerrit.server.query.change.IsSubmittablePredicate;
import com.google.gerrit.server.query.change.OrSource;
import com.google.inject.Inject;
import com.google.inject.Singleton;
import java.util.ArrayList;
import java.util.BitSet;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.eclipse.jgit.util.MutableInteger;

/** Rewriter that pushes boolean logic into the secondary index. */
@Singleton
public class ChangeIndexRewriter implements IndexRewriter<ChangeData> {
  private static final FluentLogger logger = FluentLogger.forEnclosingClass();

  /** Set of all open change statuses. */
  public static final ImmutableSet<Change.Status> OPEN_STATUSES;

  /** Set of all closed change statuses. */
  public static final ImmutableSet<Change.Status> CLOSED_STATUSES;

  static {
    EnumSet<Change.Status> open = EnumSet.noneOf(Change.Status.class);
    EnumSet<Change.Status> closed = EnumSet.noneOf(Change.Status.class);
    for (Change.Status s : Change.Status.values()) {
      if (s.isOpen()) {
        open.add(s);
      } else {
        closed.add(s);
      }
    }
    OPEN_STATUSES = Sets.immutableEnumSet(open);
    CLOSED_STATUSES = Sets.immutableEnumSet(closed);
  }

  /**
   * Get the set of statuses that changes matching the given predicate may have.
   *
   * @param in predicate
   * @return the maximal set of statuses that any changes matching the input predicates may have,
   *     based on examining boolean and {@link ChangeStatusPredicate}s.
   */
  public static Set<Change.Status> getPossibleStatus(Predicate<ChangeData> in) {
    EnumSet<Change.Status> s = extractStatus(in);
    return s != null ? s : EnumSet.allOf(Change.Status.class);
  }

  private static @Nullable EnumSet<Change.Status> extractStatus(Predicate<ChangeData> in) {
    if (in instanceof ChangeStatusPredicate changeStatusPredicate) {
      Status status = changeStatusPredicate.getStatus();
      return status != null ? EnumSet.of(status) : null;
    } else if (in instanceof NotPredicate) {
      EnumSet<Status> s = extractStatus(in.getChild(0));
      return s != null ? EnumSet.complementOf(s) : null;
    } else if (in instanceof OrPredicate) {
      EnumSet<Change.Status> r = null;
      int childrenWithStatus = 0;
      for (int i = 0; i < in.getChildCount(); i++) {
        EnumSet<Status> c = extractStatus(in.getChild(i));
        if (c != null) {
          if (r == null) {
            r = EnumSet.noneOf(Change.Status.class);
          }
          r.addAll(c);
          childrenWithStatus++;
        }
      }
      if (r != null && childrenWithStatus < in.getChildCount()) {
        // At least one child supplied a status but another did not.
        // Assume all statuses for the children that did not feed a
        // status at this part of the tree. This matches behavior if
        // the child was used at the root of a query.
        return EnumSet.allOf(Change.Status.class);
      }
      return r;
    } else if (in instanceof AndPredicate) {
      EnumSet<Change.Status> r = null;
      for (int i = 0; i < in.getChildCount(); i++) {
        EnumSet<Change.Status> c = extractStatus(in.getChild(i));
        if (c != null) {
          if (r == null) {
            r = EnumSet.allOf(Change.Status.class);
          }
          r.retainAll(c);
        }
      }
      return r;
    }
    return null;
  }

  private final ChangeIndexCollection indexes;
  private final IndexConfig config;

  @Inject
  ChangeIndexRewriter(ChangeIndexCollection indexes, IndexConfig config) {
    this.indexes = indexes;
    this.config = config;
  }

  @Override
  public Predicate<ChangeData> rewrite(Predicate<ChangeData> in, QueryOptions opts)
      throws QueryParseException {
    Predicate<ChangeData> s = rewriteImpl(in, opts);
    if (!(s instanceof ChangeDataSource)) {
      logger.atFine().log(
          "Query rewrite did not produce a ChangeDataSource; falling back to full-status index"
              + " scan (and(or(open,closed), ...)). Original query: %s, rewritten: %s",
          in, s);
      in = Predicate.and(Predicate.or(open(), closed()), in);
      s = rewriteImpl(in, opts);
    }
    if (!(s instanceof ChangeDataSource)) {
      throw new QueryParseException("invalid query: " + s);
    }
    return s;
  }

  private Predicate<ChangeData> rewriteImpl(Predicate<ChangeData> in, QueryOptions opts)
      throws QueryParseException {
    ChangeIndex index = indexes.getSearchIndex();

    MutableInteger leafTerms = new MutableInteger();
    Predicate<ChangeData> out = rewriteImpl(in, index, opts, leafTerms);
    if (leafTerms.value > config.maxTerms()) {
      Predicate<ChangeData> filtered = postFilterToFitMaxTerms(in, leafTerms.value);
      if (!isSameInstance(filtered, in)) {
        in = filtered;
        leafTerms = new MutableInteger();
        out = rewriteImpl(in, index, opts, leafTerms);
      }
      if (leafTerms.value > config.maxTerms()) {
        throw new TooManyTermsInQueryException(leafTerms.value, config.maxTerms());
      }
    }
    if (isSameInstance(in, out) || out instanceof IndexPredicate) {
      return new IndexedChangeQuery(index, out, opts);
    } else if (out == null /* cannot rewrite */) {
      return in;
    } else {
      return out;
    }
  }

  /**
   * Rewrite a single predicate subtree.
   *
   * @param in predicate to rewrite.
   * @param index index whose schema determines which fields are indexed.
   * @param opts other query options.
   * @param leafTerms number of leaf index query terms encountered so far.
   * @return {@code null} if no part of this subtree can be queried directly in the index, the
   *     original predicate {@code in} if the entire subtree can, or a semantically equivalent
   *     predicate with the indexed subtrees wrapped in index queries. When none of the children are
   *     directly indexed, any existing {@link ChangeDataSource} children are preserved intact, as
   *     can happen for a subtree of plugin data sources.
   * @throws QueryParseException if the underlying index implementation does not support this
   *     predicate.
   */
  @Nullable
  private Predicate<ChangeData> rewriteImpl(
      Predicate<ChangeData> in, ChangeIndex index, QueryOptions opts, MutableInteger leafTerms)
      throws QueryParseException {
    in = IsSubmittablePredicate.rewrite(in);
    if (isIndexPredicate(in, index)) {
      ++leafTerms.value;
      return in;
    } else if (in instanceof LimitPredicate) {
      // Replace any limits with the limit provided by the caller. The caller
      // should have already searched the predicate tree for limit predicates
      // and included that in their limit computation.
      return new LimitPredicate<>(ChangeQueryBuilder.FIELD_LIMIT, opts.limit());
    } else if (in instanceof OrPredicate && in.getChildCount() == 0) {
      ++leafTerms.value;
      // An empty OrPredicate will never match anything, but will scan all
      // changes unless handled here. Return the none() wrapped so it is a ChangeDataSource and a
      // parent OrPredicate can still fold into an OrSource; a bare none() would force the
      // top-level rewrite() fallback and(or(open,closed), in) and a full index scan.
      return new IndexedChangeQuery(index, ChangeIndexPredicate.none(), opts);
    } else if (!isRewritePossible(in)) {
      if (in instanceof IndexPredicate) {
        throw new QueryParseException("Unsupported index predicate: " + in.toString());
      }
      return null; // magic to indicate "in" cannot be rewritten
    }

    int n = in.getChildCount();
    BitSet isIndexed = new BitSet(n);
    BitSet notIndexed = new BitSet(n);
    BitSet rewritten = new BitSet(n);
    BitSet changeSource = new BitSet(n);
    List<Predicate<ChangeData>> newChildren = Lists.newArrayListWithCapacity(n);
    for (int i = 0; i < n; i++) {
      Predicate<ChangeData> c = in.getChild(i);
      Predicate<ChangeData> nc = rewriteImpl(c, index, opts, leafTerms);
      if (isSameInstance(nc, c)) {
        isIndexed.set(i);
        newChildren.add(c);
      } else if (nc == null /* cannot rewrite c */) {
        if (c instanceof ChangeDataSource) {
          changeSource.set(i);
        }
        notIndexed.set(i);
        newChildren.add(c);
      } else {
        if (nc instanceof ChangeDataSource) {
          changeSource.set(i);
        }
        rewritten.set(i);
        newChildren.add(nc);
      }
    }

    if (in instanceof AndPredicate && newChildren.stream().anyMatch(ChangeIndexRewriter::isNone)) {
      ++leafTerms.value;
      // Shortcut the AND none() and ensure we return a ChangeDataSource so an enclosing
      // OrPredicate can be re-written as an OrSource.
      return new IndexedChangeQuery(index, ChangeIndexPredicate.none(), opts);
    }
    if (isIndexed.cardinality() == n) {
      return in; // All children are indexed, leave as-is for parent.
    } else if (notIndexed.cardinality() == n) {
      if (changeSource.cardinality() == n) {
        return copy(in, newChildren);
      }
      return null; // Can't rewrite any children, so cannot rewrite in.
    } else if (rewritten.cardinality() == n) {
      // All children were rewritten.
      if (changeSource.cardinality() == n) {
        return copy(in, newChildren);
      }
      return in.copy(newChildren);
    }
    return partitionChildren(in, newChildren, isIndexed, index, opts);
  }

  private boolean isIndexPredicate(Predicate<ChangeData> in, ChangeIndex index) {
    if (!(in instanceof IndexPredicate)) {
      return false;
    }
    IndexPredicate<ChangeData> p = (IndexPredicate<ChangeData>) in;

    SchemaField<ChangeData, ?> field = p.getField();
    Schema<ChangeData> schema = index.getSchema();
    return schema.hasField(field);
  }

  private Predicate<ChangeData> partitionChildren(
      Predicate<ChangeData> in,
      List<Predicate<ChangeData>> newChildren,
      BitSet isIndexed,
      ChangeIndex index,
      QueryOptions opts)
      throws QueryParseException {
    if (isIndexed.isEmpty()) {
      // A rewritten child may itself be a ChangeDataSource (for example, an OR of plugin
      // datasources), while its sibling is a non-indexed ChangeDataSource. Keep that tree intact
      // rather than adding a match-all index query, which could be selected ahead of the more
      // selective datasource.
      return copy(in, newChildren);
    }
    if (isIndexed.cardinality() == 1) {
      int i = isIndexed.nextSetBit(0);
      Predicate<ChangeData> indexed = newChildren.remove(i);
      newChildren.add(0, new IndexedChangeQuery(index, copy(indexed, indexed.getChildren()), opts));
      return copy(in, newChildren);
    }

    // Group all indexed predicates into a wrapped subtree.
    List<Predicate<ChangeData>> indexed = Lists.newArrayListWithCapacity(isIndexed.cardinality());

    List<Predicate<ChangeData>> all =
        Lists.newArrayListWithCapacity(newChildren.size() - isIndexed.cardinality() + 1);

    for (int i = 0; i < newChildren.size(); i++) {
      Predicate<ChangeData> c = newChildren.get(i);
      if (isIndexed.get(i)) {
        indexed.add(c);
      } else {
        all.add(c);
      }
    }
    all.add(0, new IndexedChangeQuery(index, copy(in, indexed), opts));
    return copy(in, all);
  }

  private Predicate<ChangeData> copy(Predicate<ChangeData> in, List<Predicate<ChangeData>> all) {
    if (in instanceof AndPredicate) {
      Optional<Predicate<ChangeData>> atLeastOneChangeDataSource =
          all.stream().filter(p -> (p instanceof ChangeDataSource)).findAny();
      if (atLeastOneChangeDataSource.isPresent()) {
        return new AndChangeSource(all, config);
      }
      Optional<Predicate<ChangeData>> atLeastOneCardinalPredicate =
          all.stream().filter(p -> (p instanceof HasCardinality)).findAny();
      if (atLeastOneCardinalPredicate.isPresent()) {
        return new AndCardinalPredicate<>(all);
      }
    } else if (in instanceof OrPredicate) {
      Optional<Predicate<ChangeData>> nonChangeDataSource =
          all.stream().filter(p -> !(p instanceof ChangeDataSource)).findAny();
      if (!nonChangeDataSource.isPresent()) {
        return new OrSource(all);
      }
      Optional<Predicate<ChangeData>> nonHasCardinality =
          all.stream().filter(p -> !(p instanceof HasCardinality)).findAny();
      if (!nonHasCardinality.isPresent()) {
        return new OrCardinalPredicate<>(all);
      }
    }
    return in.copy(all);
  }

  /**
   * Returns {@code in} with enough {@link PostFilterablePredicate} conjuncts moved to post-filters
   * to bring the query from {@code leafTerms} down to at most {@code index.maxTerms} terms, or
   * {@code in} itself if it has none. The largest conjuncts are moved first, since they free the
   * most terms while keeping as many small, selective predicates as possible in the index.
   *
   * <p>Only predicates that are reached through {@link AndPredicate}s alone, possibly negated, are
   * moved. The query is then {@code rest AND postfilter(p)}, so the index still evaluates all of
   * {@code rest}. Moving a predicate below an {@link OrPredicate} or a negated subtree could leave
   * its index siblings without a data source, and they would be evaluated with {@code match()},
   * which does not always agree with the index (e.g. for full-text fields).
   *
   * <p>If moving all of them is still not enough, all are moved and the caller still fails the
   * query.
   */
  private Predicate<ChangeData> postFilterToFitMaxTerms(Predicate<ChangeData> in, int leafTerms) {
    List<Predicate<ChangeData>> candidates = new ArrayList<>();
    collectPostFilterableConjuncts(in, candidates);
    if (candidates.isEmpty()) {
      return in;
    }
    candidates.sort(Comparator.comparingInt(ChangeIndexRewriter::countLeafTerms).reversed());
    Set<Predicate<ChangeData>> toPostFilter = Sets.newIdentityHashSet();
    List<Predicate<ChangeData>> conjuncts = new ArrayList<>();
    int remaining = leafTerms;
    for (Predicate<ChangeData> p : candidates) {
      if (remaining <= config.maxTerms()) {
        break;
      }
      toPostFilter.add(p);
      conjuncts.add(postFiltered(p));
      remaining -= countLeafTerms(p);
    }
    logger.atInfo().atMostEvery(1, MINUTES).log(
        "Query has %d index terms, more than index.maxTerms (%d); evaluating %d of %d"
            + " post-filterable predicates after the index search instead",
        leafTerms, config.maxTerms(), toPostFilter.size(), candidates.size());
    Predicate<ChangeData> rest = without(in, toPostFilter);
    if (rest != null) {
      conjuncts.add(0, rest);
    }
    return conjuncts.size() == 1 ? conjuncts.get(0) : Predicate.and(conjuncts);
  }

  private static void collectPostFilterableConjuncts(
      Predicate<ChangeData> p, List<Predicate<ChangeData>> out) {
    if (isPostFilterable(p) || (p instanceof NotPredicate && isPostFilterable(p.getChild(0)))) {
      out.add(p);
    } else if (p instanceof AndPredicate) {
      for (Predicate<ChangeData> c : p.getChildren()) {
        collectPostFilterableConjuncts(c, out);
      }
    }
  }

  private static boolean isPostFilterable(Predicate<ChangeData> p) {
    return p instanceof PostFilterablePredicate;
  }

  private static Predicate<ChangeData> postFiltered(Predicate<ChangeData> p) {
    return p instanceof NotPredicate
        ? Predicate.not(new PostFilteredPredicate(p.getChild(0)))
        : new PostFilteredPredicate(p);
  }

  /**
   * Returns {@code p} without the conjuncts in {@code remove}, or {@code null} if nothing is left.
   */
  @Nullable
  private static Predicate<ChangeData> without(
      Predicate<ChangeData> p, Set<Predicate<ChangeData>> remove) {
    if (remove.contains(p)) {
      return null;
    }
    if (!(p instanceof AndPredicate)) {
      return p;
    }
    List<Predicate<ChangeData>> children = new ArrayList<>(p.getChildCount());
    boolean changed = false;
    for (Predicate<ChangeData> c : p.getChildren()) {
      Predicate<ChangeData> nc = without(c, remove);
      changed |= !isSameInstance(nc, c);
      if (nc != null) {
        children.add(nc);
      }
    }
    if (!changed) {
      return p;
    }
    if (children.size() <= 1) {
      return children.isEmpty() ? null : children.get(0);
    }
    return p.copy(children);
  }

  /**
   * Counts index terms the same way {@link #rewriteImpl} does for a fully indexed subtree.
   *
   * <p>Unlike {@link #rewriteImpl}, this does not check that each field is in the index schema, so
   * it may overcount a subtree with fields the index does not have. That can only post-filter more
   * than needed, which is slower but returns the same results.
   */
  private static int countLeafTerms(Predicate<ChangeData> p) {
    if (p instanceof IndexPredicate) {
      return 1;
    }
    int n = 0;
    for (Predicate<ChangeData> c : p.getChildren()) {
      n += countLeafTerms(c);
    }
    return n;
  }

  /**
   * Evaluates a {@link PostFilterablePredicate} with its {@code match()}, hiding its index children
   * so the rewriter does not send them to the index.
   */
  private static class PostFilteredPredicate extends PostFilterPredicate<ChangeData> {
    private final Predicate<ChangeData> delegate;

    PostFilteredPredicate(Predicate<ChangeData> delegate) {
      super("postfilter", delegate.toString());
      this.delegate = delegate;
    }

    @Override
    public boolean match(ChangeData cd) {
      return delegate.asMatchable().match(cd);
    }

    @Override
    public int getCost() {
      return delegate.asMatchable().getCost();
    }
  }

  private static boolean isRewritePossible(Predicate<ChangeData> p) {
    return p.getChildCount() > 0
        && (p instanceof AndPredicate || p instanceof OrPredicate || p instanceof NotPredicate);
  }

  /**
   * Returns true if {@code p} is a none() predicate that matches no changes, whether bare or
   * wrapped in an {@link IndexedChangeQuery}. The empty-OrPredicate and AndPredicate short-circuits
   * wrap none() in an IndexedChangeQuery so it stays a {@link ChangeDataSource}, so both forms must
   * be recognized here.
   */
  private static boolean isNone(Predicate<ChangeData> p) {
    if (p.equals(ChangeIndexPredicate.none())) {
      return true;
    }
    return p instanceof IndexedChangeQuery
        && p.getChildCount() == 1
        && p.getChild(0).equals(ChangeIndexPredicate.none());
  }

  @SuppressWarnings("ReferenceEquality")
  private static <T> boolean isSameInstance(T a, T b) {
    return a == b;
  }
}
