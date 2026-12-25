# Security

## Reporting a problem

Open an issue that says which part is affected, without the steps to exploit it, and ask for a private way to share the details. Never attach a real vault or export.

## What Latch defends against

| Threat | Defence | Limit |
| --- | --- | --- |
| Someone copies the vault file | Argon2id (256 MiB, 3 passes) and AES-256-GCM | A weak master password can still be guessed offline |
| The file is changed or damaged | Authenticated encryption, strict parsing | An older valid copy can be put in its place unnoticed |
| Script injection (XSS) | Content Security Policy, Trusted Types, no HTML rendering of vault data | Browser extensions are not bound by the page's policy |
| Vault data sent out by page code | `connect-src 'none'`, checked live on every visit | The policy does not cover opening links |
| Clickjacking | Refuses to run inside a frame | |
| CSRF, SQL injection | No server, cookies or database: nothing to attack | |
| Someone at an unlocked computer | Auto-lock, self-hiding secrets, master password for exports | Items can be read until the vault locks |
| Guessing in the page | Growing wait after three misses | Clearing site data resets it |
| Failed or partial saves | Read-back after each write, conflict detection, backups | |

## What it can't defend against

- Malware, keyloggers or malicious extensions on the computer
- A compromised GitHub account or hosting: the page's code would change with it
- A lost master password, or a passkey lost together with its recovery code

Latch has not had an independent security audit.
