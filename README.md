# New Year Time Capsule

A private time capsule dApp on **Base Sepolia**. Write a message to your future self, encrypt it in your browser with a passphrase, lock the ciphertext until a date you choose, optionally attach testnet ETH as a commitment stake, and decrypt it when the clock runs out. Any stake is returned to the capsule's creator in the same transaction that opens it.

The smart contract is Remix-ready, and the frontend is a React + Vite + Tailwind app using Wagmi and viem.

## Features

- **Client-side encryption**: messages are encrypted with Argon2id (via `hash-wasm`) and AES-256-GCM (WebCrypto) before any wallet transaction is built.
- **One-click wallet connection** with MetaMask (or any injected browser wallet) and Coinbase Wallet.
- **Automatic Base Sepolia switching** with a manual fallback banner if the wallet prompt is rejected.
- **Task-first navigation**: sticky header links to Create, My capsules, Test ETH, How it works, and Privacy, with a mobile menu on smaller screens.
- **Live countdown** to New Year's Day 2027 at `00:00:00 UTC`.
- **Capsule creation** with a name, message, passphrase + confirmation, local-time unlock picker, optional ETH stake, and a built-in **Test 1-Minute Lock**.
- **Encrypted capsule dashboard** showing every capsule owned by the connected wallet. Names remain visible; ciphertext stays unreadable until the capsule is opened and decrypted locally.
- **Two-step reveal**: open the capsule on-chain after its unlock time (returning any stake), then enter the passphrase to decrypt the message in the browser. Decrypted messages live in tab memory only.
- **Calendar reminders now, email later**: download an `.ics` event for any locked capsule. It contains only public capsule details, never the message, ciphertext, or passphrase. Email reminders are intentionally not implemented yet, so no email address is collected.
- **Faucet onboarding**: a test ETH panel shows your Base Sepolia balance when connected, lets you copy your wallet address, and links to external faucets for gas and optional stakes.
- **Privacy FAQ in the app**: explains what stays private, what is public on-chain, how the encryption works, and why the passphrase cannot be recovered.
- **No backend, no account, no owner, no gas sponsor.** Capsules are stored and enforced by the contract and your browser. You pay Base Sepolia gas from your own testnet wallet; gasless transactions and email reminders are future work.

## Privacy and safety

> **Your message is encrypted before it reaches the chain, but the capsule metadata is public.** The capsule name, creator address, unlock time, stake, open status, and encrypted payload are written to a public blockchain and remain publicly readable forever in contract storage and transaction calldata. Anyone with the passphrase can decrypt the payload. Do not put secrets in the capsule name, and do not store passwords, private keys, seed phrases, or irreplaceable information.

### How encryption works

- The passphrase is stretched into a 256-bit key-encryption key (KEK) with **Argon2id** (19,456 KiB memory, 2 iterations, parallelism 1).
- A random 256-bit data-encryption key (DEK) is generated for each capsule. The DEK encrypts the message with **AES-256-GCM**, and the KEK wraps the DEK. Each encryption uses fresh random salts and nonces.
- The authenticated additional data binds the envelope header, chain ID, contract address, creator address, capsule name, and unlock time. Changing any of those values makes decryption fail.
- A versioned binary envelope keeps key-derivation settings alongside the ciphertext so future format versions can be distinguished.
- The contract stores only the encrypted envelope, measured in UTF-8 bytes. Names are limited to 320 bytes and encrypted payloads to 16,384 bytes.

### Passphrase handling and recovery

- The passphrase never leaves your browser. It is never sent to the chain, an RPC, a server, analytics, or a URL.
- It is held in React memory only for the current tab after a successful create or decrypt. There is no `localStorage`, `sessionStorage`, or cookie persistence.
- Switching accounts or chains, disconnecting the wallet, reloading, or closing the tab clears remembered secrets. The **Lock passphrases** button in **My capsules** clears the remembered passphrase and every locally decrypted message immediately.
- **There is no recovery.** If you forget the passphrase, the encrypted message cannot be recovered by this app or anyone else. The on-chain open transaction still returns any stake, but it cannot decrypt the message.
- A weak passphrase can be brute-forced offline by anyone who copies the ciphertext from the chain. Use a long, unique passphrase. The on-screen strength meter is guidance, not a security guarantee.
- Decryption happens locally. The app does not claim to protect your plaintext from malware, a compromised browser extension, or someone using your unlocked device.

### Contract and testnet limits

