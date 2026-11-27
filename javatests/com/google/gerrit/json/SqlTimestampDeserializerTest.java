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
import java.text.SimpleDateFormat;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.TimeZone;
import org.junit.Test;

public class SqlTimestampDeserializerTest {

  private final SqlTimestampDeserializer deserializer = new SqlTimestampDeserializer();

  @Test
  public void emptyStringIsDeserializedToMagicTimestamp() {
    Timestamp timestamp = deserializer.deserialize(new JsonPrimitive(""), Timestamp.class, null);
    assertThat(timestamp).isEqualTo(Timestamp.from(Instant.EPOCH));
  }

  @Test
  public void serializesLikeSimpleDateFormat() {
    List<Timestamp> timestamps = new ArrayList<>();
    // SimpleDateFormat uses the Julian calendar before 1582-10-15, so it is only a reference from
    // then on. Earlier dates are covered by serializesDatesBefore1582InGregorianCalendar.
    for (String t :
        List.of(
            "1970-01-01T00:00:00Z",
            "2026-11-26T14:34:35.160Z",
            "1582-10-15T00:00:00Z",
            "1582-10-15T00:00:00.001Z",
            "1600-02-29T08:15:30.007Z",
            "1900-02-28T23:59:59.999Z",
            "1999-12-31T23:59:59.999Z",
            "2000-02-29T12:00:00Z",
            "2024-02-29T23:59:59.050Z",
            "9999-12-31T23:59:59.999Z")) {
      timestamps.add(Timestamp.from(Instant.parse(t)));
    }
    Timestamp withNanos = Timestamp.from(Instant.parse("2026-11-26T14:34:35Z"));
    withNanos.setNanos(123_456_789);
    timestamps.add(withNanos);

    SimpleDateFormat reference = new SimpleDateFormat("yyyy-MM-dd HH:mm:ss.SSS", Locale.US);
    reference.setTimeZone(TimeZone.getTimeZone("UTC"));
    reference.setLenient(true);
    for (Timestamp t : timestamps) {
      assertWithMessage("%s", t.toInstant())
          .that(serialize(t))
          .isEqualTo(reference.format(t) + "000000");
    }
  }

  @Test
  public void serializesTheSameInEveryDefaultLocale() {
    Timestamp timestamp = Timestamp.from(Instant.parse("2026-11-26T14:34:35.160Z"));
    Locale saved = Locale.getDefault();
    try {
      for (Locale l : List.of(Locale.forLanguageTag("th-TH"), Locale.forLanguageTag("ar-EG"))) {
        Locale.setDefault(l);
        assertWithMessage("%s", l)
            .that(serialize(timestamp))
            .isEqualTo("2026-11-26 14:34:35.160000000");
      }
    } finally {
      Locale.setDefault(saved);
    }
  }

  @Test
  public void serializesDatesBefore1582InGregorianCalendar() {
    assertThat(serialize("1000-01-01T00:00:00Z")).isEqualTo("1000-01-01 00:00:00.000000000");
  }

  @Test
  public void serializesYearsFrom10000WithPlus() {
    assertThat(serialize("+10000-01-01T00:00:00Z")).isEqualTo("+10000-01-01 00:00:00.000000000");
  }

  private String serialize(String instant) {
    return serialize(Timestamp.from(Instant.parse(instant)));
  }

  private String serialize(Timestamp timestamp) {
    return deserializer.serialize(timestamp, Timestamp.class, null).getAsString();
  }
}
