/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {HighlightJS} from '../types/types';
import {embossLanguage} from './syntax-languages/emboss';
import {patchObjectiveCLanguage} from './syntax-languages/objectivec';

/**
 * Registers custom Highlight.js language grammars and applies language
 * workarounds bundled with PolyGerrit. Safe to call repeatedly on the same
 * Highlight.js instance.
 */
export function configureSyntaxLanguages(hljs: HighlightJS): void {
  if (hljs.registerLanguage && !hljs.getLanguage('emboss')) {
    hljs.registerLanguage('emboss', embossLanguage);
  }
  patchObjectiveCLanguage(hljs);
}