- Only the capsule creator can open it on-chain, only at or after `unlockTime`, and only once. Any stake is sent back to that wallet. If the creator loses access to the wallet, the capsule remains unopened forever.
- Opening a capsule on-chain does not reveal the message; it only marks it opened and returns the stake. Decryption is a separate client-side step that requires the passphrase.
- The contract has no owner, no admin withdraw function, and no upgrade proxy. The encryption format is implemented in the frontend, so review and pin the deployed frontend you use.
- This code has not been security-audited. Base Sepolia is a testnet and may be reset or deprecated. Use testnet ETH only and do not store anything you cannot afford to lose.
- Calendar exports contain the capsule name and unlock time only. Review the downloaded file before sharing it.

## Tech stack

- Solidity `^0.8.20`
- React 18, TypeScript, Vite 6, Tailwind CSS 3
- Wagmi 2, viem 2, TanStack Query 5
- `hash-wasm` Argon2id + WebCrypto AES-256-GCM
- Vitest for frontend unit tests
- Hardhat 2 + ethers v6 for local contract tests

## Prerequisites

- **Node.js 22 or newer** (required by Hardhat's native EDR dependency). The repository pins `22.13.0` in `.node-version` and major version `22` in `.nvmrc`.
- npm
- A browser wallet such as MetaMask
- Some Base Sepolia ETH for gas and any optional stake; see the [Base network faucets](https://docs.base.org/tools/network-faucets)

With nvm installed, run `nvm use` in the project directory before installing dependencies.

## 1. Deploy the contract with Remix

The frontend needs a deployed contract address. The encrypted contract is not ABI-compatible with the earlier plaintext version, so redeploy it after pulling this branch.

1. Open [Remix IDE](https://remix.ethereum.org) and create a new file named `NewYearTimeCapsule.sol` under `contracts`.
2. Copy the entire contents of [`contracts/NewYearTimeCapsule.sol`](contracts/NewYearTimeCapsule.sol) into that file.
3. Open the **Solidity compiler** tab.
   - Select compiler version `0.8.20` or newer. `0.8.20` is what the Hardhat tests use.
   - Set **EVM Version** to `paris` if it is not already selected, and enable the optimizer if desired.
   - Click **Compile NewYearTimeCapsule.sol** and confirm there are no errors.
4. Make sure your wallet is on **Base Sepolia**. If the network is missing in MetaMask, add it with these details:

   | Field | Value |
   | --- | --- |
   | Network name | Base Sepolia |
   | RPC URL | `https://sepolia.base.org` |
   | Chain ID | `84532` |
   | Currency symbol | ETH |
   | Block explorer | `https://sepolia.basescan.org` |

5. Get Base Sepolia testnet ETH from the [Base network faucets](https://docs.base.org/tools/network-faucets) if your wallet is empty.
6. Open the **Deploy & Run Transactions** tab.
   - Set **Environment** to `Injected Provider - MetaMask`.
   - Confirm the connected network is Base Sepolia with chain ID `84532`.
   - Select the `NewYearTimeCapsule` contract.
   - Leave the value at `0`; the constructor takes no arguments.
   - Click **Deploy**, confirm the transaction in your wallet, and wait for it to confirm.
7. Copy the deployed contract address from the **Deployed Contracts** section in Remix or from the transaction on [BaseScan Sepolia](https://sepolia.basescan.org). The frontend also links to this explorer.

Optional: verify the contract on BaseScan using Remix's verification plugin or the explorer's verification flow. Verification is not required for the dApp to work.

## 2. Configure the frontend

Create a local environment file and set the address you copied from Remix:

```bash
cp .env.example .env
```

Edit `.env`:

```bash
VITE_CONTRACT_ADDRESS=0xYourDeployedContractAddress
VITE_BASE_SEPOLIA_RPC_URL=https://sepolia.base.org
```

- `VITE_CONTRACT_ADDRESS` is required. It must be a valid, non-zero address or the app shows a setup banner and disables capsule creation.
- `VITE_BASE_SEPOLIA_RPC_URL` is optional. Replace the public RPC if you hit rate limits or want to use your own Base Sepolia endpoint.
- Vite reads these variables at dev-server start and at build time. Restart the dev server, or rebuild, after changing `.env`.
- Never commit `.env`; it is already ignored by `.gitignore`.

## 3. Run locally

```bash
npm install
npm run dev
```

Open the URL Vite prints in the terminal, usually `http://localhost:5173`.

Typical flow:

1. Click **Connect Wallet** and choose MetaMask or Coinbase Wallet.
2. Approve the switch to Base Sepolia if prompted. If you reject it, use the network banner or form button to switch manually.
3. If your wallet is empty, use the **Test ETH** link in the header or create form to check your Base Sepolia balance, copy your address, and open a faucet before creating a capsule.
4. In **Create a capsule**, enter a name and message, create and confirm a passphrase (at least 12 characters), optionally click a quick stake amount, and either keep the default unlock date or click **Test 1-Minute Lock**.
5. Click **Encrypt & seal my capsule** and confirm the transaction. Encryption runs locally first; the wallet receives only the encrypted envelope. The default picker value is January 1, 2027 at `00:00:00` in your device's local timezone; the form displays both local and UTC previews.
6. Find the capsule in **My capsules**. While locked, the card counts down and can export an `.ics` unlock reminder. Once the unlock time passes, click **Open capsule** (and claim any stake) and confirm in your wallet.
7. After the open transaction confirms, enter the capsule passphrase in the card and click **Decrypt message**. The plaintext appears in your browser only. Use **Hide** to remove that plaintext from the card, or **Lock passphrases** to clear the remembered passphrase and all decrypted messages.
8. For a quick test, use **Test 1-Minute Lock** and keep the tab open. After about a minute, open the capsule on-chain and decrypt it with the passphrase remembered for this tab.

**My capsules** now sits directly below the create form so new capsules appear in the next section. The **Test ETH** panel and **Privacy & FAQ** follow as supporting sections.

If decryption fails, the passphrase does not match the capsule or the bound metadata changed. There is no recovery for a lost passphrase.

## Build for hosting

```bash
npm run build
npm run preview
```

The production site is written to `dist/`. Vite environment variables are embedded at build time, so set `VITE_CONTRACT_ADDRESS` and the optional RPC URL in the host's build environment before building. Because encryption uses WebAssembly, hosts must serve the generated assets without blocking WebAssembly compilation.

### Deploy to Vercel

The repository includes [`vercel.json`](vercel.json) with the Vite build settings, long-lived cache headers for hashed assets, security headers, and a Content-Security-Policy that allows WebAssembly (`'wasm-unsafe-eval'`) while keeping scripts self-hosted.

1. Push the repository to GitHub, then import it in Vercel as a Vite project. `vercel.json` provides the install, build, and output settings automatically.
2. Add environment variables in Vercel for Production and Preview:
   - `VITE_CONTRACT_ADDRESS`: the current encrypted `NewYearTimeCapsule` deployment on Base Sepolia.
   - `VITE_BASE_SEPOLIA_RPC_URL` (optional): a dedicated Base Sepolia RPC endpoint.
3. Deploy. After deployment, open the site and create a test capsule with **Test 1-Minute Lock** to verify the wallet connection, contract address, and WebAssembly encryption on the hosted domain.
4. Optional: connect a custom domain in Vercel. Social metadata and the 1200×630 preview image are in `index.html` and `public/og-image.png`; if a scraper requires absolute URLs, update the `og:image` and `twitter:image` tags to your final domain.

A GitHub Actions workflow at [`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs `npm ci` and `npm run check` on pushes and pull requests.

If a wallet popup or relay is blocked by your browser, verify the CSP in `vercel.json` still allows the connector you use; the injected MetaMask flow only needs the self-hosted app and Base Sepolia RPC.

## Contract reference

`NewYearTimeCapsule` is deployed with no constructor arguments and no owner.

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

Public limits:

- `MAX_NAME_BYTES = 320`
- `MAX_ENCRYPTED_MESSAGE_BYTES = 16_384`

| Function | Description |
| --- | --- |
| `createCapsule(string _name, bytes _encryptedMessage, uint256 _unlockTime) payable returns (uint256 capsuleId)` | Creates a capsule owned by `msg.sender`. `_name` must be non-empty and at most 320 UTF-8 bytes; `_encryptedMessage` must be non-empty and at most 16,384 bytes. `_unlockTime` is a Unix timestamp in seconds and must be strictly greater than the current block timestamp. Any sent ETH becomes the stake. Emits `CapsuleCreated`. |
| `openCapsule(uint256 _id)` | Callable only by the capsule creator, only at or after `unlockTime`, and only once. Marks the capsule opened, returns the full stake if any, and emits `CapsuleOpened`. It does not decrypt or reveal the message. |
| `getUserCapsules(address _user) view returns (Capsule[])` | Returns all capsules created by `_user` in creation order. |
| `getCapsule(uint256 _id) view returns (Capsule)` | Returns one capsule. Reverts with `CapsuleDoesNotExist` if it has never been created. |

- Capsule IDs start at `1` and increase globally by one per creation.
- Direct plain ETH transfers to the contract revert with `DirectDepositNotAllowed`; ETH enters only through `createCapsule`.
- Creation reverts with `EmptyName`, `NameTooLong`, `EmptyEncryptedMessage`, `EncryptedMessageTooLong`, or `UnlockTimeNotInFuture` for invalid input.
- Opening reverts with `CapsuleDoesNotExist`, `NotCapsuleCreator`, `CapsuleStillLocked`, `CapsuleAlreadyOpened`, or `StakeTransferFailed`.
- `openCapsule` updates state before sending ETH. If the stake transfer fails, the whole transaction reverts, including the opened flag.

Events:

```solidity
event CapsuleCreated(uint256 indexed id, address indexed creator, string name, uint256 unlockTime);
event CapsuleOpened(uint256 indexed id, address indexed creator, uint256 stakedAmount);
```

## Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server. |
| `npm run build` | Type-check and build the production frontend into `dist/`. |
| `npm run preview` | Serve the production build locally. |
| `npm run typecheck` | Run TypeScript with `--noEmit`. |
| `npm test` | Run the Vitest frontend tests. |
| `npm run compile:contract` | Compile the Solidity contract with Hardhat. |
| `npm run test:contract` | Run the Hardhat contract test suite on the local Hardhat network. |
| `npm run check` | Run typecheck, frontend tests, contract compile, contract tests, and the production build in sequence. |

## Testing

```bash
npm run check
```

- **Contract tests** cover deployment limits, capsule creation and exact ciphertext storage, empty/oversized payload validation, global ID increments, per-user isolation, creator-only opening, unlock-time boundaries, stake return, zero-stake opening, double-open protection, missing capsules, and rejection of direct ETH transfers.
- **Frontend tests** cover Argon2id + AES-GCM round trips, random encryption output, wrong-passphrase and tamper rejection, metadata binding (chain, contract, creator, name, unlock time), malformed and hostile envelopes, passphrase validation/strength, `.ics` reminder generation and escaping, UTC countdown math, local datetime conversion, the January 1, 2027 target, compact countdown formatting, ETH formatting, stake parsing, and form validation.
- Hardhat writes its cache and artifacts to `.hardhat/`; generated artifacts are ignored by git. The frontend does not require Hardhat to run or deploy.

## Project structure

```text
contracts/NewYearTimeCapsule.sol    Encrypted-payload smart contract
test/NewYearTimeCapsule.test.cjs    Hardhat contract tests
src/config/                         Chain constants, contract ABI/address, Wagmi config
src/context/                        Tab-memory passphrase and decrypted-message state
src/hooks/                          Wallet network guard, live clock, capsule query
src/lib/capsuleCrypto.ts            Argon2id + AES-256-GCM envelope encrypt/decrypt
src/lib/calendar.ts                 .ics unlock reminder export
src/lib/                            Time, formatting, validation, and error helpers
src/components/                     Form, dashboard, cards, faucet panel, privacy FAQ, wallet modal, hero
src/App.tsx                         Page composition
public/favicon.svg                  App icon
public/og-image.svg                 Social preview source at 1200×630
public/og-image.png                 Rasterized social preview used by metadata
index.html                          Title, description, Open Graph and Twitter metadata
vercel.json                         Vercel build, cache, security, and CSP headers
.github/workflows/ci.yml            GitHub Actions check workflow
.env.example                        Required and optional frontend variables
hardhat.config.cjs                  Local contract compile/test configuration
```

## Troubleshooting

- **"Contract not configured" banner:** `VITE_CONTRACT_ADDRESS` is missing, zero, or not a valid address. Set it in `.env` and restart `npm run dev`.
- **Old capsules fail to decrypt or the dashboard is empty:** the encrypted contract is a new deployment with a different ABI. Deploy the current contract, update `VITE_CONTRACT_ADDRESS`, and create new capsules.
- **"Could not decrypt this capsule":** the passphrase is wrong, or the capsule metadata no longer matches what was encrypted. Check for extra spaces or the wrong keyboard layout. There is no passphrase recovery.
- **"Insufficient Base Sepolia ETH" or the open transaction fails:** top up your wallet from a Base Sepolia faucet. Remember that the stake plus gas must be available when creating a capsule.
- **Wallet stays on another network:** the app asks to switch once after connecting. If you reject the prompt, use the network banner, the dashboard button, or the form's switch button.
- **Open/unlock button is disabled:** the unlock time has not passed according to your device clock, or the wallet is not connected to Base Sepolia. The contract enforces the final timestamp on-chain.
- **A new capsule does not appear immediately:** the dashboard refreshes automatically every 15 seconds and after confirmed transactions. You can also use the **Refresh** button.
- **A decrypted message disappeared:** messages are kept only in tab memory. Reloading, closing the tab, switching accounts, or clicking **Lock passphrases** clears them; decrypt again with the passphrase.
- **RPC errors or rate limits:** set `VITE_BASE_SEPOLIA_RPC_URL` to a dedicated Base Sepolia RPC endpoint and restart or rebuild.
- **Hardhat native module or EDR errors:** use Node.js 22 or newer, remove `node_modules`, and run `npm install` again.
