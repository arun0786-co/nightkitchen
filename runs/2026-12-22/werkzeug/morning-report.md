# nightkitchen morning report, 2026-12-23

Window: 2026-12-23 02:09 to 04:34 IST (146 min).
Merged 34, rejected 2, crew starts 1, duplicate merges 0.

## the night at a glance

Grey bars merged, red bars were rejected, diamonds are crew restarts.

```mermaid
gantt
  dateFormat YYYY-MM-DD HH:mm
  axisFormat %H:%M
  test_formparser.py line 81 (S9000) :done, 2026-12-23 02:09, 3m
  test_formparser.py line 98 (S9000) :done, 2026-12-23 02:13, 3m
  test_formparser.py line 372 (S9000) :done, 2026-12-23 02:17, 3m
  test_http.py line 29 (S9000) :done, 2026-12-23 02:22, 2m
  test_http.py line 45 (S9000) :done, 2026-12-23 02:26, 2m
  test_local.py line 51 (S9000) :done, 2026-12-23 02:29, 2m
  test_local.py line 81 (S9000) :done, 2026-12-23 02:33, 3m
  test_routing.py line 36 (S9000) :done, 2026-12-23 02:37, 2m
  test_routing.py line 145 (S9000) :done, 2026-12-23 02:41, 2m
  test_routing.py line 198 (S9000) :done, 2026-12-23 02:45, 3m
  test_routing.py line 223 (S9000) :done, 2026-12-23 02:50, 4m
  test_routing.py line 225 (S9000) :done, 2026-12-23 02:55, 3m
  test_routing.py line 236 (S9000) :crit, 2026-12-23 03:00, 1m
  test_routing.py line 237 (S9000) :done, 2026-12-23 03:01, 4m
  test_routing.py line 380 (S9000) :done, 2026-12-23 03:06, 2m
  test_routing.py line 415 (S9000) :done, 2026-12-23 03:10, 2m
  test_routing.py line 474 (S9000) :done, 2026-12-23 03:14, 3m
  test_routing.py line 527 (S9000) :done, 2026-12-23 03:18, 2m
  test_routing.py line 584 (S9000) :done, 2026-12-23 03:22, 2m
  test_routing.py line 723 (S9000) :done, 2026-12-23 03:25, 2m
  test_routing.py line 1219 (S9000) :done, 2026-12-23 03:29, 2m
  test_test.py line 438 (S9000) :done, 2026-12-23 03:32, 2m
  test_test.py line 449 (S9000) :done, 2026-12-23 03:36, 3m
  test_test.py line 454 (S9000) :done, 2026-12-23 03:41, 2m
  test_test.py line 688 (S9000) :done, 2026-12-23 03:44, 2m
  test_utils.py line 163 (S9000) :done, 2026-12-23 03:48, 8m
  test_utils.py line 183 (S9000) :done, 2026-12-23 03:58, 2m
  test_wrappers.py line 153 (S9000) :done, 2026-12-23 04:02, 4m
  test_wrappers.py line 364 (S9000) :done, 2026-12-23 04:07, 2m
  test_wrappers.py line 626 (S9000) :done, 2026-12-23 04:10, 2m
  test_wsgi.py line 81 (S9000) :done, 2026-12-23 04:14, 3m
  test_wsgi.py line 93 (S9000) :done, 2026-12-23 04:18, 3m
  models.py line 15 (S6903) :crit, 2026-12-23 04:23, 2m
  network.py line 21 (S6903) :done, 2026-12-23 04:25, 2m
  models.py line 31 (S6903) :done, 2026-12-23 04:28, 2m
  database.py line 80 (S6903) :done, 2026-12-23 04:32, 2m
```

## merged

