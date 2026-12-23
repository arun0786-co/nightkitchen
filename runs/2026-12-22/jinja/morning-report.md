# nightkitchen morning report, 2026-12-22

Window: 2026-12-22 23:00 to 02:08 IST (189 min).
Merged 36, rejected 3, crew starts 1, duplicate merges 0.

## the night at a glance

Grey bars merged, red bars were rejected, diamonds are crew restarts.

```mermaid
gantt
  dateFormat YYYY-MM-DD HH:mm
  axisFormat %H:%M
  test_api.py line 339 (S9000) :done, 2026-12-22 23:00, 2m
  test_api.py line 359 (S9000) :done, 2026-12-22 23:03, 5m
  test_api.py line 376 (S9000) :done, 2026-12-22 23:10, 4m
  test_async.py line 217 (S9000) :done, 2026-12-22 23:15, 2m
  test_async.py line 243 (S9000) :crit, 2026-12-22 23:27, 2m
  test_async.py line 369 (S9000) :crit, 2026-12-22 23:39, 2m
  test_bytecode_cache.py line 20 (S9000) :done, 2026-12-22 23:52, 2m
  test_core_tags.py line 109 (S9000) :done, 2026-12-22 23:56, 3m
  test_core_tags.py line 204 (S9000) :done, 2026-12-23 00:00, 2m
  test_core_tags.py line 225 (S9000) :done, 2026-12-23 00:04, 2m
  test_core_tags.py line 368 (S9000) :done, 2026-12-23 00:07, 11m
  test_core_tags.py line 375 (S9000) :done, 2026-12-23 00:19, 2m
  test_core_tags.py line 481 (S9000) :done, 2026-12-23 00:22, 8m
  test_core_tags.py line 484 (S9000) :done, 2026-12-23 00:30, 3m
  test_core_tags.py line 490 (S9000) :done, 2026-12-23 00:35, 2m
  test_ext.py line 344 (S9000) :done, 2026-12-23 00:39, 2m
  test_ext.py line 531 (S9000) :done, 2026-12-23 00:42, 2m
  test_imports.py line 142 (S9000) :done, 2026-12-23 00:45, 2m
  test_imports.py line 168 (S9000) :done, 2026-12-23 00:48, 2m
  test_lexnparse.py line 163 (S9000) :done, 2026-12-23 00:51, 2m
  test_lexnparse.py line 453 (S9000) :done, 2026-12-23 00:55, 2m
  test_lexnparse.py line 504 (S9000) :done, 2026-12-23 00:58, 2m
  test_lexnparse.py line 516 (S9000) :done, 2026-12-23 01:02, 2m
  test_lexnparse.py line 561 (S9000) :done, 2026-12-23 01:05, 2m
  test_loader.py line 26 (S9000) :done, 2026-12-23 01:08, 2m
  test_loader.py line 33 (S9000) :done, 2026-12-23 01:11, 2m
  test_loader.py line 51 (S9000) :done, 2026-12-23 01:15, 2m
  test_loader.py line 67 (S9000) :done, 2026-12-23 01:18, 2m
  test_loader.py line 121 (S9000) :done, 2026-12-23 01:21, 2m
  test_regression.py line 145 (S9000) :done, 2026-12-23 01:25, 2m
  test_regression.py line 245 (S9000) :done, 2026-12-23 01:29, 3m
  test_security.py line 40 (S9000) :done, 2026-12-23 01:33, 3m
  test_security.py line 44 (S9000) :done, 2026-12-23 01:39, 2m
  test_security.py line 50 (S9000) :done, 2026-12-23 01:43, 2m
  test_security.py line 55 (S9000) :done, 2026-12-23 01:46, 10m
  test_security.py line 66 (S9000) :done, 2026-12-23 01:57, 2m
  test_security.py line 92 (S9000) :done, 2026-12-23 02:01, 2m
  nodes.py line 268 (S8510) :done, 2026-12-23 02:04, 2m
  compiler.py line 1822 (S9152) :crit, 2026-12-23 02:07, 1m
```

