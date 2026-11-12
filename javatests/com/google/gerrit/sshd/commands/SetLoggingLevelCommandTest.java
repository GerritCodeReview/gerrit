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

package com.google.gerrit.sshd.commands;

import static com.google.common.truth.Truth.assertThat;
import static org.junit.Assert.assertThrows;

import com.google.gerrit.sshd.BaseCommand.UnloggedFailure;
import java.time.Duration;
import org.junit.Test;

/** Unit tests for {@link SetLoggingLevelCommand}. */
public class SetLoggingLevelCommandTest {

  @Test
  public void validDurationsParse() throws Exception {
    assertThat(parse("30min")).isEqualTo(Duration.ofMinutes(30));
    assertThat(parse("2h")).isEqualTo(Duration.ofHours(2));
    assertThat(parse("1day")).isEqualTo(Duration.ofDays(1));
  }

  @Test
  public void absentOptionParsesToNull() throws Exception {
    assertThat(parse(null)).isNull();
  }

  @Test
  public void invalidDurationsFail() {
    assertThrows(UnloggedFailure.class, () -> parse("0"));
    assertThrows(UnloggedFailure.class, () -> parse("0s"));
    assertThrows(UnloggedFailure.class, () -> parse(""));
    assertThrows(UnloggedFailure.class, () -> parse("-1s"));
    assertThrows(UnloggedFailure.class, () -> parse("bogus"));
  }

  private static Duration parse(String resetAfter) throws UnloggedFailure {
    SetLoggingLevelCommand cmd = new SetLoggingLevelCommand(/* manager= */ null);
    cmd.resetAfter = resetAfter;
    return cmd.parseResetAfter();
  }
}
