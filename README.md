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

Every visit starts with five live checks. The lock opens only as they pass: one of them really tries to make a request and confirms that your browser blocked it. When you create a vault, Latch encrypts it, writes it to your disk and reads it back before telling you it's done.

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
    <td align="center"><b>Card</b>: numbers stay hidden until you ask</td>
  </tr>
</table>

<div align="center">
  <img src="docs/screenshots/mobile-welcome.png" width="30%" alt="Welcome screen on a phone">
  <img src="docs/screenshots/mobile-home.png" width="30%" alt="Overview on a phone">
  <img src="docs/screenshots/mobile-vault.png" width="30%" alt="Item details on a phone">
</div>

## Features

- **Overview** with password health, recent items and the live privacy checks
- **Logins, cards and notes** with search (<kbd>Ctrl</kbd>+<kbd>K</kbd>) and favorites
- **Automatic saving** straight to your vault file
- **CSV import** from Chrome, Edge, Firefox, NordPass and Bitwarden
- **Auto-lock** after inactivity, and a clipboard that clears itself after 30 seconds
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
  B -->|AES-256-GCM| C[(passwords.latch<br>on your disk)]
```

- The key is derived with **Argon2id** (128 MiB, 3 passes, random salt).
- The whole vault is encrypted with **AES-256-GCM**, using a new IV on every save. Tampering is detected.
- A Content Security Policy with `connect-src 'none'` blocks network requests from the page's code.
- The browser remembers only a handle to your file, never its contents.

**What it does not protect against**

- If someone learns your master password, you can't change it. Create a new vault and update the passwords stored in the old one.
- Malware or a malicious browser extension can read a vault while it is unlocked.
- The code is loaded from GitHub Pages, so whoever controls this repository controls the site.
- Windows clipboard history (<kbd>Win</kbd>+<kbd>V</kbd>), if enabled, may keep copied passwords.
- Latch has not had an independent security audit.

## Development

```sh
npm install
npm run dev      # start locally
npm test         # encryption, storage and import tests
npm run deploy   # build and publish to the gh-pages branch
```

Built with [shadcn/ui](https://ui.shadcn.com), [Magic UI](https://magicui.design) and [React Bits](https://reactbits.dev).
