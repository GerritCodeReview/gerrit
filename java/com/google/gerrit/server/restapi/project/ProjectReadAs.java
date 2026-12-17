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

package com.google.gerrit.server.restapi.project;

import com.google.gerrit.common.Nullable;
import com.google.gerrit.exceptions.StorageException;
import com.google.gerrit.extensions.restapi.AuthException;
import com.google.gerrit.extensions.restapi.UnprocessableEntityException;
import com.google.gerrit.server.CurrentUser;
import com.google.gerrit.server.account.AccountResolver;
import com.google.gerrit.server.permissions.GlobalPermission;
import com.google.gerrit.server.permissions.PermissionBackend;
import com.google.gerrit.server.permissions.PermissionBackendException;
import com.google.inject.Inject;
import com.google.inject.Provider;
import java.io.IOException;
import org.eclipse.jgit.errors.ConfigInvalidException;

/** Resolves the visibility user for project listing without impersonating the request user. */
class ProjectReadAs {
  private final Provider<CurrentUser> user;
  private final PermissionBackend permissionBackend;
  private final AccountResolver accountResolver;

  @Inject
  ProjectReadAs(
      Provider<CurrentUser> user,
      PermissionBackend permissionBackend,
      AccountResolver accountResolver) {
    this.user = user;
    this.permissionBackend = permissionBackend;
    this.accountResolver = accountResolver;
  }

  CurrentUser resolve(@Nullable String account)
      throws AuthException, UnprocessableEntityException, PermissionBackendException {
    CurrentUser caller = user.get();
    if (account == null) {
      return caller;
    }
    if (!caller.isIdentifiedUser()) {
      throw new AuthException("read-as requires an authenticated user");
    }
    permissionBackend.user(caller).check(GlobalPermission.READ_AS);
    try {
      return accountResolver.resolve(account).asUniqueUser();
    } catch (IOException | ConfigInvalidException e) {
      throw new StorageException("Cannot resolve read-as account", e);
    }
  }
}