- python:S9000 in `tests/test_formparser.py`:81: [PR #4](https://github.com/arun0786-co/werkzeug/pull/4), fixed by nemotron-3-ultra-550b-a55b
- python:S9000 in `tests/test_formparser.py`:98: [PR #5](https://github.com/arun0786-co/werkzeug/pull/5), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_formparser.py`:372: [PR #6](https://github.com/arun0786-co/werkzeug/pull/6), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_http.py`:29: [PR #7](https://github.com/arun0786-co/werkzeug/pull/7), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_http.py`:45: [PR #8](https://github.com/arun0786-co/werkzeug/pull/8), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_local.py`:51: [PR #9](https://github.com/arun0786-co/werkzeug/pull/9), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_local.py`:81: [PR #10](https://github.com/arun0786-co/werkzeug/pull/10), fixed by nemotron-3-ultra-550b-a55b
- python:S9000 in `tests/test_routing.py`:36: [PR #11](https://github.com/arun0786-co/werkzeug/pull/11), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_routing.py`:145: [PR #12](https://github.com/arun0786-co/werkzeug/pull/12), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_routing.py`:198: [PR #13](https://github.com/arun0786-co/werkzeug/pull/13), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_routing.py`:223: [PR #14](https://github.com/arun0786-co/werkzeug/pull/14), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_routing.py`:225: [PR #15](https://github.com/arun0786-co/werkzeug/pull/15), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_routing.py`:237: [PR #16](https://github.com/arun0786-co/werkzeug/pull/16), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_routing.py`:380: [PR #17](https://github.com/arun0786-co/werkzeug/pull/17), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_routing.py`:415: [PR #18](https://github.com/arun0786-co/werkzeug/pull/18), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_routing.py`:474: [PR #19](https://github.com/arun0786-co/werkzeug/pull/19), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_routing.py`:527: [PR #20](https://github.com/arun0786-co/werkzeug/pull/20), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_routing.py`:584: [PR #21](https://github.com/arun0786-co/werkzeug/pull/21), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_routing.py`:723: [PR #22](https://github.com/arun0786-co/werkzeug/pull/22), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_routing.py`:1219: [PR #23](https://github.com/arun0786-co/werkzeug/pull/23), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_test.py`:438: [PR #24](https://github.com/arun0786-co/werkzeug/pull/24), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_test.py`:449: [PR #25](https://github.com/arun0786-co/werkzeug/pull/25), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_test.py`:454: [PR #26](https://github.com/arun0786-co/werkzeug/pull/26), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_test.py`:688: [PR #27](https://github.com/arun0786-co/werkzeug/pull/27), fixed by nemotron-3-ultra-550b-a55b
- python:S9000 in `tests/test_utils.py`:163: [PR #28](https://github.com/arun0786-co/werkzeug/pull/28), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_utils.py`:183: [PR #29](https://github.com/arun0786-co/werkzeug/pull/29), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_wrappers.py`:153: [PR #30](https://github.com/arun0786-co/werkzeug/pull/30), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_wrappers.py`:364: [PR #31](https://github.com/arun0786-co/werkzeug/pull/31), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_wrappers.py`:626: [PR #32](https://github.com/arun0786-co/werkzeug/pull/32), fixed by nemotron-3-ultra-550b-a55b
- python:S9000 in `tests/test_wsgi.py`:81: [PR #33](https://github.com/arun0786-co/werkzeug/pull/33), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_wsgi.py`:93: [PR #34](https://github.com/arun0786-co/werkzeug/pull/34), fixed by nemotron-3-ultra-550b-a55b
- python:S6903 in `examples/cupoftee/network.py`:21: [PR #36](https://github.com/arun0786-co/werkzeug/pull/36), fixed by laguna-xs-2.1
- python:S6903 in `examples/shorty/models.py`:31: [PR #37](https://github.com/arun0786-co/werkzeug/pull/37), fixed by laguna-xs-2.1
- python:S6903 in `examples/simplewiki/database.py`:80: [PR #38](https://github.com/arun0786-co/werkzeug/pull/38), fixed by laguna-xs-2.1

## rejected

- python:S9000 in `tests/test_routing.py`:236: tests did not finish (exit 2)
- python:S6903 in `examples/couchy/models.py`:15: quality gate failed

## what went wrong

- 1 rejected: tests did not finish (exit 2).
- 1 rejected: quality gate failed.
- Tirion with laguna-xs-2.1 failed 1 times; each time the issue was retried later.
- Attempt 1 on python:S9000 in `tests/test_utils.py`:163 failed: Error: workflow failed for AaKdNS2uQim1S4Sp-xQh.
- The first fix for python:S9000 in `tests/test_local.py`:81 went back to Tirion: the diff does not change line 81.
- The first fix for python:S9000 in `tests/test_routing.py`:198 went back to Tirion: the diff does not change line 198.
- The first fix for python:S9000 in `tests/test_routing.py`:223 went back to Tirion: no change.
- The first fix for python:S9000 in `tests/test_wrappers.py`:153 went back to Tirion: reviewer: The change introduces unnecessary variable assignments with `_ = ` which modifies the code beyond the required context manager fix.

The proper fix would simply replace the lambda calls with the context manager and access the properties directly inside the `with` block, like:
```python
with pytest.raises(SecurityError):
    req.url
```.

## check these first

The crew's checks can be wrong. These merged PRs changed more than four lines:

- [PR #30](https://github.com/arun0786-co/werkzeug/pull/30): +10 -5
- [PR #32](https://github.com/arun0786-co/werkzeug/pull/32): +6 -3
- [PR #11](https://github.com/arun0786-co/werkzeug/pull/11): +5 -2
- [PR #6](https://github.com/arun0786-co/werkzeug/pull/6): +4 -2
- [PR #9](https://github.com/arun0786-co/werkzeug/pull/9): +4 -2
- [PR #10](https://github.com/arun0786-co/werkzeug/pull/10): +4 -2
- [PR #13](https://github.com/arun0786-co/werkzeug/pull/13): +4 -2
- [PR #16](https://github.com/arun0786-co/werkzeug/pull/16): +4 -2
- [PR #17](https://github.com/arun0786-co/werkzeug/pull/17): +4 -2
- [PR #29](https://github.com/arun0786-co/werkzeug/pull/29): +4 -2
- [PR #24](https://github.com/arun0786-co/werkzeug/pull/24): +2 -3
- [PR #25](https://github.com/arun0786-co/werkzeug/pull/25): +2 -3
- [PR #26](https://github.com/arun0786-co/werkzeug/pull/26): +2 -3
