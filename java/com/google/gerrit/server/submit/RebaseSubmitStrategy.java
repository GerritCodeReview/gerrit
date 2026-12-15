// Copyright (C) 2012 The Android Open Source Project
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

package com.google.gerrit.server.submit;

import static com.google.common.base.Preconditions.checkState;
import static com.google.gerrit.server.submit.CommitMergeStatus.EMPTY_COMMIT;

import com.google.common.collect.ImmutableList;
import com.google.gerrit.common.Nullable;
import com.google.gerrit.entities.BooleanProjectConfig;
import com.google.gerrit.entities.BranchNameKey;
import com.google.gerrit.entities.PatchSet;
import com.google.gerrit.exceptions.StorageException;
import com.google.gerrit.extensions.restapi.BadRequestException;
import com.google.gerrit.extensions.restapi.MergeConflictException;
import com.google.gerrit.extensions.restapi.ResourceConflictException;
import com.google.gerrit.extensions.restapi.RestApiException;
import com.google.gerrit.server.ChangeUtil;
import com.google.gerrit.server.change.RebaseChangeOp;
import com.google.gerrit.server.git.CodeReviewCommit;
import com.google.gerrit.server.git.MergeTip;
import com.google.gerrit.server.patch.DiffNotAvailableException;
import com.google.gerrit.server.permissions.PermissionBackendException;
import com.google.gerrit.server.project.InvalidChangeOperationException;
import com.google.gerrit.server.project.NoSuchChangeException;
import com.google.gerrit.server.query.change.ChangeData;
import com.google.gerrit.server.update.ChangeContext;
import com.google.gerrit.server.update.PostUpdateContext;
import com.google.gerrit.server.update.RepoContext;
import java.io.IOException;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.eclipse.jgit.lib.ObjectId;
import org.eclipse.jgit.revwalk.RevCommit;
import org.eclipse.jgit.revwalk.RevWalk;
import org.eclipse.jgit.revwalk.filter.RevFilter;

/** This strategy covers RebaseAlways and RebaseIfNecessary ones. */
public class RebaseSubmitStrategy extends SubmitStrategy {
  // Maximum number of ancestors to inspect when walking a change's single-parent stack for a
  // rebased-and-merged base, to bound index and NoteDb queries on deeply stacked conflicting
  // chains. This does not limit how many commits have landed on the target branch since the stack
  // was uploaded.
  private static final int MAX_ANCESTOR_DEPTH = 50;

  private final boolean rebaseAlways;

  RebaseSubmitStrategy(SubmitStrategy.Arguments args, boolean rebaseAlways) {
    super(args);
    this.rebaseAlways = rebaseAlways;
  }

  @Override
  public ImmutableList<SubmitStrategyOp> buildOps(Collection<CodeReviewCommit> toMerge) {
    List<CodeReviewCommit> sorted;
    try {
      sorted = args.rebaseSorter.sort(toMerge);
    } catch (IOException | StorageException e) {
      throw new StorageException("Commit sorting failed", e);
    }

    ImmutableList.Builder<SubmitStrategyOp> ops =
        ImmutableList.builderWithExpectedSize(sorted.size());
    boolean first = true;
    while (!sorted.isEmpty()) {
      CodeReviewCommit n = sorted.remove(0);
      if (first && args.mergeTip.getInitialTip() == null) {
        // TODO(tandrii): Cherry-Pick strategy does this too, but it's wrong
        // and can be fixed.
        ops.add(new FastForwardOp(args, n));
      } else if (n.getParentCount() == 0) {
        ops.add(new RebaseRootOp(n));
      } else {
        ops.add(new RebaseOneOp(n));
      }
      first = false;
    }
    return ops.build();
  }

  private class RebaseRootOp extends SubmitStrategyOp {
    private RebaseRootOp(CodeReviewCommit toMerge) {
      super(RebaseSubmitStrategy.this.args, toMerge);
    }

    @Override
    public void updateRepoImpl(RepoContext ctx) {
      // Refuse to merge a root commit into an existing branch, we cannot obtain
      // a delta for the cherry-pick to apply.
      toMerge.setStatusCode(CommitMergeStatus.CANNOT_REBASE_ROOT);
    }
  }

