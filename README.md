<div align="center">

<a href="https://vensemble.github.io/latch/"><img src="docs/banner.svg" width="100%" alt="Latch: your passwords stay with you. One encrypted file, no account, no server."></a>

<br><br>

**A password manager that runs in your browser and keeps everything in one encrypted file on your own computer.**<br>
You choose the folder. You hold the only key.

<br>

[![Open Latch](https://img.shields.io/badge/Open_Latch-ff9468?style=for-the-badge&logo=googlechrome&logoColor=24100a)](https://vensemble.github.io/latch/)
[![Security model](https://img.shields.io/badge/Security_model-17141b?style=for-the-badge)](#security)
[![Run it locally](https://img.shields.io/badge/Run_it_locally-17141b?style=for-the-badge)](#installation)

![React 19](https://img.shields.io/badge/React-19-ff9468?labelColor=17141b&logo=react&logoColor=ff9468)
![TypeScript 7](https://img.shields.io/badge/TypeScript-7-ff9468?labelColor=17141b&logo=typescript&logoColor=ff9468)
![Vite 8](https://img.shields.io/badge/Vite-8-ff9468?labelColor=17141b&logo=vite&logoColor=ff9468)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-ff9468?labelColor=17141b&logo=tailwindcss&logoColor=ff9468)
![AES-256-GCM](https://img.shields.io/badge/encryption-AES--256--GCM-dd6a86?labelColor=17141b)
![Argon2id](https://img.shields.io/badge/key_derivation-Argon2id-dd6a86?labelColor=17141b)
[![License: MIT](https://img.shields.io/badge/license-MIT-7fd1a5?labelColor=17141b)](LICENSE)
![Independent audit: none yet](https://img.shields.io/badge/independent_audit-none_yet-8a8290?labelColor=17141b)

[About](#about) · [Features](#features) · [Screenshots](#screenshots) · [Security](#security) · [Installation](#installation) · [Usage](#usage) · [FAQ](#faq)

</div>

<br>

<img src="docs/screenshots/overview.png" alt="Latch overview: password health, wallet, recent items and live privacy checks">

<details>
<summary><b>Table of contents</b></summary>

- [About](#about)
- [Features](#features)
- [Screenshots](#screenshots)
- [Architecture](#architecture)
- [Security](#security)
- [Installation](#installation)
- [Configuration](#configuration)
- [Usage](#usage)
- [Project structure](#project-structure)
- [Performance and compatibility](#performance-and-compatibility)
- [Testing](#testing)
- [FAQ](#faq)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)
- [Support](#support)

</details>

## About

Most password managers ask you to trust a company's servers with your vault. Latch has no servers. GitHub Pages delivers the page, and from then on everything happens in your browser: your vault is encrypted there and saved as a single `.latch` file in a folder you pick.

**It is for you if** you want your passwords in a file you can see, copy and back up yourself, without creating an account.

**What makes it different**

- **One file, one password.** There is nothing to sign up for and no recovery email to hijack.
- **The page can't send your vault out.** The browser enforces that rule, and Latch tests it live on every visit.
- **It is open about its limits.** [What Latch can't protect against](#limits) is written down next to what it can.

**What you give up:** there is no sync between devices, no browser extension that fills in forms, and no sharing. If you need those, a hosted password manager will suit you better.

## Features

### Private by design

- **Encrypted vault file** in a location you choose, saved automatically in desktop Chromium browsers
- **Five live checks** on every visit: connection, blocked requests, blocked code injection, browser storage and encryption
- **Two-step sign-in** with an authenticator app, a passkey or a security key
- **Auto-lock** after inactivity and, if you like, whenever you leave the tab
- **Clipboard clearing** 30 seconds after you copy something

### Everything in its place

- **Logins, payment cards and secure notes**
- **Colored tags and favorites**, with their own sections in the sidebar
- **Search, sorting and filters** for weak, reused and old passwords
- **Cards that look like cards**: Visa, Mastercard, Maestro, American Express, Discover and UnionPay are recognized, and a mistyped number is flagged

### Stronger passwords

- **Generator** for 8 to 64 characters, using the browser's cryptographic random source
- **Strength meter** wherever a password is chosen
- **Health report** that finds weak and reused passwords, and those older than a year

### Hard to lose

- **Automatic backups**: a dated, encrypted copy every day, with the 10 newest kept
- **Item history**: the last 20 changes of every item, each one restorable
- **Trash** that holds deleted items for 30 days
- **Export and import**, encrypted or as readable JSON, plus CSV from other password managers
- **Conflict detection** when the file was changed somewhere else

### Comfortable to use

- **English and Ukrainian** interface
- **Layouts for phone, tablet and desktop**
- **Gentle motion**: titles decrypt themselves, sections glide in, a soft light follows the pointer and the lock lights up ring by ring. Switch it off in the settings, or let your system's reduced motion setting do it

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/welcome.png" alt="Welcome screen"></td>
    <td width="50%"><img src="docs/screenshots/check.png" alt="Live security checks on entry"></td>
  </tr>
  <tr>
    <td align="center"><b>Welcome</b></td>
    <td align="center"><b>Checks on every visit</b></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/vault.png" alt="Vault with a selected login"></td>
    <td><img src="docs/screenshots/card.png" alt="Payment card details"></td>
  </tr>
  <tr>
    <td align="center"><b>Vault</b></td>
    <td align="center"><b>Payment cards</b></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/health.png" alt="Password health report"></td>
    <td><img src="docs/screenshots/generator.png" alt="Password generator"></td>
  </tr>
  <tr>
    <td align="center"><b>Password health</b></td>
    <td align="center"><b>Generator</b></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/settings.png" alt="Settings with two-step sign-in"></td>
    <td><img src="docs/screenshots/export.png" alt="Export dialog with the warning about readable files"></td>
  </tr>
  <tr>
    <td align="center"><b>Two-step sign-in</b></td>
    <td align="center"><b>Export</b></td>
  </tr>
</table>

<div align="center">
  <img src="docs/screenshots/mobile-welcome.png" width="30%" alt="Welcome screen on a phone">
  <img src="docs/screenshots/mobile-home.png" width="30%" alt="Overview on a phone">
  <img src="docs/screenshots/mobile-vault.png" width="30%" alt="Item details on a phone">
</div>

<p align="center"><sub>All data in the screenshots is made up.</sub></p>

## Architecture

```mermaid
flowchart LR
  subgraph web["GitHub Pages"]
    site["Static files<br>HTML, CSS, JS"]
  end
  subgraph browser["Your browser"]
    ui["React interface"]
    session["Vault session<br>lock, save, conflicts"]
    worker["Web Worker<br>Argon2id"]
    aes["Web Crypto<br>AES-256-GCM"]
  end
  subgraph disk["Your disk"]
    vault[("passwords.latch")]
    backups[("Backup folder")]
  end
  site -->|"page only"| ui
  ui <--> session
  session --> worker
  session <--> aes
  aes <-->|"encrypted"| vault
  aes -->|"encrypted"| backups
```

Data crosses the line between the browser and the disk only in encrypted form, unless you ask for a readable export. Nothing goes back to the web.

| Technology | What it does here |
| --- | --- |
| [React](https://react.dev) and [TypeScript](https://www.typescriptlang.org) | Interface and application code |
| [Vite](https://vite.dev) | Development server and production build, including the security policy |
| [Tailwind CSS](https://tailwindcss.com), [shadcn/ui](https://ui.shadcn.com), [Radix UI](https://www.radix-ui.com) | Styling and accessible components |
| [Web Crypto API](https://developer.mozilla.org/docs/Web/API/Web_Crypto_API) | AES-256-GCM, HKDF, SHA-256 and random numbers |
| [hash-wasm](https://github.com/Daninet/hash-wasm) | Argon2id in WebAssembly |
| [File System Access API](https://developer.mozilla.org/docs/Web/API/File_System_API) | Saving straight to your vault file and backup folder |
| [WebAuthn](https://developer.mozilla.org/docs/Web/API/Web_Authentication_API) with the PRF extension | Passkeys that take part in the encryption |
| [uqr](https://github.com/unjs/uqr), [Lucide](https://lucide.dev), [Sonner](https://sonner.emilkowal.ski), [Geist](https://vercel.com/font) | QR codes, icons, notifications, typeface |
| [Vitest](https://vitest.dev) | Unit tests |

## Security

> [!IMPORTANT]
> Latch has **not had an independent security audit**. Read the [limits](#limits) before you trust it with passwords you can't afford to lose.

### How the vault is encrypted

```mermaid
flowchart LR
  A["Master password"] -->|"Argon2id<br>256 MiB, 3 passes"| B["Derived key"]
  B -->|"password only"| E["AES-256-GCM"]
  B --> H["HKDF"]
  P["Passkey secret or<br>recovery code"] --> H
  H -->|"unwraps"| K["Random vault key"]
  K -->|"with a passkey"| E
  E --> F[("passwords.latch")]
```

- **Slow to guess.** Argon2id with 256 MiB of memory, 3 passes and a random salt makes every guess at the master password expensive.
- **Nothing readable.** Titles, tags, settings and the number of items are all encrypted. Only the file signature, the key derivation settings and, with a passkey, its identifier can be seen.
- **Tamper-evident.** AES-256-GCM covers the header too, so changing any byte makes the file refuse to open. Each save uses a new random IV.
- **Size is blurred.** Contents are padded to steps of 4 KiB.

### Keys and the master password

- The master password must have at least 12 characters and pass a strength check. It is never stored.
- Encryption keys are non-extractable `CryptoKey` objects: page code can use them but can't read them.
- After three wrong guesses the page makes you wait, from 5 seconds up to 5 minutes. This slows down someone at your keyboard. It does nothing for a copied file, where Argon2id is the protection.
- **The master password can't be changed or recovered.** That is a deliberate design choice.

### Two-step sign-in

| | Authenticator app | Passkey or security key |
| --- | --- | --- |
| Examples | Google Authenticator, Authy | Windows Hello, a phone, a USB key |
| How it works | Asks for a 6-digit code on this page | Its secret becomes part of the encryption |
| Someone uses your password in Latch | Stopped | Stopped |
| Someone has your password **and** the file | **Not stopped** | Stopped |

Both methods come with a recovery code. Without a server, a 6-digit code can't add encryption, so choose a passkey for the strongest protection.

### Protection in the page

- **Content Security Policy:** `connect-src 'none'` blocks requests from the page's code. Inline scripts, `eval` and code from other sites are blocked as well.
- **Trusted Types** keep text from turning into markup or code, in browsers that support them.
- **Clean hand-offs.** Closing an import wipes the opened file from the session, and a slow backup drive can't delay locking.
- **Checked before saving.** Every vault passes the same strict check on the way to the disk as on the way back, so a file that couldn't be opened is never written.
- **Strict parsing** rebuilds vaults and imports field by field. Only `http` and `https` links can be opened.
- **Minimal browser storage:** links to your file and backup folder, your language, the animation switch and a count of wrong guesses. Never the contents of the vault.
- **SQL injection and CSRF have no target,** because there is no database, server or cookie.

### Backups, export and import

| | What you get | Protected by |
| --- | --- | --- |
| Backup | A dated copy of the vault in your folder | The same keys as the vault |
| Encrypted export | A separate vault file | A password you set for that file |
| Readable JSON | Structured plain text | **Nothing** |

Both exports ask for the master password first and leave the two-step secret out. Encrypted files are authenticated. JSON carries a SHA-256 checksum that catches damage and casual edits, but it is not a signature.

> [!CAUTION]
> Anyone who opens a readable JSON export sees every password in it. Delete it as soon as you're done, and keep it out of email and cloud storage.

### Limits

Latch can't protect you from:

- **A weak master password.** Someone with a copy of the file can guess offline for as long as they like.
- **A leaked master password.** It can't be changed, so you would need a new vault, and new passwords for the accounts in the old one.
- **Losing your way in.** Without the master password, or without both the passkey and its recovery code, the vault can't be opened by anyone.
- **A compromised computer.** Malware, keyloggers and malicious extensions can read a vault while it is open.
- **A compromised host.** Whoever controls this repository or its GitHub Pages site controls the code you run. Other sites published by the same GitHub account share the web address, and with it the browser storage listed above.
- **Traces outside the vault.** Windows clipboard history may keep copied passwords, and JavaScript can't reliably erase text from memory.
- **An old copy put in place of the vault.** It is a valid file, so Latch can't tell. Copies made before two-step sign-in was turned on open without it.

**Good habits:** use a long passphrase, turn on a passkey, keep the recovery code away from the vault file, and point backups at a different drive.

<details>
<summary><b>Vault file format</b></summary>

<br>

Version 2, opened by the master password:

| Bytes | Field |
| --- | --- |
| 0–4 | `LATCH` |
| 5 | Version, `2` |
| 6–9 | Argon2id memory in KiB |
| 10, 11 | Iterations, parallelism |
| 12–27 | Salt |
| 28–39 | IV |
| 40– | AES-256-GCM ciphertext and tag |

Version 3, opened by the master password and a passkey or recovery code:

| Bytes | Field |
| --- | --- |
| 0–27 | As above, with version `3` |
| 28–59 | Passkey salt (WebAuthn PRF input) |
| 60–119 | Vault key wrapped for the passkey |
| 120–179 | Vault key wrapped for the recovery code |
| 180– | Passkey id length (2 bytes) and id |
| then | IV (12 bytes), ciphertext and tag |

Everything before the ciphertext is authenticated as additional data. The older version 1 format still opens and is upgraded the first time you unlock it.

</details>

The threat model and how to report a problem are in [SECURITY.md](SECURITY.md).

## Installation

**You don't have to install anything:** open [Latch](https://vensemble.github.io/latch/) and create a vault. To run your own copy, you need [Git](https://git-scm.com) and [Node.js](https://nodejs.org) 22.12 or later in the 22 line, 24, or 26 and newer.

**1. Get the code**

```sh
git clone https://github.com/vensemble/latch.git
cd latch
npm ci
```

**2. Start the development server**

```sh
npm run dev
```

Vite prints the local address. The security policy is added only to production builds, so two entry checks fail here on purpose. Choose **Continue anyway**, and use made-up data.

**3. Build for production**

```sh
npm run build
npm run preview
```

The first command checks types and writes the site to `dist/`. The second serves it locally with the full security policy.

<details>
<summary><b>Publish your own copy to GitHub Pages</b></summary>

<br>

1. Fork the repository, then clone your fork so that `origin` points to it.
2. Set `user.name` and `user.email` in Git, if you haven't already.
3. Run `npm run deploy`. It builds the site and **overwrites** the `gh-pages` branch of `origin`.
4. In the repository settings, set GitHub Pages to deploy from the `gh-pages` branch.

Passkeys belong to the web address they were created on. On another address, open the vault with its recovery code.

</details>

## Configuration

There are **no environment variables, API keys or secrets** to set up. The app's settings are stored inside the encrypted vault:

| Setting | Options | Default |
| --- | --- | --- |
| Lock after inactivity | 1, 5, 15, 30 or 60 minutes, or never | 5 minutes |
| Lock when leaving the tab | On or off | Off |
| Clear the clipboard after 30 seconds | On or off | On |
| Two-step sign-in | Off, authenticator app or passkey | Off |

Language and animations are kept in the browser instead, because they apply before a vault is open.

For developers:

| File | What it controls |
| --- | --- |
| [`vite.config.ts`](vite.config.ts) | Build, Content Security Policy and preloading |
| [`src/lib/kdf-cost.ts`](src/lib/kdf-cost.ts) | Argon2id cost for new vaults |
| [`src/index.css`](src/index.css) | Colors, radius and typeface |
| [`tsconfig.json`](tsconfig.json) | TypeScript rules |
| [`components.json`](components.json) | shadcn/ui settings |

## Usage

**Create a vault.** Choose **Create a vault**, set a master password and pick where to save the file. Latch reads the file back to make sure it opens. Write the password down and keep it somewhere safe.

**Come back later.** Enter your master password. The browser may also ask you to confirm access to the file. To open a different vault, choose **Another file**.

**Add and edit items.** The **+** button adds a login, card or note, depending on the section you are in. **Generate** in the login form makes a strong password. Earlier values are under **History** in the item.

**Find things.** Press <kbd>Ctrl</kbd>+<kbd>K</kbd> (<kbd>⌘</kbd>+<kbd>K</kbd> on a Mac) to search titles, usernames, websites, notes, cardholders and tags. The button next to the search box sorts and filters the list.

**Set up backups.** In **Settings → Backups**, choose a folder, ideally on another drive. **Restore from a backup** shows what a copy contains before changing anything. This needs a browser with automatic saving.

**Export.** In **Settings → Export and import**, choose **Export**, then **Encrypted** or **Readable JSON**.

**Import.** Choose **Import** and pick a Latch file or a CSV from Chrome, Edge, Firefox, NordPass or Bitwarden. You can add the items to your vault. A Latch file can also replace the vault's contents.

<details>
<summary><b>Readable JSON format</b></summary>

<br>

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

## Project structure

```text
latch/
├── docs/                 Banner and screenshots
├── public/               Logo and GitHub Pages marker
├── scripts/deploy.mjs    Publishes dist/ to the gh-pages branch
├── src/
│   ├── components/       Screens and dialogs
│   │   └── ui/           shadcn/ui building blocks
│   ├── hooks/            Auto-lock, list windowing, async actions
│   ├── lib/              Everything that isn't interface
│   │   ├── crypto.ts     Vault file format and encryption
│   │   ├── kdf.ts        Argon2id, run in kdf.worker.ts
│   │   ├── session.ts    Unlocking, saving, conflicts, two-step sign-in
│   │   ├── vault.ts      Data model, strict parser, item history
│   │   ├── transfer.ts   JSON export, import and merging
│   │   ├── backup.ts     Dated copies and their cleanup
│   │   ├── passkey.ts    WebAuthn PRF
│   │   ├── totp.ts       Authenticator codes
│   │   ├── checks.ts     Live checks on entry
│   │   └── core.test.ts  Unit tests
│   ├── locales/          English and Ukrainian texts
│   └── App.tsx           Chooses between checks, lock screen and vault
├── LICENSE               MIT
├── SECURITY.md           Threat model and reporting
└── vite.config.ts        Build and security policy
```

## Performance and compatibility

| Browser | Saving | Automatic backups |
| --- | --- | --- |
| Chrome, Edge and other Chromium browsers on desktop | Automatic | Yes |
| Browsers without the file picker API, such as Firefox and Safari | Manual: download the vault after changes | No |

Browser tests run in Chromium only. Passkeys also need a browser and a device that support the WebAuthn PRF extension; Latch checks this during setup. Unlocking briefly uses about 256 MiB of memory. A vault file can be up to 64 MiB, and a CSV import up to 20,000 rows.

Only the rows on screen are drawn, and key derivation runs in a separate worker, so the page stays responsive. A vault with 3,000 logins measured:

| Action | Time |
| --- | --- |
| Open the full list | 19 ms |
| Search | 16 ms |
| Unlock | 1.3 s |

<sub>One run of a local production build in headless Chromium on a Windows 11 PC. Your numbers will differ. Unlocking is slow on purpose.</sub>

## Testing

```sh
npm test            # unit tests
npm run typecheck   # TypeScript, strict mode
```

The tests cover encryption and tampering, the authenticator codes against the RFC 6238 vectors, two-step sign-in, saving and conflicts, backups, export and import, hostile input, and both translations. There is no linter in the project.

## FAQ

<details>
<summary><b>Where are my passwords stored?</b></summary>
<br>

In the `.latch` file you created, plus any backups and exports you made. Nothing is stored on GitHub or in the browser.

</details>

<details>
<summary><b>I forgot my master password. Can it be reset?</b></summary>
<br>

No. Nobody can reset it, including the author. A backup won't help either, because it uses the same password. The recovery code replaces only the second step.

</details>

<details>
<summary><b>I lost my phone or security key. What now?</b></summary>
<br>

Enter your master password, choose **Use the recovery code**, then turn two-step sign-in off in **Settings** and set it up again.

</details>

<details>
<summary><b>How do I move my vault to another computer?</b></summary>
<br>

Copy the `.latch` file, open Latch there and choose **Open an existing one**. If your passkey isn't available on that computer, use the recovery code.

</details>

<details>
<summary><b>Can I keep the file in a cloud folder?</b></summary>
<br>

Yes. The provider sees only encrypted data, so the strength of your master password matters even more. Avoid editing on two computers at once: Latch notices when the file has changed and asks which version to keep, but it doesn't merge them.

</details>

<details>
<summary><b>What happens if the website goes away?</b></summary>
<br>

Your file stays on your disk, and you can [run Latch from the source code](#installation). Keep a clone of the repository if this matters to you.

</details>

<details>
<summary><b>Does it work offline?</b></summary>
<br>

The page needs a connection to load. After that, it works with your file without the network. It can't yet be installed as an offline app, but a local build runs without the internet.

</details>

<details>
<summary><b>Why can't I change the master password?</b></summary>
<br>

It is a deliberate choice: someone who finds your vault open can't lock you out of it. To use a new password, make an **Encrypted export** with that password and open the exported file as your vault. The old file and its copies will still open with the old one.

</details>

## Roadmap

**Ready**

- [x] Encrypted vault file with automatic saving
- [x] Logins, cards, notes, tags and favorites
- [x] Authenticator app, passkey and recovery code
- [x] Backups, item history and trash
- [x] Encrypted and readable export, import with an integrity check
- [x] Health report, filters and password generator
- [x] English and Ukrainian

**Ideas, not promises**

- [ ] Installable app that works offline
- [ ] One-time codes for the sites saved in the vault
- [ ] More interface languages
- [ ] Automated browser tests in the repository
- [ ] Independent security audit

## Contributing

Bug reports and ideas are welcome in [Issues](https://github.com/vensemble/latch/issues). In a bug report, include your browser and the steps to repeat the problem. **Never attach a real vault, export or password.**

For a pull request:

1. For a larger change, open an issue first to agree on the approach.
2. Fork the repository and create a branch.
3. Keep code and texts in English, and add interface texts to both files in [`src/locales`](src/locales).
4. Add a test when you change encryption, saving, import or export.
5. Run `npm test` and `npm run build`, then open the pull request and describe what changed and why. Contributions are accepted under the MIT License.

## License

Latch is open source under the [MIT License](LICENSE). You can use, change and share it, including commercially, as long as you keep the copyright notice. It comes without any warranty. Bundled libraries and fonts keep their own licenses.

## Support

- **Something is broken or missing:** [open an issue](https://github.com/vensemble/latch/issues/new)
- **A security problem:** follow [SECURITY.md](SECURITY.md)
- **How something works:** see the [FAQ](#faq) or [Usage](#usage)

<br>

<div align="center">

<img src="public/favicon.svg" width="52" alt="Latch logo">

### Your passwords should belong to you

Not to an account, a subscription or someone else's server.<br>
Thank you for giving Latch a try.

[Open Latch](https://vensemble.github.io/latch/) · [Security](#security) · [FAQ](#faq) · [Issues](https://github.com/vensemble/latch/issues) · [Back to top](#readme)

</div>
