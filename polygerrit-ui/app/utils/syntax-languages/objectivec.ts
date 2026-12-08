/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {HighlightJS, HighlightJSMode} from '../../types/types';

function isNumberMode(mode: HighlightJSMode | undefined): boolean {
  return mode?.className === 'number' || mode?.scope === 'number';
}

/**
 * Patches the Objective-C language definition to support C++14 digit
 * separators by replacing its number mode with C++'s number mode.
 *
 * TODO(upstream): Remove this workaround once highlight.js is upgraded to a
 * version that includes https://github.com/highlightjs/highlight.js/pull/4322.
 */
export function patchObjectiveCLanguage(hljs: HighlightJS): void {
  const objc = hljs.getLanguage('objectivec');
  const cpp = hljs.getLanguage('cpp');
  const objcContains = objc?.contains;
  const cppContains = cpp?.contains;
  if (!Array.isArray(objcContains) || !Array.isArray(cppContains)) return;

  const cppNumberMode = cppContains.find(isNumberMode);
  const objcNumIdx = objcContains.findIndex(isNumberMode);
  if (cppNumberMode && objcNumIdx !== -1) {
    objcContains[objcNumIdx] = cppNumberMode;
  }
}