  private class RebaseOneOp extends SubmitStrategyOp {
    private RebaseChangeOp rebaseOp;
    private CodeReviewCommit newCommit;
    private PatchSet.Id newPatchSetId;

    private RebaseOneOp(CodeReviewCommit toMerge) {
      super(RebaseSubmitStrategy.this.args, toMerge);
    }

    @Override
    public void updateRepoImpl(RepoContext ctx)
        throws InvalidChangeOperationException,
            RestApiException,
            IOException,
            PermissionBackendException,
            DiffNotAvailableException {
      if (!rebaseAlways
          && args.mergeUtil.canFastForward(
              args.mergeSorter, args.mergeTip.getCurrentTip(), args.rw, toMerge)) {
        if (args.project.is(BooleanProjectConfig.REJECT_EMPTY_COMMIT)
            && toMerge.getTree().equals(toMerge.getParent(0).getTree())) {
          toMerge.setStatusCode(EMPTY_COMMIT);
          return;
        }

        args.mergeTip.moveTipTo(amendGitlink(toMerge), toMerge);
        toMerge.setStatusCode(CommitMergeStatus.CLEAN_MERGE);
        acceptMergeTip(args.mergeTip);
        return;
      }

      args.rw.parseBody(toMerge);
      newPatchSetId =
          ChangeUtil.nextPatchSetIdFromChangeRefs(
              ctx.getRepoView().getRefs(getId().toRefPrefix()).keySet(),
              toMerge.change().currentPatchSetId());
      // Stale read of patch set is ok; see comments in RebaseChangeOp.
      PatchSet origPs = args.psUtil.get(toMerge.getNotes(), toMerge.getPatchsetId());
      rebaseOp =
          args.rebaseFactory
              .create(toMerge.notes(), origPs, args.mergeTip.getCurrentTip())
              .setFireRevisionCreated(false)
              // Bypass approval copier since SubmitStrategyOp copy all approvals
              // later anyway.
              .setValidate(false)
              .setCheckAddPatchSetPermission(false)
              // RebaseAlways should set always modify commit message like
              // Cherry-Pick strategy.
              .setDetailedCommitMessage(rebaseAlways)
              // Do not post message after inserting new patchset because there
              // will be one about change being merged already.
              .setPostMessage(false)
              .setSendEmail(false)
              .setMatchAuthorToCommitterDate(
                  args.project.is(BooleanProjectConfig.MATCH_AUTHOR_TO_COMMITTER_DATE))
              // The votes are automatically copied and they don't count as copied votes. See
              // method's javadoc.
              .setStoreCopiedVotes(/* storeCopiedVotes= */ false)
              .setVerifyNeedsRebase(/* verifyNeedsRebase= */ !rebaseAlways);

      try {
        rebaseOp.updateRepo(ctx);
      } catch (MergeConflictException | NoSuchChangeException e) {
        toMerge.setStatusCode(CommitMergeStatus.REBASE_MERGE_CONFLICT);
        throw new IntegrationConflictException(
            "Cannot rebase " + toMerge.name() + ": " + e.getMessage(), e);
      }

      newCommit = args.rw.parseCommit(rebaseOp.getRebasedCommit());
      newPatchSetId = rebaseOp.getPatchSetId();

      if (args.project.is(BooleanProjectConfig.REJECT_EMPTY_COMMIT)
          && newCommit.getTree().equals(newCommit.getParent(0).getTree())) {
        toMerge.setStatusCode(EMPTY_COMMIT);
        return;
      }
      newCommit = amendGitlink(newCommit);
      newCommit.copyFrom(toMerge);
      newCommit.setPatchsetId(newPatchSetId);
      newCommit.setStatusCode(CommitMergeStatus.CLEAN_REBASE);
      args.mergeTip.moveTipTo(newCommit, newCommit);
      args.commitStatus.put(args.mergeTip.getCurrentTip());
      acceptMergeTip(args.mergeTip);
    }

