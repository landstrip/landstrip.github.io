---
layout: home.njk
title: Landstrip
description: Restrict a command's file and network access on Linux, macOS or Windows.
---
Landstrip is experimental. Use an additional isolation boundary for untrusted
code.

## Installation

```sh
npm install --save-dev @landstrip/landstrip
```

## Running commands

Use `run` for foreground commands or `start` for background jobs. Set timeouts
and [resource limits][resources] in `linux.limits`, `apple.limits` or
`windows.limits` in `sandbox.json`. Linux requires a systemd scope or a
writable delegated cgroup v2 for every job.

Select an [OS-backed sandbox][shields] to enforce file and network rules.
Domain rules require a sandbox. Limits apply with or without one.

## Documentation

- [Usage and examples][usage]
- [Command manual][manual] and [policy reference][policy]
- [Pi][pi] and [OpenCode][opencode] extensions
- [Source code][source] and [release {{ version }}][release]

[shields]: landstrip.1.html#SHIELDS
[resources]: landstrip.1.html#Resource_limits
[usage]: {{repo}}/tree/{{version}}#usage
[manual]: landstrip.1.html
[policy]: landstrip.1.html#POLICY
[pi]: https://github.com/landstrip/pi-landstrip
[opencode]: https://github.com/landstrip/opencode-landstrip
[source]: {{repo}}
[release]: {{repo}}/releases/tag/{{version}}
