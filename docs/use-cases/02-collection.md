# Use cases · 02 Collection

## Goals

| Goal | Met when | Cases |
|------|----------|-------|
| G1 One command gives the whole window | after `sync` on an empty folder, every published hour of the last 14 days is on disk | 1, 4, 5 |
| G2 Never download twice | a second run requests only hours that are missing | 2, 3, 10 |
| G3 Survive failures | no failure loses a stored hour, and the next run completes the window | 6, 7, 12 |
| G4 Stay welcome on the API | at least 1 s between requests, and a client error ends the run | 7, 8 |
| G5 Understandable from the terminal | progress, summary, exit code and errors need no code reading | 9, 11 |

## Cases

Actor: a player running the tool on their own machine. Each case has tests with the same number.

The **window** is the last `N` days of hours that have already ended (default 14, so 336 hours), downloaded oldest first.

| Case | Given | When | Then |
|------|-------|------|------|
| UC-02.1 First run | nothing stored | `sync` | every hour in the window is stored |
| UC-02.2 Run again | the window is stored | `sync` | no request is made |
| UC-02.3 Fill gaps | some hours are missing, anywhere in the window | `sync` | only those are requested |
| UC-02.4 Unfinished hour | the current hour is still running | `sync` | it is never requested |
| UC-02.5 Not published yet | the newest ended hour is not on the API | `sync` | it stops without error and reports the hour as not published |
| UC-02.6 Server or network failure | an hour keeps failing after retries | `sync` | the hour is reported as failed, the rest is downloaded, the next run tries it again |
| UC-02.7 Client error | the API answers 4xx, or 429 after all retries | `sync` | it stops at once; stored hours are kept and the next run continues |
| UC-02.8 Politeness | several hours are missing | `sync` | it pauses between requests, longer if the rate limit headers ask, and not for stored hours |
| UC-02.9 Progress | a download is running | each hour | a line says position, total and the hour |
| UC-02.10 Half-written file | a previous run died while writing | `sync` | that hour counts as missing |
| UC-02.11 Command line | the user types a command | `--help`, a bad `--days`, or the old `ingest` | help lists `sync`; errors name what is wrong |
| UC-02.12 Disk failure | an hour cannot be written | `sync` | it stops with that error, instead of counting it as an API failure |

If any hour failed, the command exits with code 1 (part of UC-02.11).
