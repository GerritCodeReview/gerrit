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

package com.google.gerrit.server.permissions;

import com.google.gerrit.server.CurrentUser;
import com.google.gerrit.server.IdentifiedUser.ImpersonationPermissionMode;
import com.google.gerrit.server.notedb.ChangeNotes;

/**
 * Shared evaluation of {@link ChangePermission#WRITE_CHANGE} at the change-write chokepoints.
 * Internal/server users are exempt, and an impersonated write requires both the effective and the
 * real user to hold the permission. Callers supply the {@link PermissionBackend.ForChange} target
 * (the change's own ref, or a move's destination ref), built with {@code
 * ImpersonationPermissionMode.THIS_USER} so each identity is evaluated literally.
 */
public final class WriteChangePermission {

  @FunctionalInterface
  public interface ForChangeFactory {
    PermissionBackend.ForChange forUser(CurrentUser user);
  }

  /** Whether {@code user} (and, if impersonated, the real user) may write {@code notes}. */
  public static boolean isWriteAllowed(
      CurrentUser user, ChangeNotes notes, PermissionBackend permissionBackend)
      throws PermissionBackendException {
    return isWriteAllowed(
        user, u -> permissionBackend.user(u, ImpersonationPermissionMode.THIS_USER).change(notes));
  }

  public static boolean isWriteAllowed(CurrentUser user, ForChangeFactory target)
      throws PermissionBackendException {
    return mayWrite(user, target)
        && (!user.isImpersonated() || mayWrite(user.getRealUser(), target));
  }

  private static boolean mayWrite(CurrentUser user, ForChangeFactory target)
      throws PermissionBackendException {
    return user.isInternalUser() || target.forUser(user).test(ChangePermission.WRITE_CHANGE);
  }

  private WriteChangePermission() {}
}