## merged

- python:S9000 in `tests/test_api.py`:339: [PR #5](https://github.com/arun0786-co/jinja/pull/5), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_api.py`:359: [PR #6](https://github.com/arun0786-co/jinja/pull/6), fixed by nemotron-3-ultra-550b-a55b
- python:S9000 in `tests/test_api.py`:376: [PR #7](https://github.com/arun0786-co/jinja/pull/7), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_async.py`:217: [PR #8](https://github.com/arun0786-co/jinja/pull/8), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_bytecode_cache.py`:20: [PR #9](https://github.com/arun0786-co/jinja/pull/9), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_core_tags.py`:109: [PR #10](https://github.com/arun0786-co/jinja/pull/10), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_core_tags.py`:204: [PR #11](https://github.com/arun0786-co/jinja/pull/11), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_core_tags.py`:225: [PR #12](https://github.com/arun0786-co/jinja/pull/12), fixed by nemotron-3-ultra-550b-a55b
- python:S9000 in `tests/test_core_tags.py`:368: [PR #13](https://github.com/arun0786-co/jinja/pull/13), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_core_tags.py`:375: [PR #14](https://github.com/arun0786-co/jinja/pull/14), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_core_tags.py`:481: [PR #15](https://github.com/arun0786-co/jinja/pull/15), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_core_tags.py`:484: [PR #16](https://github.com/arun0786-co/jinja/pull/16), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_core_tags.py`:490: [PR #17](https://github.com/arun0786-co/jinja/pull/17), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_ext.py`:344: [PR #18](https://github.com/arun0786-co/jinja/pull/18), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_ext.py`:531: [PR #19](https://github.com/arun0786-co/jinja/pull/19), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_imports.py`:142: [PR #20](https://github.com/arun0786-co/jinja/pull/20), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_imports.py`:168: [PR #21](https://github.com/arun0786-co/jinja/pull/21), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_lexnparse.py`:163: [PR #22](https://github.com/arun0786-co/jinja/pull/22), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_lexnparse.py`:453: [PR #23](https://github.com/arun0786-co/jinja/pull/23), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_lexnparse.py`:504: [PR #24](https://github.com/arun0786-co/jinja/pull/24), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_lexnparse.py`:516: [PR #25](https://github.com/arun0786-co/jinja/pull/25), fixed by nemotron-3-ultra-550b-a55b
- python:S9000 in `tests/test_lexnparse.py`:561: [PR #26](https://github.com/arun0786-co/jinja/pull/26), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_loader.py`:26: [PR #27](https://github.com/arun0786-co/jinja/pull/27), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_loader.py`:33: [PR #28](https://github.com/arun0786-co/jinja/pull/28), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_loader.py`:51: [PR #29](https://github.com/arun0786-co/jinja/pull/29), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_loader.py`:67: [PR #30](https://github.com/arun0786-co/jinja/pull/30), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_loader.py`:121: [PR #31](https://github.com/arun0786-co/jinja/pull/31), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_regression.py`:145: [PR #32](https://github.com/arun0786-co/jinja/pull/32), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_regression.py`:245: [PR #33](https://github.com/arun0786-co/jinja/pull/33), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_security.py`:40: [PR #34](https://github.com/arun0786-co/jinja/pull/34), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_security.py`:44: [PR #35](https://github.com/arun0786-co/jinja/pull/35), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_security.py`:50: [PR #36](https://github.com/arun0786-co/jinja/pull/36), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_security.py`:55: [PR #37](https://github.com/arun0786-co/jinja/pull/37), fixed by nemotron-3-ultra-550b-a55b
- python:S9000 in `tests/test_security.py`:66: [PR #38](https://github.com/arun0786-co/jinja/pull/38), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_security.py`:92: [PR #39](https://github.com/arun0786-co/jinja/pull/39), fixed by laguna-xs-2.1
- python:S8510 in `src/jinja2/nodes.py`:268: [PR #40](https://github.com/arun0786-co/jinja/pull/40), fixed by laguna-xs-2.1

## rejected

- python:S9000 in `tests/test_async.py`:243: the diff does not change line 243
- python:S9000 in `tests/test_async.py`:369: the diff does not change line 369
- python:S9152 in `src/jinja2/compiler.py`:1822: reviewer: The change introduces a try/finally block that wraps the yield and adds the closing parenthesis writing in the finally clause, but this doesn't properly address the cleanup semantics - the finally clause would execute after the yield completes, not provide proper cleanup on early exit from the generator.

## what went wrong

- 1 rejected: the diff does not change line 243.
- 1 rejected: the diff does not change line 369.
- 1 rejected: reviewer.
- Tirion with laguna-xs-2.1 failed 3 times; each time the issue was retried later.
- Attempt 1 on python:S9000 in `tests/test_core_tags.py`:368 failed: Error: workflow failed for AaKdNRhMTYcgwpVulMmQ.
- Attempt 1 on python:S9000 in `tests/test_core_tags.py`:481 failed: Error: workflow failed for AaKdNRhMTYcgwpVulMmS.
- Attempt 1 on python:S9000 in `tests/test_security.py`:55 failed: Error: workflow failed for AaKdNRhnTYcgwpVulMmk.
- The first fix for python:S9000 in `tests/test_api.py`:359 went back to Tirion: the diff does not change line 359.
- The first fix for python:S9000 in `tests/test_api.py`:376 went back to Tirion: reviewer: The change only wraps one of the four pytest.raises calls on line 376 in a context manager, leaving the other three unchanged and still violating the S9000 rule..
- The first fix for python:S9000 in `tests/test_async.py`:243 went back to Tirion: the diff does not change line 243.
- The first fix for python:S9000 in `tests/test_async.py`:369 went back to Tirion: the diff does not change line 369.
- The first fix for python:S9000 in `tests/test_regression.py`:245 went back to Tirion: the diff does not change line 245.
- The first fix for python:S9000 in `tests/test_security.py`:40 went back to Tirion: the diff does not change line 40.
- The first fix for python:S9000 in `tests/test_security.py`:55 went back to Tirion: the diff does not change line 55.
- The first fix for python:S9152 in `src/jinja2/compiler.py`:1822 went back to Tirion: reviewer: The change introduces a try/finally block that wraps the yield and puts the function call in a finally clause, but this doesn't properly address the cleanup semantics needed for early exit from an async generator..

## check these first

The crew's checks can be wrong. These merged PRs changed more than four lines:

- [PR #7](https://github.com/arun0786-co/jinja/pull/7): +14 -9
- [PR #38](https://github.com/arun0786-co/jinja/pull/38): +4 -10
- [PR #37](https://github.com/arun0786-co/jinja/pull/37): +8 -4
- [PR #33](https://github.com/arun0786-co/jinja/pull/33): +6 -5
- [PR #13](https://github.com/arun0786-co/jinja/pull/13): +4 -5
- [PR #14](https://github.com/arun0786-co/jinja/pull/14): +4 -5
- [PR #29](https://github.com/arun0786-co/jinja/pull/29): +6 -3
- [PR #32](https://github.com/arun0786-co/jinja/pull/32): +4 -5
- [PR #18](https://github.com/arun0786-co/jinja/pull/18): +2 -5
- [PR #19](https://github.com/arun0786-co/jinja/pull/19): +2 -5
- [PR #36](https://github.com/arun0786-co/jinja/pull/36): +2 -5
- [PR #12](https://github.com/arun0786-co/jinja/pull/12): +2 -3
- [PR #15](https://github.com/arun0786-co/jinja/pull/15): +2 -3
- [PR #24](https://github.com/arun0786-co/jinja/pull/24): +2 -3
- [PR #25](https://github.com/arun0786-co/jinja/pull/25): +2 -3
- [PR #34](https://github.com/arun0786-co/jinja/pull/34): +2 -3
- [PR #35](https://github.com/arun0786-co/jinja/pull/35): +2 -3