    @Nullable
    @Override
    public PatchSet updateChangeImpl(ChangeContext ctx)
        throws NoSuchChangeException, ResourceConflictException, IOException, BadRequestException {
      if (newCommit == null) {
        checkState(!rebaseAlways, "RebaseAlways must never fast forward");
        // otherwise, took the fast-forward option, nothing to do.
        return null;
      }

      PatchSet newPs;
      if (rebaseOp != null) {
        var _ = rebaseOp.updateChange(ctx);

        newPs = rebaseOp.getPatchSet();
      } else {
        // CherryPick
        PatchSet prevPs = args.psUtil.current(ctx.getNotes());
        newPs =
            args.psUtil.insert(
                ctx.getRevWalk(),
                ctx.getUpdate(newPatchSetId),
                newPatchSetId,
                newCommit,
                prevPs != null ? prevPs.groups() : ImmutableList.of(),
                null,
                null);
      }
      ctx.getChange()
          .setCurrentPatchSet(
              args.patchSetInfoFactory.get(ctx.getRevWalk(), newCommit, newPatchSetId));
      newCommit.setNotes(ctx.getNotes());
      return newPs;
    }

    @Override
    public void postUpdateImpl(PostUpdateContext ctx) {
      if (rebaseOp != null) {
        rebaseOp.postUpdate(ctx);
      }
    }
  }

  private void acceptMergeTip(MergeTip mergeTip) {
    args.alreadyAccepted.add(mergeTip.getCurrentTip());
  }

  static boolean dryRun(
      SubmitDryRun.Arguments args, CodeReviewCommit mergeTip, CodeReviewCommit toMerge) {
    if (args.mergeUtil.hasMissingDependencies(args.mergeSorter, toMerge)) {
      return false;
    }
    // Test for merge instead of cherry pick to avoid false negatives
    // on commit chains.
    if (args.mergeUtil.canMerge(args.repo, mergeTip, toMerge, /* base= */ null)) {
      return true;
    }
    // If an ancestor change in the stack was rebased when submitted onto the target branch, its
    // SHA changed, so ThreeWayMerger's default Git-graph LCA fell back to a commit before that
    // ancestor and re-applied its delta. Retry with the nearest such ancestor as the explicit
    // merge base.
    //
    // The 3-way merge is symmetric in its two sides, and the conflicts: operator relies on that by
    // caching the result under a sorted pair of commits (see ConflictKey). Try both sides in a
    // canonical order so that even if both sides have a rebased ancestor (e.g. two different
    // outdated patch sets of the same merged change), both argument orders pick the same base.
    CodeReviewCommit first = mergeTip;
    CodeReviewCommit second = toMerge;
    if (mergeTip.compareTo(toMerge) > 0) {
      first = toMerge;
      second = mergeTip;
    }
    Optional<ObjectId> base;
    try {
      base = findRebasedAncestorBase(args, first, second);
      if (base.isEmpty()) {
        base = findRebasedAncestorBase(args, second, first);
      }
    } catch (IOException e) {
      // Like MergeUtil#canMerge, report repository errors as StorageException: the conflicts:
      // operator treats an IOException from the dry run as "no conflict" and caches that.
      throw new StorageException(
          String.format(
              "Cannot find rebased ancestor between %s and %s", mergeTip.name(), toMerge.name()),
          e);
    }
    if (base.isPresent()) {
      return args.mergeUtil.canMerge(args.repo, mergeTip, toMerge, base.get());
    }
    return false;
  }

