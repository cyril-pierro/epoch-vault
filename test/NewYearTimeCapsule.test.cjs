const assert = require('node:assert/strict');
const { ethers } = require('hardhat');

const ONE_ETH = ethers.parseEther('1');
const MAX_NAME_BYTES = 320;
const MAX_ENCRYPTED_MESSAGE_BYTES = 16_384;

function encrypted(label) {
  return ethers.hexlify(ethers.toUtf8Bytes(label));
}

async function deployFixture() {
  const [creator, other, stranger] = await ethers.getSigners();
  const Factory = await ethers.getContractFactory('NewYearTimeCapsule');
  const contract = await Factory.deploy();
  await contract.waitForDeployment();

  return { contract, creator, other, stranger };
}

async function latestTimestamp() {
  const block = await ethers.provider.getBlock('latest');
  return Number(block.timestamp);
}

async function increaseTime(seconds) {
  await ethers.provider.send('evm_increaseTime', [seconds]);
  await ethers.provider.send('evm_mine', []);
}

function findEvent(contract, receipt, eventName) {
  for (const log of receipt.logs) {
    try {
      const parsed = contract.interface.parseLog(log);
      if (parsed && parsed.name === eventName) return parsed;
    } catch {
      // Ignore logs emitted by other contracts.
    }
  }
  return null;
}

async function expectRevert(promise, expectedName) {
  try {
    await promise;
    assert.fail(`Expected call to revert with ${expectedName}`);
  } catch (error) {
    if (error.code === 'ERR_ASSERTION') throw error;

    // Hardhat + ethers v6 expose decoded custom errors on `error.revert`.
    const actualName = error.revert?.name;
    const message = `${error.shortMessage ?? ''} ${error.message ?? ''}`;
    assert.ok(
      actualName === expectedName || message.includes(expectedName),
      `Expected revert "${expectedName}", received "${actualName ?? 'unknown'}" (${message.trim()})`,
    );
  }
}

