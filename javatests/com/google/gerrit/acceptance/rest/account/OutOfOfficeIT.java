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

package com.google.gerrit.acceptance.rest.account;

import static com.google.common.truth.Truth.assertThat;

import com.google.gerrit.acceptance.AbstractDaemonTest;
import com.google.gerrit.extensions.api.accounts.OutOfOfficeInput;
import com.google.gerrit.extensions.common.AccountInfo;
import com.google.gerrit.server.util.time.TimeUtil;
import java.time.Instant;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;

public class OutOfOfficeIT extends AbstractDaemonTest {
  private Instant now;

  @Before
  public void setUpClock() {
    now = Instant.parse("2028-12-07T12:00:00Z");
    TimeUtil.setCurrentMillisSupplier(() -> now.toEpochMilli());
  }

  @After
  public void resetClock() {
    TimeUtil.resetCurrentMillisSupplier();
  }

  @Test
  public void untilIsInclusiveAndExpiresWithoutWritingAccount() throws Exception {
    OutOfOfficeInput input = new OutOfOfficeInput();
    input.enabled = true;
    input.until = "2028-12-08";
    adminRestSession.put("/accounts/self/out_of_office", input).assertOK();

    AccountInfo account = gApi.accounts().self().get();
    assertThat(account.outOfOffice).isTrue();
    assertThat(account.outOfOfficeUntil).isEqualTo("2028-12-08");
    now = Instant.parse("2028-12-08T23:59:59Z");
    assertThat(gApi.accounts().self().get().outOfOffice).isTrue();
    now = Instant.parse("2028-12-09T00:00:00Z");
    assertThat(gApi.accounts().self().get().outOfOffice).isNull();
  }

  @Test
  public void noEndDateAndClear() throws Exception {
    OutOfOfficeInput input = new OutOfOfficeInput();
    input.enabled = true;
    adminRestSession.put("/accounts/self/out_of_office", input).assertOK();
    assertThat(gApi.accounts().self().get().outOfOffice).isTrue();
    assertThat(gApi.accounts().self().get().outOfOfficeUntil).isNull();

    input.enabled = false;
    adminRestSession.put("/accounts/self/out_of_office", input).assertOK();
    assertThat(gApi.accounts().self().get().outOfOffice).isNull();
    assertThat(gApi.accounts().self().get().outOfOfficeUntil).isNull();
  }

  @Test
  public void rejectsMissingEnabledAndDateWhenDisabled() throws Exception {
    OutOfOfficeInput input = new OutOfOfficeInput();
    adminRestSession.put("/accounts/self/out_of_office", input).assertBadRequest();
    input.enabled = false;
    input.until = "2028-12-08";
    adminRestSession.put("/accounts/self/out_of_office", input).assertBadRequest();
  }

  @Test
  public void rejectsInvalidDates() throws Exception {
    OutOfOfficeInput input = new OutOfOfficeInput();
    input.enabled = true;
    for (String date : new String[] {"2028-12-06", "2028-02-30", "not-a-date"}) {
      input.until = date;
      adminRestSession.put("/accounts/self/out_of_office", input).assertBadRequest();
    }
    assertThat(gApi.accounts().self().get().outOfOffice).isNull();
  }

  @Test
  public void onlyOwnerOrModifyAccountCanSetAvailability() throws Exception {
    OutOfOfficeInput input = new OutOfOfficeInput();
    input.enabled = true;
    userRestSession
        .put("/accounts/" + admin.id().get() + "/out_of_office", input)
        .assertForbidden();
    adminRestSession.put("/accounts/" + user.id().get() + "/out_of_office", input).assertOK();
    assertThat(gApi.accounts().id(user.id().get()).get().outOfOffice).isTrue();
  }
}
