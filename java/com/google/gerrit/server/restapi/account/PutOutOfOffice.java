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

package com.google.gerrit.server.restapi.account;

import com.google.gerrit.extensions.api.accounts.OutOfOfficeInput;
import com.google.gerrit.extensions.restapi.AuthException;
import com.google.gerrit.extensions.restapi.BadRequestException;
import com.google.gerrit.extensions.restapi.ResourceNotFoundException;
import com.google.gerrit.extensions.restapi.Response;
import com.google.gerrit.extensions.restapi.RestModifyView;
import com.google.gerrit.server.CurrentUser;
import com.google.gerrit.server.ServerInitiated;
import com.google.gerrit.server.account.AccountResource;
import com.google.gerrit.server.account.AccountState;
import com.google.gerrit.server.account.AccountsUpdate;
import com.google.gerrit.server.permissions.GlobalPermission;
import com.google.gerrit.server.permissions.PermissionBackend;
import com.google.gerrit.server.permissions.PermissionBackendException;
import com.google.gerrit.server.util.time.TimeUtil;
import com.google.inject.Inject;
import com.google.inject.Provider;
import com.google.inject.Singleton;
import java.io.IOException;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.format.DateTimeParseException;
import org.eclipse.jgit.errors.ConfigInvalidException;

@Singleton
public class PutOutOfOffice implements RestModifyView<AccountResource, OutOfOfficeInput> {
  private final Provider<CurrentUser> self;
  private final PermissionBackend permissionBackend;
  private final Provider<AccountsUpdate> accountsUpdateProvider;

  @Inject
  PutOutOfOffice(
      Provider<CurrentUser> self,
      PermissionBackend permissionBackend,
      @ServerInitiated Provider<AccountsUpdate> accountsUpdateProvider) {
    this.self = self;
    this.permissionBackend = permissionBackend;
    this.accountsUpdateProvider = accountsUpdateProvider;
  }

  @Override
  public Response<Boolean> apply(AccountResource rsrc, OutOfOfficeInput input)
      throws AuthException,
          BadRequestException,
          ResourceNotFoundException,
          PermissionBackendException,
          IOException,
          ConfigInvalidException {
    if (!self.get().hasSameAccountId(rsrc.getUser())) {
      permissionBackend.currentUser().check(GlobalPermission.MODIFY_ACCOUNT);
    }
    if (input == null || input.enabled == null) {
      throw new BadRequestException("enabled is required");
    }
    if (!input.enabled && input.until != null) {
      throw new BadRequestException("until requires out-of-office to be enabled");
    }
    if (input.until != null) {
      try {
        if (LocalDate.parse(input.until)
            .isBefore(LocalDate.ofInstant(TimeUtil.now(), ZoneOffset.UTC))) {
          throw new BadRequestException("until must not be in the past");
        }
      } catch (DateTimeParseException e) {
        throw new BadRequestException("until must be an ISO date (YYYY-MM-DD)", e);
      }
    }
    AccountState state =
        accountsUpdateProvider
            .get()
            .update(
                "Set Out of Office via API",
                rsrc.getUser().getAccountId(),
                u -> u.setOutOfOffice(input.enabled).setOutOfOfficeUntil(input.until))
            .orElseThrow(() -> new ResourceNotFoundException("account not found"));
    return Response.ok(state.account().outOfOffice());
  }
}
