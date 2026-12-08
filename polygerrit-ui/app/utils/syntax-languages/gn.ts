/**
 * @license
 * Copyright (c) 2019 Petr Hosek
 * SPDX-License-Identifier: MIT
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
import {
  HighlightJS,
  HighlightJSLanguage,
  HighlightJSMode,
} from '../../types/types';

/**
 * Highlight.js grammar for GN (Generate Ninja) meta-build files.
 *
 * Adapted from https://github.com/highlightjs/highlightjs-GN (author: Petr
 * Hosek). Kept in-tree until https://github.com/highlightjs/highlightjs-GN/pull/4
 * lands ESM support. Uses `className` for Highlight.js v10 and v11 compatibility.
 */
export function gnLanguage(hljs: HighlightJS): HighlightJSLanguage {
  const underscoreIdentRe = hljs.UNDERSCORE_IDENT_RE ?? '[a-zA-Z_]\\w*';
  const numberRe = hljs.NUMBER_RE ?? '\\b\\d+(\\.\\d+)?';
  const backslashEscape: HighlightJSMode = hljs.BACKSLASH_ESCAPE ?? {
    begin: '\\\\[\\s\\S]',
    relevance: 0,
  };
  const hashComment: HighlightJSMode = hljs.HASH_COMMENT_MODE ?? {
    className: 'comment',
    begin: '#',
    end: '$',
  };

  const SUBST: HighlightJSMode = {
    className: 'subst',
    relevance: 2,
    variants: [
      {
        begin: '\\$[A-Za-z0-9_]+',
      },
      {
        begin: '\\${',
        end: '}',
        contains: [
          {
            className: 'variable',
            begin: underscoreIdentRe,
            relevance: 0,
          },
        ],
      },
    ],
  };

  const LINK: HighlightJSMode = {
    className: 'link',
    relevance: 5,
    begin: ':\\w+',
  };

  const NUMBER: HighlightJSMode = {
    className: 'number',
    relevance: 0,
    begin: numberRe,
  };

  const STRING: HighlightJSMode = {
    className: 'string',
    relevance: 0,
    begin: '"',
    end: '"',
    illegal: '\\n',
    contains: [backslashEscape, SUBST, LINK],
  };

  const KEYWORDS = {
    keyword: 'if else',
    literal:
      'true false ' +
      'current_cpu current_os current_toolchain ' +
      'default_toolchain host_cpu host_os ' +
      'root_build_dir root_gen_dir root_out_dir ' +
      'target_cpu target_gen_dir target_out_dir ' +
      'target_os target_name invoker',
    type:
      'action action_foreach copy executable group ' +
      'shared_library source_set static_library ' +
      'loadable_module generated_file',
    built_in:
      'assert config declare_args defined exec_script ' +
      'foreach get_label_info get_path_info ' +
      'get_target_outputs getenv import print ' +
      'process_file_template read_file rebase_path ' +
      'set_default_toolchain set_defaults ' +
      'set_sources_assignment_filter template tool ' +
      'toolchain toolchain_args propagates_configs ' +
      'write_file forward_variables_from target ' +
      'get_name_info not_needed',
    symbol:
      'all_dependent_configs allow_circular_includes_from ' +
      'args asmflags cflags cflags_c cflags_cc cflags_objc ' +
      'cflags_objcc check_includes complete_static_lib ' +
      'configs data data_deps defines depfile deps ' +
      'include_dirs inputs ldflags lib_dirs libs ' +
      'output_extension output_name outputs public ' +
      'public_configs public_deps script sources testonly ' +
      'visibility contents output_conversion rebase ' +
      'data_keys walk_keys',
  };

  return {
    aliases: ['gn', 'gni'],
    keywords: KEYWORDS,
    contains: [NUMBER, STRING, hashComment],
  };
}
