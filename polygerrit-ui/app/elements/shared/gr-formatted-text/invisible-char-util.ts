/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Detects and annotates invisible or visually deceptive Unicode characters
 * (such as Unicode Tag smuggling U+E0000-U+E007F, zero-width format characters,
 * suspicious variation selectors, BiDi overrides, and lone control characters)
 * while exempting legitimate emoji sequences, Indic/Persian joiners, CJK
 * variation selectors, and Gerrit's own R=/CC= commit-message ZWSP marker.
 */

export interface InvisibleCharRun {
  /** UTF-16 start offset in the input string. */
  readonly utf16Start: number;
  /** UTF-16 end offset (exclusive) in the input string. */
  readonly utf16End: number;
  /** Concise badge text, e.g. "U+200B" or "U+E0049 + 41 more". */
  readonly label: string;
  /** Descriptive tooltip text, including decoded ASCII for Unicode Tag runs. */
  readonly title: string;
}

/** A plain-text or invisible-character badge segment for template rendering. */
export type TextSegment =
  | {readonly type: 'text'; readonly text: string}
  | {readonly type: 'badge'; readonly label: string; readonly title: string};

// Use `new RegExp(..., 'u')` instead of regex literals with `\p{...}` for
// compatibility with older JS compilation targets (e.g. ECMAScript 2019).
const INVISIBLE_CHARACTER = new RegExp(
  '(?!\\t|\\n)[\\p{Cc}\\p{Cf}\\p{Zl}\\p{Zp}\\p{Default_Ignorable_Code_Point}]',
  'u'
);

const JOINER = /[\u200C\u200D]/u;

