// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title NewYearTimeCapsule
/// @author New Year Time Capsule
/// @notice Lets anyone seal a named message on-chain with an optional ETH stake.
///         The creator (and only the creator) can open the capsule once its unlock
///         time has passed, at which point the stake is returned in the same transaction.
/// @dev Designed for Base Sepolia (Chain ID 84532) and Remix IDE. No constructor
///      arguments, no owner, and no upgrade proxy: the deployment is fully trustless.
///
///      Remix quick start:
///      1. Create `NewYearTimeCapsule.sol` in Remix and paste this file.
///      2. Compiler tab: choose Solidity 0.8.20+ (EVM version `paris` or `shanghai`).
///      3. Deploy & Run tab: select "Injected Provider - MetaMask", pick Base Sepolia,
///         deploy with value 0, then copy the deployed address into the frontend `.env`.
///
///      Privacy note: all data written to a public blockchain is public. The frontend
///      hides locked messages, but the plaintext is still visible to anyone reading
///      contract storage or transaction calldata. Do not store passwords or secrets.
contract NewYearTimeCapsule {
    struct Capsule {
        uint256 id;
        address creator;
        string name;
        string message;
        uint256 unlockTime;
        uint256 stakedAmount;
        bool isOpened;
    }

    /// @dev Next capsule ID to hand out. IDs start at 1 so 0 can be treated as "missing".
    uint256 private _nextCapsuleId = 1;

    /// @dev Capsule storage keyed by ID.
    mapping(uint256 => Capsule) private _capsules;

    /// @dev Ordered list of capsule IDs owned by each creator.
    mapping(address => uint256[]) private _userCapsuleIds;

    /// @notice Emitted when a new capsule is sealed.
    event CapsuleCreated(
        uint256 indexed id,
        address indexed creator,
        string name,
        uint256 unlockTime
    );

    /// @notice Emitted when a capsule is opened and its stake is returned.
    event CapsuleOpened(
        uint256 indexed id,
        address indexed creator,
        uint256 stakedAmount
    );

    error EmptyName();
    error EmptyMessage();
    error UnlockTimeNotInFuture(uint256 unlockTime, uint256 currentTime);
    error CapsuleDoesNotExist(uint256 id);
    error NotCapsuleCreator(uint256 id, address caller);
    error CapsuleStillLocked(uint256 id, uint256 unlockTime);
    error CapsuleAlreadyOpened(uint256 id);
    error StakeTransferFailed(address recipient, uint256 amount);
    error DirectDepositNotAllowed();

    /// @notice Seal a new time capsule with an optional ETH stake.
    /// @param _name Human-readable capsule name, visible in the dashboard while locked.
    /// @param _message Message to reveal after the capsule is opened.
    /// @param _unlockTime Unix timestamp (seconds) at which the capsule becomes openable.
    /// @return capsuleId The newly assigned capsule ID.
    function createCapsule(
        string calldata _name,
        string calldata _message,
        uint256 _unlockTime
    ) external payable returns (uint256 capsuleId) {
        if (bytes(_name).length == 0) revert EmptyName();
        if (bytes(_message).length == 0) revert EmptyMessage();
        if (_unlockTime <= block.timestamp) {
            revert UnlockTimeNotInFuture(_unlockTime, block.timestamp);
        }

        capsuleId = _nextCapsuleId++;

        _capsules[capsuleId] = Capsule({
            id: capsuleId,
            creator: msg.sender,
            name: _name,
            message: _message,
            unlockTime: _unlockTime,
            stakedAmount: msg.value,
            isOpened: false
        });

        _userCapsuleIds[msg.sender].push(capsuleId);

        emit CapsuleCreated(capsuleId, msg.sender, _name, _unlockTime);
    }

    /// @notice Open a capsule after its unlock time and claim the attached stake.
    /// @dev Follows checks-effects-interactions: `isOpened` is set before the external
    ///      call, so a re-entrant call cannot open the same capsule twice. If the ETH
    ///      transfer fails, the whole transaction (including `isOpened`) is reverted.
    /// @param _id The capsule ID to open.
    function openCapsule(uint256 _id) external {
        Capsule storage capsule = _capsules[_id];

        if (capsule.creator == address(0)) revert CapsuleDoesNotExist(_id);
        if (msg.sender != capsule.creator) revert NotCapsuleCreator(_id, msg.sender);
        if (block.timestamp < capsule.unlockTime) {
            revert CapsuleStillLocked(_id, capsule.unlockTime);
        }
        if (capsule.isOpened) revert CapsuleAlreadyOpened(_id);

        capsule.isOpened = true;

        uint256 stake = capsule.stakedAmount;
        if (stake > 0) {
            (bool success, ) = payable(msg.sender).call{value: stake}("");
            if (!success) revert StakeTransferFailed(msg.sender, stake);
        }

        emit CapsuleOpened(_id, msg.sender, stake);
    }

    /// @notice Return every capsule created by `_user`, in creation order.
    /// @param _user Wallet address whose capsules should be fetched.
    function getUserCapsules(address _user) external view returns (Capsule[] memory) {
        uint256[] storage ids = _userCapsuleIds[_user];
        uint256 count = ids.length;

        Capsule[] memory userCapsules = new Capsule[](count);
        for (uint256 i = 0; i < count; ++i) {
            userCapsules[i] = _capsules[ids[i]];
        }

        return userCapsules;
    }

    /// @notice Return a single capsule by ID. Reverts if it does not exist.
    /// @param _id The capsule ID to fetch.
    function getCapsule(uint256 _id) external view returns (Capsule memory) {
        Capsule memory capsule = _capsules[_id];
        if (capsule.creator == address(0)) revert CapsuleDoesNotExist(_id);
        return capsule;
    }

    /// @dev The contract only accepts ETH through `createCapsule`. Reject accidental
    ///      plain transfers so funds cannot become stranded without an owning capsule.
    receive() external payable {
        revert DirectDepositNotAllowed();
    }
}
