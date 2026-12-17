// Copyright (C) 2019 The Android Open Source Project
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

package com.google.gerrit.json;

import static com.google.common.truth.Truth.assertThat;
import static com.google.common.truth.Truth.assertWithMessage;

import com.google.gson.JsonPrimitive;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import org.junit.Test;

public class SqlTimestampDeserializerTest {

  private final SqlTimestampDeserializer deserializer = new SqlTimestampDeserializer();

  @Test
  public void emptyStringIsDeserializedToMagicTimestamp() {
    Timestamp timestamp = deserializer.deserialize(new JsonPrimitive(""), Timestamp.class, null);
    assertThat(timestamp).isEqualTo(Timestamp.from(Instant.EPOCH));
  }

  @Test
  public void serializesInRestApiTimestampFormat() {
    // Documentation/rest-api.txt, section "Timestamp": UTC, 'yyyy-mm-dd hh:mm:ss.fffffffff'.
    // Only milliseconds are written, the other fractional digits are zeros.
    assertThat(serialize("1970-01-01T00:00:00Z")).isEqualTo("1970-01-01 00:00:00.000000000");
    assertThat(serialize("2026-11-26T14:34:35.160Z")).isEqualTo("2026-11-26 14:34:35.160000000");
    assertThat(serialize("2000-02-29T08:15:30.007Z")).isEqualTo("2000-02-29 08:15:30.007000000");
    assertThat(serialize("9999-12-31T23:59:59.999Z")).isEqualTo("9999-12-31 23:59:59.999000000");

    Timestamp withNanos = Timestamp.from(Instant.parse("2026-11-26T14:34:35Z"));
    withNanos.setNanos(123_456_789);
    assertThat(serialize(withNanos)).isEqualTo("2026-11-26 14:34:35.123000000");
  }

  @Test
  public void serializesLikeUsLocaleInAnyJvmLocale() {
    // Match the documented REST API timestamp format (Gregorian years and ASCII digits), even if
    // the default locale of the JVM uses another calendar or other digits.
    List<Timestamp> timestamps =
        List.of(
            Timestamp.from(Instant.parse("2026-11-26T14:34:35.160Z")),
            Timestamp.from(Instant.parse("1000-01-01T00:00:00Z")),
            Timestamp.from(Instant.parse("+10000-01-01T00:00:00Z")));
    Locale saved = Locale.getDefault();
    try {
      Locale.setDefault(Locale.US);
      List<String> expected =
          timestamps.stream()
              .map(t -> deserializer.serialize(t, Timestamp.class, null).getAsString())
              .toList();
      // A formatter that follows the JVM locale would write the first timestamp as:
      //   en-US:                2026-11-26 14:34:35.160000000
      //   th-TH:                2569-11-26 14:34:35.160000000  (Buddhist year)
      //   ar-EG:                ٢٠٢٦-١١-٢٦ ١٤:٣٤:٣٥.١٦٠000000  (Arabic-Indic digits)
      //   ja-JP-u-ca-japanese:  8-11-26 14:34:35.160000000     (Japanese era year)
      for (Locale l :
          List.of(
              Locale.forLanguageTag("th-TH"),
              Locale.forLanguageTag("ar-EG"),
              Locale.forLanguageTag("ja-JP-u-ca-japanese"))) {
        Locale.setDefault(l);
        assertWithMessage("%s", l)
            .that(
                timestamps.stream()
                    .map(t -> deserializer.serialize(t, Timestamp.class, null).getAsString())
                    .toList())
            .isEqualTo(expected);
      }
    } finally {
      Locale.setDefault(saved);
    }
  }

  private String serialize(String instant) {
    return serialize(Timestamp.from(Instant.parse(instant)));
  }

  private String serialize(Timestamp timestamp) {
    return deserializer.serialize(timestamp, Timestamp.class, null).getAsString();
  }
}
