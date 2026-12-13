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

package com.google.gerrit.server.change;

import static com.google.common.truth.Truth.assertThat;
import static com.google.gerrit.server.change.IncludedInUtil.REF_NAME_ORDER;

import com.google.common.collect.ImmutableList;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import org.junit.Test;

public class IncludedInUtilTest {
  private static void assertSorted(String... expected) {
    List<String> names = new ArrayList<>(ImmutableList.copyOf(expected));
    Collections.reverse(names);
    names.sort(REF_NAME_ORDER);
    assertThat(names).containsExactlyElementsIn(expected).inOrder();
    Collections.shuffle(names);
    names.sort(REF_NAME_ORDER);
    assertThat(names).containsExactlyElementsIn(expected).inOrder();
  }

  @Test
  public void numbersByValue() {
    assertSorted("21.9.0", "21.10.0", "21.99.0", "21.100.0", "22.0.0");
    assertSorted("v1.9", "v1.10", "v2.0");
    assertSorted("stable-3.9", "stable-3.10", "stable-3.13");
  }

  @Test
  public void numbersBeyondLong() {
    assertSorted("1.99999999999999999999", "1.100000000000000000000");
  }

  @Test
  public void otherCharsByCharValue() {
    assertSorted("2.17.0", "2.17.0-master", "2.17.1");
    assertSorted("master", "release", "v1");
    assertSorted("3.25.389", "3.25.389.audio-connector", "3.25.390");
  }

  @Test
  public void leadingZeros() {
    assertSorted("3.26.0", "3.26.000", "3.26.001", "3.26.2", "3.26.010", "3.26.11");
  }

  @Test
  public void prefixFirst() {
    assertSorted("v1", "v1.0", "v1a");
  }
}
