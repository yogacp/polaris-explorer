# Security Policy

## Supported versions

Polaris Explorer is a single Herdr mod. Only the latest version on the `main` branch is supported. Fixes land there and are not back-ported.

## Reporting a vulnerability

Please do not open a public issue for a security problem.

Report it privately: on this repository's **Security** tab, choose **Report a vulnerability**. Only the maintainers can see the report.

Include:

- The file concerned (for example `main.js` or `menu.js`) and the version or commit.
- What an attacker could do, and what they would need first (a crafted file or folder name, a shared folder, and so on).
- Steps to reproduce, and the output you saw.
- Whether you have already shared the issue with anyone else.

Do not include real tokens, passwords or other credentials in the report. If one was exposed, say where and what kind, and rotate it.

## What to expect

This is a small project with a few maintainers. We aim to acknowledge a report as soon as we can, then to confirm whether it is a vulnerability, and to agree on a fix and a disclosure date with you. We cannot promise fixed response times.

## Scope and design notes

- The mod runs external programs (`find`, `stat`, `cp`, `mv`, `test`, `osascript`) only with argument arrays, never through a shell string. Paths arrive as arguments.
- The mod makes no network requests. It reads and writes files only where you act on them: the folder you browse, and the Trash through Finder.
- Reports are welcome in particular where a file name, a folder name or a clipboard value could make the mod run or move something it should not.
