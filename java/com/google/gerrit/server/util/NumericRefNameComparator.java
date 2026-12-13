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

package com.google.gerrit.server.util;

import java.util.Comparator;

/**
 * Orders ref names the way people read versions: runs of digits are compared by their numeric
 * value, so {@code v1.9} comes before {@code v1.10}, and everything else is compared char by char.
 * Names that differ only in leading zeros are ordered by plain string order.
 */
public final class NumericRefNameComparator implements Comparator<String> {
  public static final NumericRefNameComparator INSTANCE = new NumericRefNameComparator();

  private NumericRefNameComparator() {}

  @Override
  public int compare(String a, String b) {
    int i = 0;
    int j = 0;
    while (i < a.length() && j < b.length()) {
      char ca = a.charAt(i);
      char cb = b.charAt(j);
      if (isDigit(ca) && isDigit(cb)) {
        int startA = skipZeros(a, i);
        int startB = skipZeros(b, j);
        i = skipDigits(a, i);
        j = skipDigits(b, j);
        int c = Integer.compare(i - startA, j - startB);
        if (c != 0) {
          return c;
        }
        // The runs have the same length, so the first digit that differs decides.
        for (int k = 0; k < i - startA; k++) {
          c = Character.compare(a.charAt(startA + k), b.charAt(startB + k));
          if (c != 0) {
            return c;
          }
        }
        continue;
      }
      if (ca != cb) {
        return Character.compare(ca, cb);
      }
      i++;
      j++;
    }
    int c = Integer.compare(a.length() - i, b.length() - j);
    return c != 0 ? c : a.compareTo(b);
  }

  private static boolean isDigit(char c) {
    return c >= '0' && c <= '9';
  }

  private static int skipDigits(String s, int i) {
    while (i < s.length() && isDigit(s.charAt(i))) {
      i++;
    }
    return i;
  }

  /** Skips the leading zeros of the digit run at {@code i}, keeping its last digit. */
  private static int skipZeros(String s, int i) {
    while (i + 1 < s.length() && s.charAt(i) == '0' && isDigit(s.charAt(i + 1))) {
      i++;
    }
    return i;
  }
}
