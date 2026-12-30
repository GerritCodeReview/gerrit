/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

const AVATAR_COLORS = [
  '#283593', // Indigo 800
  '#00695c', // Teal 800
  '#c62828', // Red 800
  '#6a1b9a', // Purple 800
  '#1565c0', // Blue 800
  '#2e7d32', // Green 800
  '#d84315', // Deep Orange 800
  '#37474f', // Blue Grey 800
  '#00838f', // Cyan 800
  '#4e342e', // Brown 800
  '#4527a0', // Deep Purple 800
];

/** Generate the same initial and colour for a given resolved account name. */
export function getGeneratedAvatar(name: string) {
  const trimmedName = name.trim();
  const normalizedName = trimmedName.toLowerCase();

  let hash = 0;
  for (let i = 0; i < normalizedName.length; i++) {
    hash = (hash * 31 + normalizedName.charCodeAt(i)) | 0;
  }

  return {
    initial: Array.from(trimmedName)[0]?.toLocaleUpperCase() || '?',
    color: AVATAR_COLORS[(hash >>> 0) % AVATAR_COLORS.length],
  };
}
