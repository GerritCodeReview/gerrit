// Copyright (C) 2016 The Android Open Source Project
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

package com.google.gerrit.extensions.common;

import java.util.Set;

/** API response containing values from the {@code change} section of {@code gerrit.config}. */
public class ChangeConfigInfo {
  public Boolean allowBlame;
  public Boolean disablePrivateChanges;
  public int updateDelay;

  /**
   * Backward-compatible boolean
   *
   * @deprecated Use {@link #enforceWholeTopicSubmit} instead.
   */
  @Deprecated public Boolean submitWholeTopic;

  /** Preferred alternative to {@link #submitWholeTopic}. */
  public Boolean enforceWholeTopicSubmit;

  public String mergeabilityComputationBehavior;
  public Boolean conflictsPredicateEnabled;
  public Boolean allowMarkdownBase64ImagesInComments;
  public Boolean allowMarkdownImagesInComments;
  public Set<String> additionalAllowedImageUrls;
  public Boolean imageAttachmentUploadsEnabled;
  public int maxImageAttachmentSize;
}
