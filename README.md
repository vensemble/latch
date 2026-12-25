<div align="center">

<img src="public/favicon.svg" width="76" alt="Latch logo">

# Latch

**A password manager that keeps your vault in an encrypted file on your own computer.**

[![Open Latch](https://img.shields.io/badge/Open_Latch-ff9468?style=for-the-badge)](https://vensemble.github.io/latch/)

![React](https://img.shields.io/badge/React_19-1b1720?logo=react&logoColor=ff9468)
![TypeScript](https://img.shields.io/badge/TypeScript-1b1720?logo=typescript&logoColor=ff9468)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-1b1720?logo=tailwindcss&logoColor=ff9468)
![Vite](https://img.shields.io/badge/Vite-1b1720?logo=vite&logoColor=ff9468)

<img src="docs/screenshots/welcome.png" alt="Latch welcome screen">

</div>

The website is served from GitHub Pages. Your passwords are not: they live in a single `.latch` file, in a folder you pick. There is no account and no server, and one master password is the only way in.

## It checks itself first

Every visit starts with five live checks. One of them really tries to make a request and confirms that your browser blocked it. When you create a vault, Latch encrypts it, writes it to your disk and reads it back before telling you it's done.

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/check.png" alt="Security checks running on entry"></td>
    <td width="50%"><img src="docs/screenshots/sealed.png" alt="Confirmation that the vault is stored only on this computer"></td>
  </tr>
  <tr>
    <td align="center">Checks on every visit</td>
    <td align="center">A new vault, sealed</td>
  </tr>
</table>

## Two-step sign-in

After the master password, Latch can ask for something only you have.

| | Authenticator app | Passkey or security key |
| --- | --- | --- |
| Examples | Google Authenticator, Authy | Windows Hello, a phone, a USB key |
| What it does | Asks for a 6-digit code on this page | Mixes a secret from the device into the encryption |
| Someone knows your password and uses Latch | Stopped | Stopped |
| Someone knows your password and copied the file | **Not stopped**: a code can't add encryption without a server | Stopped |

Both come with a recovery code for when the phone or key is lost. Copies of the file made before turning this on still open without the second step.

<img src="docs/screenshots/settings.png" alt="Settings with two-step sign-in">

## Backups, export and import

| | What you get | Protected by |
| --- | --- | --- |
| **Automatic backups** | A dated copy of the vault every day, in a folder you choose. The 10 newest are kept. | The same keys as the vault |
| **Encrypted export** | A separate vault file with everything in it | A password you set for that file |
| **Readable JSON** | Structured text with ISO dates, tag names, item history and the trash | **Nothing.** Latch warns you first |

Both exports ask for the master password. Imports show what is inside before anything changes, then add the items to your vault or replace its contents. Encrypted files are authenticated, and JSON carries a SHA-256 checksum, so a damaged file is refused. The checksum catches accidents and casual edits; it is not a signature.

<img src="docs/screenshots/export.png" alt="Export dialog with the warning about readable files">

<details>
<summary>JSON format</summary>

```json
{
  "format": "latch-export",
  "version": 1,
  "exportedAt": "2026-01-31T10:00:00.000Z",
  "itemCount": 1,
  "items": [
    {
      "id": "…",
      "type": "login",
      "title": "GitHub",
      "username": "alex@example.com",
      "password": "…",
      "url": "https://github.com",
      "notes": "",
      "favorite": false,
      "tags": ["Work"],
      "createdAt": "2026-01-01T10:00:00.000Z",
      "updatedAt": "2026-01-20T10:00:00.000Z",
      "passwordChangedAt": "2026-01-20T10:00:00.000Z",
      "history": [{ "changedAt": "2026-01-20T10:00:00.000Z", "previous": { "password": "…" } }]
    }
  ],
  "trash": [],
  "tags": [{ "name": "Work", "color": 0 }],
  "settings": { "autoLockMinutes": 5, "clearClipboard": true, "lockOnHide": false },
  "sha256": "…"
}
```

</details>

## Screenshots

<img src="docs/screenshots/overview.png" alt="Vault overview">

<img src="docs/screenshots/vault.png" alt="Vault with a selected login">

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/health.png" alt="Password health report"></td>
    <td width="50%"><img src="docs/screenshots/card.png" alt="Payment card"></td>
  </tr>
  <tr>
    <td align="center"><b>Health</b>: finds weak, reused and old passwords</td>
    <td align="center"><b>Cards</b>: Visa, Mastercard and others are recognised</td>
  </tr>
</table>

<img src="docs/screenshots/generator.png" alt="Password generator">

<img src="docs/screenshots/ukrainian.png" alt="Unlock screen in Ukrainian">

<div align="center">
  <img src="docs/screenshots/mobile-welcome.png" width="30%" alt="Welcome screen on a phone">
  <img src="docs/screenshots/mobile-home.png" width="30%" alt="Overview on a phone">
  <img src="docs/screenshots/mobile-vault.png" width="30%" alt="Item details on a phone">
</div>

## Features

- **Overview** with password health, recent items and the live privacy checks
- **Logins, cards and notes** with search (<kbd>Ctrl</kbd>+<kbd>K</kbd>), sorting, favorites and filters for weak, reused and old passwords
- **Item history**: the last 20 changes of every item, with one-click restore
- **Trash** that keeps deleted items for 30 days
- **Two-step sign-in** with an authenticator app or a passkey
- **Fast with big vaults**: only the rows on screen are drawn, so thousands of items open at once
- **Colored tags** for any item, with their own sections in the sidebar
- **Drawn payment cards** that recognise Visa, Mastercard, Maestro, Amex, Discover and UnionPay, and notice a mistyped number
- **English and Ukrainian**, chosen from your browser or with a switch
- **Automatic saving** straight to your vault file
- **Backups, export and import**, encrypted or as readable JSON
- **CSV import** from Chrome, Edge, Firefox, NordPass and Bitwarden, with folders turned into tags
- **Auto-lock** after inactivity or when you leave the tab, and a clipboard that clears itself after 30 seconds
- **Conflict detection**: if the file was changed in another window, Latch asks which version to keep

## Getting started

1. Open **[Latch](https://vensemble.github.io/latch/)** in a desktop Chromium browser such as Chrome or Edge.
2. Choose **Create a vault**, set a master password and pick where to save the file.
3. Next time, just enter your master password. The browser may also ask you to confirm access to the file.

> [!WARNING]
> The master password is permanent: it can't be changed or recovered. Write it down, and keep a copy of your vault file on another drive.

| Browser | Saving |
| --- | --- |
| Chrome, Edge and other Chromium browsers on desktop | Automatic, straight to the file |
| Firefox, Safari | Manual: download the vault after making changes |

## Security

```mermaid
flowchart LR
  A[Master password] -->|Argon2id| B[256-bit key]
  P[Passkey, optional] -.->|HKDF| B
  B -->|AES-256-GCM| C[(passwords.latch<br>on your disk)]
```

**If someone gets the file**

- It is binary. Apart from a short header with the key derivation settings, everything is encrypted: titles, tags, settings, even the item count.
- The key is derived with **Argon2id** (256 MiB, 3 passes, random salt), which makes every password guess slow and expensive.
- The contents are encrypted with **AES-256-GCM**, using a new IV on every save. Changing any byte, header included, makes the file refuse to open.
- The size is padded to 4 KiB steps, so it says little about how much is inside.
- Vaults in the older format still open, and are upgraded on the first unlock.

- With a passkey turned on, a password guess can't even be checked without the device or the recovery code.

**If someone tries to inject code**

- There is no database server and no SQL, so SQL injection has nothing to attack. The real risk for a page like this is script injection.
- A strict Content Security Policy blocks inline scripts, `eval` and code from other sites. `connect-src 'none'` blocks requests from the page's code.
- **Trusted Types** stop text from ever becoming markup or code.
- Vault and CSV data is validated field by field. Links open only if they are `http` or `https`.

**While you use it**

- The encryption key is held as a non-extractable `CryptoKey`, which page code can use but not read.
- Repeated wrong passwords in the page cost a growing wait, up to 5 minutes, that survives a reload. This only slows down someone at your keyboard: it does nothing for a copied file. Also, revealed secrets hide themselves after 20 seconds.
- The browser remembers only links to your file and backup folder, your language and a count of wrong passwords, never the contents.
- Every save is read back from the disk before Latch says it is saved.
- There are no cookies or accounts, so cross-site request forgery has nothing to act on.

<details>
<summary>File format</summary>

| Bytes | Field |
| --- | --- |
| 0-4 | `LATCH` |
| 5 | Version, `2` |
| 6-9 | Argon2id memory in KiB |
| 10, 11 | Iterations, parallelism |
| 12-27 | Salt |
| 28-39 | IV |
| 40- | AES-256-GCM ciphertext and tag |

Bytes 0-39 are authenticated as additional data.

Version `3` is used with a passkey. The contents are encrypted with a random key, stored twice in the header: wrapped for the passkey and for the recovery code.

| Bytes | Field |
| --- | --- |
| 0-27 | As above, version `3` |
| 28-59 | Passkey salt (WebAuthn PRF input) |
| 60-119 | Vault key wrapped with HKDF(Argon2id result, passkey secret) |
| 120-179 | Vault key wrapped with HKDF(Argon2id result, recovery code) |
| 180- | Passkey id length (2 bytes) and id |
| then | IV (12 bytes), ciphertext and tag |

The whole header is authenticated as additional data.

</details>

**What it does not protect against**

- A weak master password. Anyone holding the file can guess offline, so length matters most.
- If someone learns your master password, you can't change it. Create a new vault and update the passwords stored in the old one.
- If you use a passkey and lose both it and the recovery code, the vault can't be opened.
- A readable JSON export is plain text. Delete it when you're done; an ordinary delete may leave traces on the disk.
- JavaScript can't reliably erase text from memory, so traces of an open vault may stay there until the tab is closed.
- Item history and the trash keep old passwords in the vault file, encrypted like everything else.
- Malware or a malicious browser extension can read a vault while it is unlocked.
- The code is loaded from GitHub Pages, so whoever controls this repository controls the site.
- Windows clipboard history (<kbd>Win</kbd>+<kbd>V</kbd>), if enabled, may keep copied passwords.
- Latch has not had an independent security audit.

## Development

```sh
npm install
npm run dev      # start locally
npm test         # encryption, two-step, storage and import tests
npm run deploy   # build and publish to the gh-pages branch
```

Built with [shadcn/ui](https://ui.shadcn.com). Found a security problem? See [SECURITY.md](SECURITY.md).
