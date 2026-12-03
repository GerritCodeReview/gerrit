/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/** Accept HTTP(S) links, including links relative to the current Gerrit page. */
export function getSafeAdminWebLinkUrl(value?: string): string | undefined {
  const url = value?.trim();
  if (!url) return undefined;
  try {
    const parsed = new URL(url, document.baseURI);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return url;
    }
  } catch {
    return undefined;
  }
  return undefined;
}
