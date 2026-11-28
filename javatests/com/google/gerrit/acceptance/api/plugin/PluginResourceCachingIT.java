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

package com.google.gerrit.acceptance.api.plugin;

import static com.google.common.net.HttpHeaders.CACHE_CONTROL;
import static com.google.common.net.HttpHeaders.ETAG;
import static com.google.common.net.HttpHeaders.IF_MODIFIED_SINCE;
import static com.google.common.net.HttpHeaders.IF_NONE_MATCH;
import static com.google.common.net.HttpHeaders.LAST_MODIFIED;
import static com.google.common.truth.Truth.assertThat;
import static java.nio.charset.StandardCharsets.UTF_8;

import com.google.gerrit.acceptance.AbstractDaemonTest;
import com.google.gerrit.acceptance.RestResponse;
import com.google.gerrit.acceptance.config.GerritConfig;
import com.google.gerrit.common.RawInputUtil;
import com.google.gerrit.extensions.api.plugins.InstallPluginInput;
import java.io.ByteArrayOutputStream;
import java.util.jar.Attributes;
import java.util.jar.JarEntry;
import java.util.jar.JarOutputStream;
import java.util.jar.Manifest;
import org.apache.http.message.BasicHeader;
import org.junit.Test;

public class PluginResourceCachingIT extends AbstractDaemonTest {
  private static final String JS_PLUGIN_URL = "/plugins/js-plugin/static/js-plugin.js";
  private static final String JAR_PLUGIN_URL = "/plugins/jar-plugin/static/resource.txt";

  // Like the fixed entry times many builds write, e.g. Bazel deploy jars.
  private static final long FIXED_ENTRY_TIME = 1262304000000L; // 2010-01-01

  @Test
  @GerritConfig(name = "plugins.allowRemoteAdmin", value = "true")
  public void resourceIsRevalidatedByPluginVersion() throws Exception {
    installJs("Gerrit.install(function(self){});\n");

    RestResponse rsp = anonymousRestSession.get(JS_PLUGIN_URL);
    rsp.assertOK();
    assertThat(rsp.getHeader(CACHE_CONTROL)).isEqualTo("no-cache");
    String etag = rsp.getHeader(ETAG);
    assertThat(etag).isNotNull();

    anonymousRestSession
        .getWithHeaders(JS_PLUGIN_URL, new BasicHeader(IF_NONE_MATCH, etag))
        .assertStatus(304);

    installJs("Gerrit.install(function(self){ console.log('updated'); });\n");

    rsp =
        anonymousRestSession.getWithHeaders(
            JS_PLUGIN_URL,
            new BasicHeader(IF_NONE_MATCH, etag),
            new BasicHeader(IF_MODIFIED_SINCE, "Sat, 01 Jan 2050 00:00:00 GMT"));
    rsp.assertOK();
    assertThat(rsp.getEntityContent()).contains("updated");
    assertThat(rsp.getHeader(ETAG)).isNotEqualTo(etag);
  }

  @Test
  @GerritConfig(name = "plugins.allowRemoteAdmin", value = "true")
  public void reinstallingIdenticalPluginKeepsETag() throws Exception {
    String content = "Gerrit.install(function(self){});\n";
    installJs(content);
    String etag = anonymousRestSession.get(JS_PLUGIN_URL).getHeader(ETAG);

    installJs(content);

    anonymousRestSession
        .getWithHeaders(JS_PLUGIN_URL, new BasicHeader(IF_NONE_MATCH, etag))
        .assertStatus(304);
  }

  @Test
  @GerritConfig(name = "plugins.allowRemoteAdmin", value = "true")
  public void fixedLastModifiedDoesNotHideUpdate() throws Exception {
    installJar("old");
    RestResponse rsp = anonymousRestSession.get(JAR_PLUGIN_URL);
    rsp.assertOK();
    String lastModified = rsp.getHeader(LAST_MODIFIED);
    assertThat(lastModified).isNotNull();

    installJar("new");
    // Have the server cache the new resource, as a cached resource answers If-Modified-Since.
    anonymousRestSession.get(JAR_PLUGIN_URL).assertOK();

    // A browser that cached the resource before the server sent ETags sends only this.
    rsp =
        anonymousRestSession.getWithHeaders(
            JAR_PLUGIN_URL, new BasicHeader(IF_MODIFIED_SINCE, lastModified));
    rsp.assertOK();
    assertThat(rsp.getEntityContent()).isEqualTo("new");
  }

  private void installJs(String content) throws Exception {
    InstallPluginInput input = new InstallPluginInput();
    input.raw = RawInputUtil.create(content.getBytes(UTF_8));
    gApi.plugins().install("js-plugin.js", input);
  }

  private void installJar(String resourceContent) throws Exception {
    Manifest manifest = new Manifest();
    manifest.getMainAttributes().put(Attributes.Name.MANIFEST_VERSION, "1.0");
    ByteArrayOutputStream out = new ByteArrayOutputStream();
    try (JarOutputStream jar = new JarOutputStream(out, manifest)) {
      JarEntry entry = new JarEntry("static/resource.txt");
      entry.setTime(FIXED_ENTRY_TIME);
      jar.putNextEntry(entry);
      jar.write(resourceContent.getBytes(UTF_8));
      jar.closeEntry();
    }
    InstallPluginInput input = new InstallPluginInput();
    input.raw = RawInputUtil.create(out.toByteArray());
    gApi.plugins().install("jar-plugin.jar", input);
  }
}
