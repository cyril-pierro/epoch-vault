<div align="center">
  <img src="public/og-image.svg" alt="EpochVault — Seal a private message to your future self on Base Sepolia" width="900" />

  <h1>EpochVault</h1>

  <p><strong>Seal a private message to your future self.</strong><br />Encrypted in your browser. Anchored on Base Sepolia. Opened when the time is right.</p>

  <p>
    <a href="https://github.com/cyril-pierro/epoch-vault/actions/workflows/ci.yml">
      <img src="https://github.com/cyril-pierro/epoch-vault/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI status" />
    </a>
    <img src="https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=0B1220" alt="React 18" />
    <img src="https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite 6" />
    <img src="https://img.shields.io/badge/Solidity-0.8.20-363636?style=flat-square&logo=solidity" alt="Solidity 0.8.20" />
    <a href="LICENSE">
      <img src="https://img.shields.io/badge/License-MIT-yellow?style=flat-square" alt="License: MIT" />
    </a>
  </p>
</div>

---

EpochVault is a private encrypted time capsule dApp on **Base Sepolia**. Write a message to your future self, encrypt it in your browser with a passphrase, and lock the ciphertext on-chain until a date you choose. An optional testnet ETH stake is returned when the creator opens the capsule.

<p align="center">
  <strong>No backend. No account. No custodian. No passphrase recovery.</strong>
</p>

> **Testnet notice**
>
> This is an unaudited testnet project. Base Sepolia ETH has no real value, and Base Sepolia may be reset or deprecated. Do not store passwords, private keys, seed phrases, or anything you cannot afford to lose.

<details>
<summary><strong>Contents</strong></summary>

