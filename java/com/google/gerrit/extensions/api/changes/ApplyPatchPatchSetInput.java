// Copyright (C) 2022 The Android Open Source Project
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

package com.google.gerrit.extensions.api.changes;

import com.google.gerrit.common.Nullable;
import com.google.gerrit.extensions.api.accounts.AccountInput;
import com.google.gerrit.extensions.client.ListChangesOption;
import java.util.List;
import java.util.Map;

/** Information for creating a new patch set from a given patch. */
public class ApplyPatchPatchSetInput {

  /** The patch to be applied. */
  public ApplyPatchInput patch;

  /**
   * The commit message for the new patch set. If not specified, a predefined message will be used.
   */
  @Nullable public String commitMessage;

  /**
   * 40-hex digit SHA-1 of the commit which will be the parent commit of the newly created patch
   * set. If set, it must be a merged commit or a change revision on the destination branch.
   * Otherwise, the target change's branch tip will be used.
   */
  @Nullable public String base;

  /**
   * The author of the new patch set. Must include both {@link AccountInput#name} and {@link
   * AccountInput#email} fields.
   */
  @Nullable public AccountInput author;

  @Nullable public List<ListChangesOption> responseFormatOptions;

  /**
   * If {@code true}, the revision will be amended by the patch. This will use the tree of the
   * revision, apply the patch and create a new commit whose tree is the resulting tree of the
   * operation and whose parent(s) are the parent(s) of the revision.
   */
  @Nullable public Boolean amend;

  /**
   * Who to send email notifications to after the new patch set is created. If not specified,
   * defaults to {@link NotifyHandling#OWNER} if the change is work-in-progress, or {@link
   * NotifyHandling#ALL} otherwise.
   */
  @Nullable public NotifyHandling notify;

  /**
   * Additional information about whom to notify about the update as a map of {@link RecipientType}
   * to {@link NotifyInfo}.
   */
  @Nullable public Map<RecipientType, NotifyInfo> notifyDetails;
}
