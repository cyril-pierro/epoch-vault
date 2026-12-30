# New Year Time Capsule

A decentralized time capsule dApp on **Base Sepolia**. Write a message to your future self, lock it until a date you choose, optionally attach testnet ETH as a commitment stake, and open it when the clock runs out. The full stake is returned to the capsule's creator in the same transaction that opens it.

The smart contract is Remix-ready, and the frontend is a React + Vite + Tailwind app using Wagmi and viem.

## Features

- **One-click wallet connection** with MetaMask (or any injected browser wallet) and Coinbase Wallet.
- **Automatic Base Sepolia switching** with a manual fallback banner if the wallet prompt is rejected.
- **Live countdown** to New Year's Day 2028 at `00:00:00 UTC`.
- **Capsule creation** with a name, message, local-time unlock picker, optional ETH stake, and a built-in **Test 1-Minute Lock**.
- **Capsule dashboard** showing every capsule owned by the connected wallet. Names remain visible while locked; locked message bodies are hidden in the interface with a live countdown.
- **Unlock & Claim Stake** action for capsules past their unlock time, with transaction confirmation states, BaseScan links, and readable wallet/contract errors.
- **No backend, no account, no owner.** Capsules are stored and enforced entirely by the contract.

## Privacy and safety

> **Locked messages are hidden in the interface only.** Everything passed to `createCapsule` is written to a public blockchain and remains publicly readable forever in transaction calldata and contract storage, even while the UI blurs or hides it. Do not store passwords, private keys, seed phrases, or any other sensitive information on-chain.

- The stake is a commitment mechanism, not a privacy or encryption mechanism.
- Only the capsule creator can open it, and the stake is sent back to that wallet. If the creator loses access to the wallet, the capsule and any stake remain locked permanently.
- The contract has no owner, no admin withdraw function, and no upgrade proxy.
- Base Sepolia is a testnet. Use testnet ETH only.

## Tech stack

- Solidity `^0.8.20`
- React 18, TypeScript, Vite 6, Tailwind CSS 3
- Wagmi 2, viem 2, TanStack Query 5
- Vitest for frontend helper tests
- Hardhat 2 + ethers v6 for local contract tests

## Prerequisites

- **Node.js 22 or newer** (required by Hardhat's native EDR dependency). The repository pins `22.13.0` in `.node-version` and major version `22` in `.nvmrc`.
- npm
- A browser wallet such as MetaMask
- Some Base Sepolia ETH for gas and any optional stake

With nvm installed, run `nvm use` in the project directory before installing dependencies.

## 1. Deploy the contract with Remix

The frontend needs a deployed contract address. You do not need a local deployment account or private key in this repository.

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
3. In **Create a capsule**, enter a name and message, optionally click a quick stake amount, and either keep the default unlock date or click **Test 1-Minute Lock**.
4. Click **Seal my capsule** and confirm the transaction. The default picker value is January 1, 2028 at `00:00:00` in your device's local timezone; the form displays both local and UTC previews.
5. Find the capsule in **My capsules**. While locked, the message is hidden and the card counts down. Once the unlock time passes, click **Unlock & Claim Stake** and confirm in your wallet. The message is revealed and any stake is returned in that transaction.

## Build for hosting

```bash
npm run build
npm run preview
```

The production site is written to `dist/`. Deploy that directory to any static host. Vite environment variables are embedded at build time, so set `VITE_CONTRACT_ADDRESS` and the optional RPC URL in the host's build environment before building.

## Contract reference

`NewYearTimeCapsule` is deployed with no constructor arguments and no owner.

```solidity
struct Capsule {
    uint256 id;
    address creator;
    string name;
    string message;
    uint256 unlockTime;
    uint256 stakedAmount;
    bool isOpened;
}
```

| Function | Description |
| --- | --- |
| `createCapsule(string _name, string _message, uint256 _unlockTime) payable returns (uint256 capsuleId)` | Creates a capsule owned by `msg.sender`. `_unlockTime` is a Unix timestamp in seconds and must be strictly greater than the current block timestamp. Any sent ETH becomes the stake. Emits `CapsuleCreated`. |
| `openCapsule(uint256 _id)` | Callable only by the capsule creator, only at or after `unlockTime`, and only once. Marks the capsule opened, returns the full stake if any, and emits `CapsuleOpened`. |
| `getUserCapsules(address _user) view returns (Capsule[])` | Returns all capsules created by `_user` in creation order. |
| `getCapsule(uint256 _id) view returns (Capsule)` | Returns one capsule. Reverts with `CapsuleDoesNotExist` if it has never been created. |

- Capsule IDs start at `1` and increase globally by one per creation.
- Direct plain ETH transfers to the contract revert with `DirectDepositNotAllowed`; ETH enters only through `createCapsule`.
- Creation reverts with `EmptyName`, `EmptyMessage`, or `UnlockTimeNotInFuture` for invalid input.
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
| `npm test` | Run the Vitest frontend helper tests. |
| `npm run compile:contract` | Compile the Solidity contract with Hardhat. |
| `npm run test:contract` | Run the Hardhat contract test suite on the local Hardhat network. |
| `npm run check` | Run typecheck, frontend tests, contract compile, contract tests, and the production build in sequence. |

## Testing

```bash
npm run check
```

- **Contract tests** cover deployment state, capsule creation and storage, input validation, per-user isolation, global ID increments, creator-only opening, unlock-time boundaries, stake return, zero-stake opening, double-open protection, missing capsules, and rejection of direct ETH transfers.
- **Frontend tests** cover UTC countdown math, local datetime conversion, the January 1, 2028 target, compact countdown formatting, ETH formatting, stake parsing, and form validation.
- Hardhat writes its cache and artifacts to `.hardhat/`; generated artifacts are ignored by git. The frontend does not require Hardhat to run or deploy.

## Project structure

```text
contracts/NewYearTimeCapsule.sol    Smart contract
test/NewYearTimeCapsule.test.cjs    Hardhat contract tests
src/config/                         Chain constants, contract ABI/address, Wagmi config
src/hooks/                          Wallet network guard, live clock, capsule query
src/lib/                            Time, formatting, validation, and error helpers
src/components/                     Form, dashboard, cards, wallet modal, hero, countdown
src/App.tsx                         Page composition
public/favicon.svg                  App icon
.env.example                        Required and optional frontend variables
hardhat.config.cjs                  Local contract compile/test configuration
```

## Troubleshooting

- **"Contract not configured" banner:** `VITE_CONTRACT_ADDRESS` is missing, zero, or not a valid address. Set it in `.env` and restart `npm run dev`.
- **Wallet stays on another network:** the app asks to switch once after connecting. If you reject the prompt, use the network banner, the dashboard button, or the form's switch button.
- **Unlock button is disabled:** the unlock time has not passed according to your device clock, or the wallet is not connected to Base Sepolia. The contract enforces the final timestamp on-chain.
- **A new capsule does not appear immediately:** the dashboard refreshes automatically every 15 seconds and after confirmed transactions. You can also use the **Refresh** button.
- **RPC errors or rate limits:** set `VITE_BASE_SEPOLIA_RPC_URL` to a dedicated Base Sepolia RPC endpoint and restart or rebuild.
- **Hardhat native module or EDR errors:** use Node.js 22 or newer, remove `node_modules`, and run `npm install` again.