const VARIATION_SELECTOR = new RegExp('\\p{Variation_Selector}', 'u');
const PRESENTATION_VARIATION_SELECTOR = /[\uFE0E\uFE0F]/u;
const MONGOLIAN_VARIATION_SELECTOR = /[\u180B-\u180D\u180F]/u;
const HAN_SCRIPT = new RegExp('^\\p{Script=Han}$', 'u');
const MONGOLIAN_SCRIPT = new RegExp('^\\p{Script=Mongolian}$', 'u');
const KEYCAP_BASE = /^[0-9#*]$/;

const KEYCAP_VARIATION_SELECTOR = '\uFE0F';
const COMBINING_ENCLOSING_KEYCAP = '\u20E3';

const ZERO_WIDTH_SPACE = '\u200B';

const NO_JOINER_SCRIPT = new RegExp(
  '[\\p{ASCII}\\p{Script=Latin}\\p{Script=Greek}\\p{Script=Cyrillic}]',
  'u'
);

const MAX_TITLE_CODE_POINTS = 10;
const MAX_DECODED_TAG_PREVIEW = 120;

const UNICODE_TAG_START = 0xe0000;
const UNICODE_TAG_END = 0xe007f;
const UNICODE_TAG_PRINTABLE_START = 0xe0020;
const UNICODE_TAG_PRINTABLE_END = 0xe007e;

/** CSS class applied to inline invisible-character badges. */
export const INVISIBLE_CHAR_BADGE_CLASS = 'invisible-char-badge';

function isNoJoinerScriptOrAbsent(codePoint: string | undefined): boolean {
  return codePoint === undefined || NO_JOINER_SCRIPT.test(codePoint);
}

/**
 * Exempts the single ZWSP that `gr-change-view.prepareCommitMsgForLinkify`
 * inserts immediately after line-start `R=` or `CC=`.
 */
function isCommitMsgReviewerZwsp(
  codePoints: readonly string[],
  index: number
): boolean {
  if (codePoints[index] !== ZERO_WIDTH_SPACE) return false;
  const next = codePoints[index + 1];
  if (next !== undefined && INVISIBLE_CHARACTER.test(next)) return false;

  // Match `(^|\n)R=\u200B`
  if (
    index >= 2 &&
    codePoints[index - 1] === '=' &&
    codePoints[index - 2] === 'R' &&
    (index === 2 || codePoints[index - 3] === '\n')
  ) {
    return true;
  }
  // Match `(^|\n)CC=\u200B`
  if (
    index >= 3 &&
    codePoints[index - 1] === '=' &&
    codePoints[index - 2] === 'C' &&
    codePoints[index - 3] === 'C' &&
    (index === 3 || codePoints[index - 4] === '\n')
  ) {
    return true;
  }
  return false;
}

function shouldMarkCodePoint(
  codePoints: readonly string[],
  i: number
): boolean {
  const cp = codePoints[i];
  if (!INVISIBLE_CHARACTER.test(cp)) return false;
  const previous = codePoints[i - 1];
  const next = codePoints[i + 1];

  // Normal CRLF line ending. A lone CR can still obscure text.
  if (cp === '\r' && next === '\n') {
    return false;
  }
  if (isCommitMsgReviewerZwsp(codePoints, i)) {
    return false;
  }
  if (JOINER.test(cp)) {
    // Joiners are needed inside emoji ZWJ sequences and scripts such as
    // Devanagari and Persian. Flag them only when adjacent to scripts that do
    // not use joiners, at text boundaries, or adjacent to invisible chars.
    return (
      isNoJoinerScriptOrAbsent(previous) ||
      isNoJoinerScriptOrAbsent(next) ||
      JOINER.test(previous ?? '') ||
      INVISIBLE_CHARACTER.test(next ?? '')
    );
  }
  if (VARIATION_SELECTOR.test(cp)) {
    if (previous === undefined || INVISIBLE_CHARACTER.test(previous)) {
      return true;
    }
    // Allow keycap emoji sequence (e.g. "1" U+FE0F U+20E3).
    if (
      cp === KEYCAP_VARIATION_SELECTOR &&
      next === COMBINING_ENCLOSING_KEYCAP &&
      KEYCAP_BASE.test(previous)
    ) {
      return false;
    }
    // Text/emoji presentation selectors (U+FE0E / U+FE0F) are allowed after
    // non-ASCII/Latin/Greek/Cyrillic symbols (e.g. "⚠️", "©️", "❤️").
    if (PRESENTATION_VARIATION_SELECTOR.test(cp)) {
      return isNoJoinerScriptOrAbsent(previous);
    }
    // Mongolian free variation selectors are valid only after Mongolian script.
    if (MONGOLIAN_VARIATION_SELECTOR.test(cp)) {
      return !MONGOLIAN_SCRIPT.test(previous);
    }
    // Ideographic Variation Selectors (U+E0100-U+E01EF) and VS1-VS14
    // (U+FE00-U+FE0D) are allowed only after CJK Han ideographs so attackers
    // cannot smuggle hidden bytes behind emoji or punctuation.
    return !HAN_SCRIPT.test(previous);
  }
  return true;
}

function formatCodePoint(char: string): string {
  const hex = (char.codePointAt(0) ?? 0).toString(16).toUpperCase();
  return `U+${hex.padStart(4, '0')}`;
}

function decodeUnicodeTagPreview(chars: readonly string[]): string | undefined {
  let hasTagChar = false;
  let decoded = '';
  for (const ch of chars) {
    const cp = ch.codePointAt(0) ?? 0;
    if (cp >= UNICODE_TAG_START && cp <= UNICODE_TAG_END) {
      hasTagChar = true;
      if (
        cp >= UNICODE_TAG_PRINTABLE_START &&
        cp <= UNICODE_TAG_PRINTABLE_END
      ) {
        decoded += String.fromCharCode(cp - UNICODE_TAG_START);
      }
    }
  }
  if (!hasTagChar || !decoded) return undefined;
  if (decoded.length > MAX_DECODED_TAG_PREVIEW) {
    return decoded.slice(0, MAX_DECODED_TAG_PREVIEW) + '…';
  }
  return decoded;
}

/**
 * Finds contiguous runs of suspicious invisible characters in `text`.
 */
export function findInvisibleCharRuns(text: string): InvisibleCharRun[] {
  if (!text || !INVISIBLE_CHARACTER.test(text)) return [];

  const codePoints = [...text];
  const utf16Offsets: number[] = new Array(codePoints.length + 1);
  let offset = 0;
  for (let i = 0; i < codePoints.length; i++) {
    utf16Offsets[i] = offset;
    offset += codePoints[i].length;
  }
  utf16Offsets[codePoints.length] = offset;

  const rawRuns: Array<{cpStart: number; cpEnd: number}> = [];
  for (let i = 0; i < codePoints.length; i++) {
    if (!shouldMarkCodePoint(codePoints, i)) continue;
    const last = rawRuns[rawRuns.length - 1];
    if (last && last.cpEnd === i) {
      last.cpEnd = i + 1;
    } else {
      rawRuns.push({cpStart: i, cpEnd: i + 1});
    }
  }

  return rawRuns.map(({cpStart, cpEnd}) => {
    const chars = codePoints.slice(cpStart, cpEnd);
    const formatted = chars.map(formatCodePoint);
    const label =
      formatted.length === 1
        ? formatted[0]
        : `${formatted[0]} + ${formatted.length - 1} more`;
    const decodedTags = decodeUnicodeTagPreview(chars);
    let title =
      formatted.length === 1
        ? `Invisible character ${formatted[0]}`
        : `${formatted.length} invisible characters: ` +
          formatted.slice(0, MAX_TITLE_CODE_POINTS).join(' ') +
          (formatted.length > MAX_TITLE_CODE_POINTS ? ' …' : '');
    if (decodedTags !== undefined) {
      title += ` (decoded tags: "${decodedTags}")`;
    }
    return {
      utf16Start: utf16Offsets[cpStart],
      utf16End: utf16Offsets[cpEnd],
      label,
      title,
    };
  });
}

/** Returns true if `text` contains any suspicious invisible characters. */
export function hasInvisibleCharacters(text: string): boolean {
  return findInvisibleCharRuns(text).length > 0;
}

/**
 * Splits `text` into alternating plain-text and invisible-character badge
 * segments suitable for safe template rendering.
 */
export function splitTextByInvisibleCharRuns(text: string): TextSegment[] {
  const runs = findInvisibleCharRuns(text);
  if (runs.length === 0) {
    return text ? [{type: 'text', text}] : [];
  }
  const segments: TextSegment[] = [];
  let cursor = 0;
  for (const run of runs) {
    if (run.utf16Start > cursor) {
      segments.push({type: 'text', text: text.slice(cursor, run.utf16Start)});
    }
    segments.push({type: 'badge', label: run.label, title: run.title});
    cursor = run.utf16End;
  }
  if (cursor < text.length) {
    segments.push({type: 'text', text: text.slice(cursor)});
  }
  return segments;
}

/**
 * Replaces suspicious invisible character runs inside text nodes of `root`
 * with visible badge `<span>` elements. Skips `<gr-user-suggestion-fix>`
 * subtrees (which read their light-DOM textContent as raw suggestion code)
 * and already-annotated badge spans.
 *
 * Returns true if at least one run was annotated.
 */
export function annotateInvisibleCharactersInElement(
  root: HTMLElement | DocumentFragment
): boolean {
  const ownerDoc = root.ownerDocument ?? document;
  const walker = ownerDoc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const textNodes: Text[] = [];
  let node = walker.nextNode();
  while (node) {
    const parent = node.parentElement;
    if (
      !parent ||
      (!parent.closest('gr-user-suggestion-fix') &&
        !parent.closest(`.${INVISIBLE_CHAR_BADGE_CLASS}`))
    ) {
      textNodes.push(node as Text);
    }
    node = walker.nextNode();
  }

  let markedAny = false;
  for (const textNode of textNodes) {
    const value = textNode.nodeValue ?? '';
    const runs = findInvisibleCharRuns(value);
    if (runs.length === 0) continue;

    markedAny = true;
    const frag = ownerDoc.createDocumentFragment();
    let cursor = 0;
    for (const run of runs) {
      if (run.utf16Start > cursor) {
        frag.appendChild(
          ownerDoc.createTextNode(value.slice(cursor, run.utf16Start))
        );
      }
      const badge = ownerDoc.createElement('span');
      badge.className = INVISIBLE_CHAR_BADGE_CLASS;
      badge.title = run.title;
      badge.textContent = run.label;
      frag.appendChild(badge);
      cursor = run.utf16End;
    }
    if (cursor < value.length) {
      frag.appendChild(ownerDoc.createTextNode(value.slice(cursor)));
    }
    textNode.parentNode?.replaceChild(frag, textNode);
  }
  return markedAny;
}
