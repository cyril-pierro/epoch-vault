import {
  EthereumIcon,
  InfoIcon,
  LockIcon,
  PlusIcon,
  ShieldCheckIcon,
} from './Icons';

const PRIVACY_POINTS = [
  {
    title: 'Stays private',
    Icon: LockIcon,
    tone: 'border-fuchsia-300/20 bg-fuchsia-400/[0.08] text-fuchsia-100',
    body:
      'Your message plaintext and passphrase stay in this browser. The chain receives only the encrypted envelope.',
  },
  {
    title: 'Stays public',
    Icon: EthereumIcon,
    tone: 'border-amber-200/20 bg-amber-200/[0.07] text-amber-100',
    body:
      'Your wallet address, capsule name, unlock time, stake, open status, ciphertext, and transaction history are public on Base Sepolia.',
  },
  {
    title: 'Never collected',
    Icon: ShieldCheckIcon,
    tone: 'border-emerald-300/20 bg-emerald-400/[0.07] text-emerald-100',
    body:
      'No account, email, analytics, or backend. Decrypted messages and remembered passphrases live in tab memory only.',
  },
];

const FAQ_ITEMS = [
  {
    question: 'Can anyone read my capsule?',
    answer:
      'Only someone with the passphrase can decrypt the message. The ciphertext, capsule name, creator address, unlock time, stake, and open status are public on-chain. Anyone who obtains the passphrase can decrypt the ciphertext, so treat the passphrase as the only key.',
  },
  {
    question: 'What does the smart contract store?',
    answer:
      'Each capsule stores its ID, creator address, name, encrypted message bytes, unlock time, staked amount, and whether it has been opened. It never receives the plaintext or passphrase. Names are limited to 320 UTF-8 bytes and encrypted payloads to 16,384 bytes.',
  },
  {
    question: 'What happens if I lose my passphrase?',
    answer:
      'There is no recovery. The app and contract cannot decrypt the message without the passphrase. If the unlock time has passed, you can still open the capsule on-chain and recover any stake, but the message stays unreadable.',
  },
  {
    question: 'Is the capsule name encrypted?',
    answer:
      'No. The name is stored as plain text and shown on your dashboard card while the capsule is locked. Do not put secrets in the name. Encryption also binds the name, creator, contract, chain, and unlock time into the authenticated data, so changing any of them makes decryption fail.',
  },
  {
    question: 'How does the encryption work?',
    answer:
      'Your passphrase is stretched with Argon2id into a 256-bit key-encryption key. A random 256-bit data key encrypts the message with AES-256-GCM, then the passphrase-derived key wraps that data key. Fresh random salts and nonces are generated for every capsule, and the authenticated data binds the capsule metadata and chain details.',
  },
  {
    question: 'What happens to my passphrase and decrypted message?',
    answer:
      'After a successful create or decrypt, they are kept only in React memory for this tab. They are not written to localStorage, sessionStorage, cookies, URLs, logs, analytics, or the network. Switching accounts or chains, disconnecting, reloading, closing the tab, or clicking Lock passphrases clears them. A compromised browser or device is outside this protection.',
  },
  {
    question: 'Does opening the capsule on-chain decrypt it?',
    answer:
      'No. Opening on-chain marks the capsule opened and returns any stake to the creator. Decryption is a separate local step: enter the passphrase in the capsule card after it is opened. Calendar reminders contain only the capsule name and unlock time, never the message or passphrase.',
  },
  {
    question: 'Is this audited? Should I store sensitive secrets?',
    answer:
      'No. This is an unaudited testnet project. Base Sepolia may be reset or deprecated, and the encryption is implemented in the frontend. Do not store passwords, seed phrases, private keys, or anything you cannot afford to lose. Use testnet ETH only.',
  },
];

export function PrivacyFaqSection() {
  return (
    <section
      id="privacy"
      className="container-page scroll-mt-24 pb-20 sm:pb-24"
      aria-labelledby="privacy-heading"
    >
      <div className="max-w-2xl">
        <p className="eyebrow">Privacy &amp; FAQ</p>
        <h2
          id="privacy-heading"
          className="mt-2 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl"
        >
          Encrypted content, public metadata
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-400 sm:text-[15px]">
          A blockchain is a public ledger. This design keeps your message private with
          client-side encryption, while being honest about everything else that stays public.
        </p>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {PRIVACY_POINTS.map(({ title, Icon, tone, body }) => (
          <div
            key={title}
            className="flex flex-col rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-sm"
          >
            <span
              className={`flex h-10 w-10 items-center justify-center rounded-xl border ${tone}`}
            >
              <Icon className="h-4 w-4" />
            </span>
            <h3 className="mt-4 font-display text-lg font-semibold tracking-tight text-white">
              {title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">{body}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,0.65fr)_minmax(0,1.35fr)] lg:gap-12">
        <div>
          <p className="eyebrow text-amber-100/70">Good to know</p>
          <h3 className="mt-2 font-display text-2xl font-semibold tracking-tight text-white">
            Questions before you seal?
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            The passphrase is the only key to your message. There is no reset, no recovery
            email, and no custodian. Keep that in mind before storing something you might
            need later.
          </p>
          <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-amber-200/[0.16] bg-amber-200/[0.05] px-4 py-3.5">
            <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-200/85" />
            <p className="text-xs leading-relaxed text-amber-50/70">
              <span className="font-semibold text-amber-100/90">Testnet only:</span> Base
              Sepolia ETH has no real value, testnets can be reset, and this code has not been
              security-audited. Never store passwords, seed phrases, private keys, or
              irreplaceable secrets.
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          {FAQ_ITEMS.map((item) => (
            <details
              key={item.question}
              className="group rounded-2xl border border-white/[0.08] bg-white/[0.03] px-4 py-3.5 transition open:border-fuchsia-300/20 open:bg-white/[0.045] sm:px-5"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-sm font-semibold text-slate-100 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-300/80 [&::-webkit-details-marker]:hidden">
                <span>{item.question}</span>
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-white/[0.09] bg-white/[0.04] text-slate-400 transition duration-200 group-open:rotate-45 group-open:border-fuchsia-300/30 group-open:text-fuchsia-200">
                  <PlusIcon className="h-3.5 w-3.5" />
                </span>
              </summary>
              <p className="mt-3 border-t border-white/[0.06] pt-3 text-[13px] leading-relaxed text-slate-400">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