describe('NewYearTimeCapsule', function () {
  it('deploys with no initial capsules or balance and exposes payload limits', async function () {
    const { contract, creator } = await deployFixture();

    assert.equal(await ethers.provider.getBalance(await contract.getAddress()), 0n);
    assert.equal((await contract.getUserCapsules(creator.address)).length, 0);
    assert.equal(await contract.MAX_NAME_BYTES(), BigInt(MAX_NAME_BYTES));
    assert.equal(await contract.MAX_ENCRYPTED_MESSAGE_BYTES(), BigInt(MAX_ENCRYPTED_MESSAGE_BYTES));
  });

  it('creates a capsule, stores ciphertext exactly, tracks the owner, and emits CapsuleCreated', async function () {
    const { contract, creator } = await deployFixture();
    const unlockTime = (await latestTimestamp()) + 3600;
    const stake = ethers.parseEther('0.25');
    const ciphertext = encrypted('Ship the thing.');

    const tx = await contract
      .connect(creator)
      .createCapsule('My 2027 Career Goals', ciphertext, unlockTime, { value: stake });
    const receipt = await tx.wait();

    const event = findEvent(contract, receipt, 'CapsuleCreated');
    assert.ok(event, 'CapsuleCreated event was not emitted');
    assert.equal(event.args.id, 1n);
    assert.equal(event.args.creator, creator.address);
    assert.equal(event.args.name, 'My 2027 Career Goals');
    assert.equal(event.args.unlockTime, BigInt(unlockTime));

    const capsule = await contract.getCapsule(1);
    assert.equal(capsule.id, 1n);
    assert.equal(capsule.creator, creator.address);
    assert.equal(capsule.name, 'My 2027 Career Goals');
    assert.equal(capsule.encryptedMessage, ciphertext);
    assert.equal(capsule.unlockTime, BigInt(unlockTime));
    assert.equal(capsule.stakedAmount, stake);
    assert.equal(capsule.isOpened, false);

    const capsules = await contract.getUserCapsules(creator.address);
    assert.equal(capsules.length, 1);
    assert.equal(capsules[0].id, 1n);
    assert.equal(capsules[0].encryptedMessage, ciphertext);
    assert.equal(await ethers.provider.getBalance(await contract.getAddress()), stake);
  });

  it('rejects empty names, oversized names, empty ciphertext, oversized ciphertext, and non-future unlock times', async function () {
    const { contract, creator } = await deployFixture();
    const now = await latestTimestamp();
    const validCiphertext = encrypted('A message');

    await expectRevert(
      contract.connect(creator).createCapsule('', validCiphertext, now + 100),
      'EmptyName',
    );
    await expectRevert(
      contract.connect(creator).createCapsule('a'.repeat(MAX_NAME_BYTES + 1), validCiphertext, now + 100),
      'NameTooLong',
    );
    await expectRevert(
      contract.connect(creator).createCapsule('A name', '0x', now + 100),
      'EmptyEncryptedMessage',
    );
    await expectRevert(
      contract
        .connect(creator)
        .createCapsule('A name', `0x${'ab'.repeat(MAX_ENCRYPTED_MESSAGE_BYTES + 1)}`, now + 100),
      'EncryptedMessageTooLong',
    );
    await expectRevert(
      contract.connect(creator).createCapsule('A name', validCiphertext, now),
      'UnlockTimeNotInFuture',
    );
    await expectRevert(
      contract.connect(creator).createCapsule('A name', validCiphertext, now - 1),
      'UnlockTimeNotInFuture',
    );
  });

  it('accepts payloads exactly at the configured name and ciphertext limits', async function () {
    const { contract, creator } = await deployFixture();
    const unlockTime = (await latestTimestamp()) + 100;
    const name = 'a'.repeat(MAX_NAME_BYTES);
    const ciphertext = `0x${'ab'.repeat(MAX_ENCRYPTED_MESSAGE_BYTES)}`;

    await contract.connect(creator).createCapsule(name, ciphertext, unlockTime);

    const capsule = await contract.getCapsule(1);
    assert.equal(Buffer.from(capsule.name).length, MAX_NAME_BYTES);
    assert.equal(ethers.getBytes(capsule.encryptedMessage).length, MAX_ENCRYPTED_MESSAGE_BYTES);
  });

  it('increments IDs globally and isolates capsules per user', async function () {
    const { contract, creator, other } = await deployFixture();
    const unlockTime = (await latestTimestamp()) + 3600;

    await contract.connect(creator).createCapsule('Creator one', encrypted('First'), unlockTime);
    await contract.connect(other).createCapsule('Other one', encrypted('Second'), unlockTime);
    await contract.connect(creator).createCapsule('Creator two', encrypted('Third'), unlockTime);

    const creatorCapsules = await contract.getUserCapsules(creator.address);
    const otherCapsules = await contract.getUserCapsules(other.address);

    assert.deepEqual(
      creatorCapsules.map((capsule) => capsule.id),
      [1n, 3n],
    );
    assert.deepEqual(
      otherCapsules.map((capsule) => capsule.id),
      [2n],
    );
    assert.equal((await contract.getCapsule(1)).encryptedMessage, encrypted('First'));
    assert.equal((await contract.getCapsule(2)).encryptedMessage, encrypted('Second'));
    assert.equal((await contract.getCapsule(3)).encryptedMessage, encrypted('Third'));
    assert.equal((await contract.getCapsule(2)).name, 'Other one');
  });

  it('reverts getCapsule and openCapsule for unknown IDs', async function () {
    const { contract, creator } = await deployFixture();

    await expectRevert(contract.getCapsule(99), 'CapsuleDoesNotExist');
    await expectRevert(contract.connect(creator).openCapsule(99), 'CapsuleDoesNotExist');
  });

  it('only lets the creator open, only after unlock time, and only once', async function () {
    const { contract, creator, other } = await deployFixture();
    const unlockTime = (await latestTimestamp()) + 3600;

    await contract
      .connect(creator)
      .createCapsule('Roadmap', encrypted('Secret'), unlockTime, {
        value: ethers.parseEther('0.5'),
      });

    await expectRevert(contract.connect(creator).openCapsule(1), 'CapsuleStillLocked');

    await increaseTime(3601);

    await expectRevert(contract.connect(other).openCapsule(1), 'NotCapsuleCreator');

    await contract.connect(creator).openCapsule(1);
    await expectRevert(contract.connect(creator).openCapsule(1), 'CapsuleAlreadyOpened');
    assert.equal((await contract.getCapsule(1)).isOpened, true);
  });

  it('can be opened in the block whose timestamp equals the unlock time', async function () {
    const { contract, creator } = await deployFixture();
    const unlockTime = (await latestTimestamp()) + 120;

    await contract.connect(creator).createCapsule('Boundary', encrypted('Right on time'), unlockTime);
    await ethers.provider.send('evm_setNextBlockTimestamp', [unlockTime]);

    await contract.connect(creator).openCapsule(1);
    assert.equal((await contract.getCapsule(1)).isOpened, true);
  });

  it('returns the exact stake to the creator and emits CapsuleOpened', async function () {
    const { contract, creator } = await deployFixture();
    const unlockTime = (await latestTimestamp()) + 60;
    const stake = ethers.parseEther('1.25');
    const ciphertext = encrypted('Back to you');

    await contract.connect(creator).createCapsule('Stake test', ciphertext, unlockTime, {
      value: stake,
    });
    await increaseTime(61);

    const balanceBefore = await ethers.provider.getBalance(creator.address);
    const tx = await contract.connect(creator).openCapsule(1);
    const receipt = await tx.wait();
    const balanceAfter = await ethers.provider.getBalance(creator.address);
    const gasCost = receipt.gasUsed * receipt.gasPrice;

    assert.equal(balanceAfter - balanceBefore + gasCost, stake);
    assert.equal(await ethers.provider.getBalance(await contract.getAddress()), 0n);

    const event = findEvent(contract, receipt, 'CapsuleOpened');
    assert.ok(event, 'CapsuleOpened event was not emitted');
    assert.equal(event.args.id, 1n);
    assert.equal(event.args.creator, creator.address);
    assert.equal(event.args.stakedAmount, stake);

    const capsule = await contract.getCapsule(1);
    assert.equal(capsule.isOpened, true);
    assert.equal(capsule.stakedAmount, stake);
    assert.equal(capsule.encryptedMessage, ciphertext);
  });

  it('allows opening a capsule with zero stake', async function () {
    const { contract, creator } = await deployFixture();
    const unlockTime = (await latestTimestamp()) + 60;

    await contract.connect(creator).createCapsule('No stake', encrypted('Just words'), unlockTime);
    await increaseTime(61);

    await contract.connect(creator).openCapsule(1);
    assert.equal((await contract.getCapsule(1)).isOpened, true);
  });

  it('rejects direct ETH transfers', async function () {
    const { contract, creator } = await deployFixture();
    const address = await contract.getAddress();

    await expectRevert(
      creator.sendTransaction({ to: address, value: ONE_ETH }),
      'DirectDepositNotAllowed',
    );
  });
});