  /**
   * Finds the nearest ancestor of {@code start} whose change was submitted with a different commit
   * SHA (i.e. was rebased on submit) that is reachable from {@code target}.
   *
   * <p>The walk continues past ancestors whose change is not merged yet (whether open or abandoned)
   * as well as ancestors that were rebased on submit to a commit not reachable from {@code target}.
   * Both dry-run caches are keyed by commit only, so the result must not change when an
   * intermediate ancestor is abandoned, restored, or submitted after {@code target} was created.
   *
   * <p>Index and NoteDb errors propagate as {@link StorageException}, and {@link #dryRun} wraps
   * repository {@link IOException}s in {@link StorageException} as well, so neither the
   * mergeability cache nor the conflicts cache records a result for a failed check.
   */
  private static Optional<ObjectId> findRebasedAncestorBase(
      SubmitDryRun.Arguments args, CodeReviewCommit target, CodeReviewCommit start)
      throws IOException {
    if (start.getParentCount() != 1) {
      return Optional.empty();
    }
    // Use a separate RevWalk sharing the existing ObjectReader so MergeBaseGenerator's REWRITE
    // flags in getMergeBase and isMergedInto do not mutate args.rw.
    try (RevWalk rw = new RevWalk(args.rw.getObjectReader())) {
      rw.setRetainBody(false);
      RevCommit targetCommit = rw.parseCommit(target);
      RevCommit current = rw.parseCommit(start);
      // null if target and start's parent have no merge base or several (criss-cross history).
      RevCommit lca = getMergeBase(rw, targetCommit, rw.parseCommit(current.getParent(0)));
      if (targetCommit.equals(lca)) {
        return Optional.empty();
      }

      for (int depth = 0; depth < MAX_ANCESTOR_DEPTH && current.getParentCount() == 1; depth++) {
        RevCommit parent = rw.parseCommit(current.getParent(0));

        // If parent is already reachable from target in the commit graph, no ancestor at or below
        // it was rewritten on submit; ThreeWayMerger's default LCA in canMerge will already find
        // parent.
        if (lca != null ? parent.equals(lca) : rw.isMergedInto(parent, targetCommit)) {
          return Optional.empty();
        }

        // Look up the parent change on the destination branch by its patchset commit SHA.
        List<ChangeData> changes =
            args.queryProvider.get().byBranchCommit(args.destBranch, parent.name());

        boolean keepWalking = false;
        for (ChangeData cd : changes) {
          switch (getAncestorState(rw, cd, args.destBranch, parent, targetCommit)) {
            case MERGED_INTO_TARGET -> {
              return Optional.of(parent.copy());
            }
            case CONTINUE -> keepWalking = true;
            case OTHER -> {}
          }
        }
        if (!keepWalking) {
          return Optional.empty();
        }
        current = parent;
      }
    }
    return Optional.empty();
  }

  @Nullable
  private static RevCommit getMergeBase(RevWalk rw, RevCommit a, RevCommit b) throws IOException {
    rw.reset();
    rw.setRevFilter(RevFilter.MERGE_BASE);
    rw.markStart(a);
    rw.markStart(b);
    RevCommit base = rw.next();
    if (base == null || rw.next() != null) {
      return null;
    }
    return base;
  }

  private enum AncestorState {
    MERGED_INTO_TARGET,
    CONTINUE,
    OTHER
  }

  private static AncestorState getAncestorState(
      RevWalk rw, ChangeData cd, BranchNameKey destBranch, RevCommit commit, RevCommit target)
      throws IOException {
    // Reload from NoteDb if the indexed change is not already in the terminal MERGED state so
    // asynchronous index lag right after an ancestor is submitted cannot return a stale NEW
    // status and poison the immutable MergeabilityCache.
    if (cd.change() == null || !cd.change().isMerged()) {
      cd.reloadChange();
    }
    // The index entry that matched the branch may be stale, e.g. if the change was moved.
    if (!cd.change().getDest().equals(destBranch)) {
      return AncestorState.OTHER;
    }
    if (cd.change().isMerged()) {
      if (cd.currentPatchSet() != null) {
        ObjectId mergedCommitId = cd.currentPatchSet().commitId();
        // Merged as this commit itself (not rewritten on submit), and we already know commit is
        // not reachable from target, so stop walking along branch history.
        if (mergedCommitId.equals(commit)) {
          return AncestorState.OTHER;
        }
        RevCommit mergedCommit = rw.parseCommit(mergedCommitId);
        if (rw.isMergedInto(mergedCommit, target)) {
          return AncestorState.MERGED_INTO_TARGET;
        }
        // Rebased on submit to a commit not in target (e.g. submitted after target was created):
        // keep walking so the cached dry-run result does not depend on whether this ancestor has
        // been submitted yet.
        return AncestorState.CONTINUE;
      }
      return AncestorState.OTHER;
    }
    return AncestorState.CONTINUE;
  }
}