- [Highlights](#highlights)
- [How it works](#how-it-works)
- [Privacy model](#privacy-model)
- [Tech stack](#tech-stack)
- [Quick start](#quick-start)
- [Deploy the contract](#deploy-the-contract)
- [Deploy the frontend](#deploy-the-frontend)
- [Usage guide](#usage-guide)
- [Contract reference](#contract-reference)
- [Scripts](#scripts)
- [Testing](#testing)
- [Project structure](#project-structure)
- [Troubleshooting](#troubleshooting)
- [License](#license)

</details>

## Highlights

- **Private by design**: messages are encrypted locally with Argon2id and AES-256-GCM before any transaction is submitted.
- **Creator-only unlock**: only the capsule creator can open it on-chain, at or after the unlock timestamp, and only once.
- **Stake or no stake**: attach optional Base Sepolia ETH as a commitment device, or create a completely stake-free capsule.
- **Two-step reveal**: opening the capsule recovers any stake; decryption happens separately in your browser.
- **Calendar reminders**: export an `.ics` reminder containing only public capsule metadata.
- **Faucet onboarding**: check your Base Sepolia balance, copy your wallet address, and find test ETH faucets in the app.
- **Fast, static frontend**: React + Vite with MetaMask/injected wallet and Coinbase Wallet support.
- **No backend to trust**: the contract enforces custody and unlocking; your browser handles encryption and decryption.

## How it works

```text
message + passphrase
        │
        ▼
Argon2id ──► key-encryption key ──► wraps random data-encryption key
        │                                      │
        └────────► AES-256-GCM encrypted envelope
                           │
                           ▼
            EpochVault.createCapsule() on Base Sepolia
                           │
                    unlock time passes
                           ▼
             openCapsule() returns any stake to creator
                           │
                           ▼
          passphrase decrypts message locally in browser
```

1. **Create**: enter a name, message, passphrase, unlock time, and optional stake. The message is encrypted in the browser first.
2. **Seal**: the wallet submits only the encrypted envelope and public metadata to the contract.
3. **Open**: after the unlock timestamp, the creator opens the capsule on-chain and recovers any stake.
4. **Decrypt**: the creator re-enters the passphrase to decrypt the message locally.

The default unlock picker value is **January 1 two years after the current year at 00:00 local time** in the visitor's browser timezone. The form displays both local and UTC previews, while the page countdown targets **January 1, 2027 at 00:00 UTC**.

## Privacy model

### What stays private

- The message plaintext.
- The passphrase.
- Locally decrypted messages, held in React memory for the current tab only.

### What is public on-chain

- Wallet address / creator.
- Capsule name.
- Unlock timestamp.
- Optional staked amount.
- Opened status.
- Encrypted payload and transaction history.

The capsule name is **not encrypted**. Do not put secrets in the name. The encrypted payload and metadata remain publicly readable forever in contract storage and transaction calldata.

### Encryption details

- **Key derivation**: Argon2id via `hash-wasm` (19,456 KiB memory, 2 iterations, parallelism 1) derives a 256-bit key-encryption key (KEK).
- **Message encryption**: a random 256-bit data-encryption key (DEK) encrypts the message with AES-256-GCM using WebCrypto. The KEK wraps the DEK.
- **Fresh randomness**: each capsule uses new random salts and nonces.
- **Context binding**: authenticated additional data binds the envelope header, chain ID, contract address, creator, capsule name, and unlock time. Changing any bound value causes decryption to fail.
- **Versioned envelope**: the binary format includes KDF settings and a version byte for future format changes.
- **On-chain limits**: capsule names are capped at 320 UTF-8 bytes; encrypted payloads at 16,384 bytes.

### Passphrase handling

- Passphrases never leave the browser and are never sent to the chain, an RPC, a server, analytics, or a URL.
- A successfully used passphrase is held in React memory only for the current tab. There is no `localStorage`, `sessionStorage`, or cookie persistence.
- Switching accounts or chains, disconnecting the wallet, reloading, or closing the tab clears remembered secrets.
- The **Lock passphrases** button in **My capsules** immediately clears the remembered passphrase and every locally decrypted message.

### Important limitations

- **There is no recovery.** A lost passphrase means the message cannot be decrypted by this app or anyone else. The on-chain open transaction still returns any stake.
- **Weak passphrases can be brute-forced offline** by anyone who copies the ciphertext from the chain. Use a long, unique passphrase; the on-screen strength meter is guidance, not a guarantee.
- **The frontend is part of the trust boundary.** A compromised browser, malicious extension, or modified hosted frontend could expose plaintext or passphrases. Review and pin the deployment you use.
- **The contract is not audited.** It has no owner, no admin withdrawal function, and no upgrade proxy.
- **Opening is not decrypting.** The contract never receives the passphrase and cannot reveal the message.

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | React 18, TypeScript, Vite 6, Tailwind CSS 3 |
| Wallet / chain | Wagmi 2, viem 2, TanStack Query 5 |
| Encryption | `hash-wasm` Argon2id, WebCrypto AES-256-GCM |
| Smart contract | Solidity `^0.8.20`, Hardhat 2, ethers v6 |
| Testing | Vitest, Hardhat |
| Hosting | Vercel (Vite preset + `vercel.json`) |
| CI | GitHub Actions |

## Quick start

### Prerequisites

- **Node.js 22 or newer**. The repository pins `22.13.0` in `.node-version` and major version `22` in `.nvmrc`.
- npm.
- A browser wallet such as MetaMask or Coinbase Wallet.
- Base Sepolia ETH for gas and any optional stake. Use the [Base network faucets](https://docs.base.org/tools/network-faucets) or the in-app **Test ETH** panel.

### Install and run

```bash
git clone git@github.com:cyril-pierro/epoch-vault.git
cd epoch-vault
nvm use
npm ci
cp .env.example .env
```

Set the contract address in `.env` after deploying the contract:

```bash
VITE_CONTRACT_ADDRESS=0xYourDeployedContractAddress
VITE_BASE_SEPOLIA_RPC_URL=https://sepolia.base.org
```

Start the dev server:

```bash
npm run dev
```

Open the URL Vite prints, usually `http://localhost:5173`.

### Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `VITE_CONTRACT_ADDRESS` | Yes | Deployed `EpochVault` contract address on Base Sepolia. The app shows a setup banner and disables creation if missing or invalid. |
| `VITE_BASE_SEPOLIA_RPC_URL` | No | Overrides the default `https://sepolia.base.org` RPC endpoint. |

Vite embeds environment variables at dev-server start and build time. Restart the dev server or rebuild after changing `.env`. Never commit `.env`.

## Deploy the contract

The repo includes a Remix-ready contract at [`contracts/EpochVault.sol`](contracts/EpochVault.sol). Deploy it before configuring the frontend.

1. Open [Remix IDE](https://remix.ethereum.org) and create `contracts/EpochVault.sol`.
2. Paste the contents of [`contracts/EpochVault.sol`](contracts/EpochVault.sol).
3. In the **Solidity compiler** tab:
   - Select compiler version `0.8.20` or newer (Hardhat tests use `0.8.20`).
   - Use EVM version `paris`.
   - Compile `EpochVault.sol` and confirm there are no errors.
4. Add **Base Sepolia** to your wallet if needed:

   | Field | Value |
   | --- | --- |
   | Network name | Base Sepolia |
   | RPC URL | `https://sepolia.base.org` |
   | Chain ID | `84532` |
   | Currency symbol | ETH |
   | Block explorer | `https://sepolia.basescan.org` |

5. Fund the deploying wallet with Base Sepolia ETH.
6. In **Deploy & Run Transactions**:
   - Environment: `Injected Provider - MetaMask`
   - Network: Base Sepolia (`84532`)
   - Contract: `EpochVault`
   - Value: `0` (the constructor takes no arguments)
   - Deploy and confirm the transaction.
7. Copy the deployed address from Remix or [BaseScan Sepolia](https://sepolia.basescan.org) into `VITE_CONTRACT_ADDRESS`.

Optional: verify the source on BaseScan using Remix's verification plugin or the explorer flow. Verification is not required for the dApp to work.

> The encrypted contract is not ABI-compatible with the earlier plaintext version. Deploy the current contract and create new capsules.

## Deploy the frontend

### Vercel

The repository includes [`vercel.json`](vercel.json) with Vite build settings, cache headers, security headers, and a CSP that permits WebAssembly (`'wasm-unsafe-eval'`) for Argon2id while keeping scripts self-hosted.

1. Import the GitHub repository in Vercel.
2. Select the **Vite** framework preset.
3. Confirm:
   - Install command: `npm ci`
   - Build command: `npm run build`
   - Output directory: `dist`
4. Add environment variables for Production and Preview:
   - `VITE_CONTRACT_ADDRESS`: deployed `EpochVault` address.
   - `VITE_BASE_SEPOLIA_RPC_URL` (optional): dedicated Base Sepolia RPC.
5. Deploy, then create a capsule with **Test 1-Minute Lock** to verify wallet connection, contract wiring, and WebAssembly encryption on the hosted domain.

Social metadata and the 1200×630 preview are in `index.html` and `public/og-image.png`. If a social scraper requires absolute URLs, point `og:image` and `twitter:image` at your final domain.

### Manual build

```bash
npm run build
npm run preview
```

The production bundle is written to `dist/`. Hosts must allow WebAssembly compilation.

### Continuous integration

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs `npm ci` and `npm run check` on pushes and pull requests, covering typechecking, Vitest tests, Hardhat compilation/tests, and the production build.

## Usage guide

1. **Connect** a wallet and approve the switch to Base Sepolia if prompted. If you reject the prompt, use the wrong-network banner or switch button to retry.
2. **Get test ETH** if needed from the header's **Test ETH** link or the create form link.
3. **Create a capsule** in **Create a capsule**:
   - Enter a public capsule name and private message.
   - Create and confirm a passphrase (minimum 12 characters).
   - Choose an unlock time, optional stake, or use **Test 1-Minute Lock**.
   - Click **Encrypt & seal my capsule** and confirm the transaction.
4. **Find it** in **My capsules**, directly below the create form. Locked capsules show a countdown and can export an `.ics` reminder.
5. **Open** the capsule after unlock time. The transaction marks it opened and returns any stake.
6. **Decrypt** by entering the capsule passphrase in the card. Use **Hide** to remove plaintext from view or **Lock passphrases** to clear everything immediately.
7. **Quick test**: use **Test 1-Minute Lock** and keep the tab open. After about a minute, open the capsule on-chain and decrypt it with the remembered passphrase.

Calendar exports contain only the capsule name and unlock time, never the message, ciphertext, or passphrase. Email reminders are intentionally not implemented yet, so no email address is collected.

## Contract reference

`EpochVault` has no constructor arguments and no owner.

```solidity
struct Capsule {
    uint256 id;
    address creator;
    string name;
    bytes encryptedMessage;
    uint256 unlockTime;
    uint256 stakedAmount;
    bool isOpened;
}
```

**Public limits:** `MAX_NAME_BYTES = 320`, `MAX_ENCRYPTED_MESSAGE_BYTES = 16_384`.

| Function | Description |
| --- | --- |
| `createCapsule(string _name, bytes _encryptedMessage, uint256 _unlockTime) payable returns (uint256 capsuleId)` | Creates a capsule owned by `msg.sender`. Name must be 1–320 UTF-8 bytes; encrypted payload must be 1–16,384 bytes. `_unlockTime` is a Unix timestamp in seconds and must be strictly greater than the current block timestamp. Sent ETH becomes the stake. Emits `CapsuleCreated`. |
| `openCapsule(uint256 _id)` | Creator-only, at or after `unlockTime`, once only. Marks the capsule opened, returns the full stake, and emits `CapsuleOpened`. Does not decrypt or reveal the message. |
| `getUserCapsules(address _user) view returns (Capsule[])` | Returns all capsules created by `_user` in creation order. |
| `getCapsule(uint256 _id) view returns (Capsule)` | Returns one capsule. Reverts with `CapsuleDoesNotExist` if missing. |

### Events

```solidity
event CapsuleCreated(uint256 indexed id, address indexed creator, string name, uint256 unlockTime);
event CapsuleOpened(uint256 indexed id, address indexed creator, uint256 stakedAmount);
```

### Behaviour and errors

- Capsule IDs start at `1` and increment globally.
- Direct ETH transfers revert with `DirectDepositNotAllowed`; ETH enters only through `createCapsule`.
- Creation reverts with `EmptyName`, `NameTooLong`, `EmptyEncryptedMessage`, `EncryptedMessageTooLong`, or `UnlockTimeNotInFuture`.
- Opening reverts with `CapsuleDoesNotExist`, `NotCapsuleCreator`, `CapsuleStillLocked`, `CapsuleAlreadyOpened`, or `StakeTransferFailed`.
- `openCapsule` updates state before sending ETH. If the stake transfer fails, the whole transaction reverts, including the opened flag.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server. |
| `npm run build` | Type-check and build the production frontend into `dist/`. |
| `npm run preview` | Serve the production build locally. |
| `npm run typecheck` | Run TypeScript with `--noEmit`. |
| `npm test` | Run the Vitest frontend tests. |
| `npm run compile:contract` | Compile the Solidity contract with Hardhat. |
| `npm run test:contract` | Run Hardhat contract tests on the local Hardhat network. |
| `npm run check` | Run typecheck, frontend tests, contract compile, contract tests, and production build. |

## Testing

```bash
npm run check
```

- **Frontend tests** cover Argon2id + AES-GCM round trips, random ciphertext, wrong-passphrase and tamper rejection, metadata binding (chain, contract, creator, name, unlock time), malformed/hostile envelopes, passphrase validation and strength, `.ics` generation and escaping, UTC countdown math, local datetime conversion, formatting, stake parsing, and form validation.
- **Contract tests** cover deployment limits, capsule creation and exact ciphertext storage, payload validation, global IDs, per-user isolation, creator-only opening, unlock boundaries, stake return, zero-stake capsules, double-open protection, missing capsules, and direct ETH rejection.
- Hardhat writes cache/artifacts to `.hardhat/`; they are ignored by git. The frontend does not need Hardhat to run or deploy.

## Project structure

```text
contracts/EpochVault.sol             Encrypted-payload smart contract
test/EpochVault.test.cjs             Hardhat contract tests
src/
  config/                            Chain constants, contract ABI/address, Wagmi config
  context/                           Tab-memory passphrase and decrypted-message state
  hooks/                             Network guard, live clock, capsule query
  lib/
    capsuleCrypto.ts                 Argon2id + AES-256-GCM envelope encrypt/decrypt
    calendar.ts                      .ics unlock reminder export
  components/                        Form, dashboard, cards, faucet panel, privacy FAQ, UI
  App.tsx                            Page composition
public/
  favicon.svg                        App icon
  og-image.png                       Rasterized social preview
  og-image.svg                       Social preview source (1200×630)
.github/workflows/ci.yml             GitHub Actions check workflow
hardhat.config.cjs                   Local contract compile/test config
vercel.json                          Vercel build, cache, security, and CSP headers
index.html                           Metadata, Open Graph and Twitter tags
.env.example                         Frontend environment template
```

## Troubleshooting

- **"Contract not configured" banner**: `VITE_CONTRACT_ADDRESS` is missing, zero, or invalid. Set it in `.env` and restart `npm run dev`.
- **Old capsules fail to decrypt or dashboard is empty**: the encrypted contract is a new deployment with a different ABI. Deploy the current contract, update `VITE_CONTRACT_ADDRESS`, and create new capsules.
- **"Could not decrypt this capsule"**: wrong passphrase, or capsule metadata no longer matches what was encrypted. Check spacing and keyboard layout. There is no passphrase recovery.
- **Insufficient Base Sepolia ETH or transaction fails**: top up from a faucet. Stake plus gas must be available when creating a capsule.
- **Wallet stays on another network**: the app asks to switch once after connecting. If rejected, use the network banner, dashboard button, or form switch button.
- **Open button is disabled**: unlock time has not passed according to your device clock, or the wallet is not connected to Base Sepolia.
- **New capsule does not appear immediately**: the dashboard refreshes every 15 seconds and after confirmed transactions. Use **Refresh** to retry.
- **Decrypted message disappeared**: messages live in tab memory only. Reloading, closing the tab, switching accounts, or clicking **Lock passphrases** clears them.
- **RPC errors or rate limits**: set `VITE_BASE_SEPOLIA_RPC_URL` to a dedicated endpoint and restart or rebuild.
- **Hardhat native module or EDR errors**: use Node.js 22 or newer, remove `node_modules`, and run `npm install` again.

## License

MIT — see [LICENSE](LICENSE).
