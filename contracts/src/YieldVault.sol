// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {ERC4626} from "@openzeppelin/contracts/token/ERC20/extensions/ERC4626.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title Kosha Yield Vault
/// @notice ERC-4626 vault for dUSDT. The yield is simulated: the operator funds it.
contract YieldVault is ERC4626, AccessControl, Pausable, ReentrancyGuard {
    using Math for uint256;
    using SafeERC20 for IERC20;

    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");
    bytes32 public constant FEE_ROLE = keccak256("FEE_ROLE");
    bytes32 public constant YIELD_ROLE = keccak256("YIELD_ROLE");

    uint256 public constant MAX_FEE_BPS = 100;
    uint256 public constant UNLOCK_PERIOD = 24 hours;
    uint256 private constant BPS = 10_000;

    uint256 public feeBps = 10;
    address public feeRecipient;
    uint256 public unlockEndsAt;
    uint256 private _lockedAtStart;

    event YieldDistributed(address indexed from, uint256 amount, uint256 lockedYield, uint256 unlockEndsAt);
    event FeePaid(address indexed recipient, uint256 amount);
    event FeeUpdated(uint256 oldBps, uint256 newBps);
    event FeeRecipientUpdated(address indexed oldRecipient, address indexed newRecipient);

    error ZeroAddress();
    error ZeroAmount();
    error NoShares();
    error FeeTooHigh(uint256 bps, uint256 maxBps);
    error SlippageExceeded(uint256 received, uint256 minimum);

    constructor(IERC20 asset_, address admin, address feeRecipient_) ERC20("Kosha Vault Share", "KVS") ERC4626(asset_) {
        if (address(asset_) == address(0) || admin == address(0) || feeRecipient_ == address(0)) {
            revert ZeroAddress();
        }
        feeRecipient = feeRecipient_;
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(PAUSER_ROLE, admin);
        _grantRole(FEE_ROLE, admin);
        _grantRole(YIELD_ROLE, admin);
    }

    /// @notice Deposits assets and reverts if fewer than `minShares` are minted.
    function depositWithMinShares(uint256 assets, address receiver, uint256 minShares)
        external
        returns (uint256 shares)
    {
        shares = deposit(assets, receiver);
        if (shares < minShares) revert SlippageExceeded(shares, minShares);
    }

    /// @notice Redeems shares and reverts if fewer than `minAssets` are paid out after the fee.
    function redeemWithMinAssets(uint256 shares, address receiver, address owner, uint256 minAssets)
        external
        returns (uint256 assets)
    {
        assets = redeem(shares, receiver, owner);
        if (assets < minAssets) revert SlippageExceeded(assets, minAssets);
    }

    /// @notice Adds yield that unlocks over 24 hours. Yield still locked is merged and the clock restarts.
    function distributeYield(uint256 amount) external onlyRole(YIELD_ROLE) nonReentrant {
        if (amount == 0) revert ZeroAmount();
        if (totalSupply() == 0) revert NoShares();

        uint256 locked = lockedYield() + amount;
        _lockedAtStart = locked;
        unlockEndsAt = block.timestamp + UNLOCK_PERIOD;

        IERC20(asset()).safeTransferFrom(msg.sender, address(this), amount);
        emit YieldDistributed(msg.sender, amount, locked, unlockEndsAt);
    }

    /// @notice Sets the withdrawal fee in basis points, up to 1%.
    function setFee(uint256 newBps) external onlyRole(FEE_ROLE) {
        if (newBps > MAX_FEE_BPS) revert FeeTooHigh(newBps, MAX_FEE_BPS);
        emit FeeUpdated(feeBps, newBps);
        feeBps = newBps;
    }

    /// @notice Sets the address that receives withdrawal fees.
    function setFeeRecipient(address newRecipient) external onlyRole(FEE_ROLE) {
        if (newRecipient == address(0)) revert ZeroAddress();
        emit FeeRecipientUpdated(feeRecipient, newRecipient);
        feeRecipient = newRecipient;
    }

    /// @notice Stops deposits and mints. Withdrawals keep working.
    function pause() external onlyRole(PAUSER_ROLE) {
        _pause();
    }

    /// @notice Allows deposits and mints again.
    function unpause() external onlyRole(PAUSER_ROLE) {
        _unpause();
    }

    /// @notice Yield already in the vault that does not count towards the share price yet.
    function lockedYield() public view returns (uint256) {
        if (block.timestamp >= unlockEndsAt) return 0;
        return _lockedAtStart.mulDiv(unlockEndsAt - block.timestamp, UNLOCK_PERIOD, Math.Rounding.Ceil);
    }

    /// @inheritdoc ERC4626
    function totalAssets() public view override returns (uint256) {
        return super.totalAssets() - lockedYield();
    }

    /// @inheritdoc ERC4626
    function maxDeposit(address receiver) public view override returns (uint256) {
        return paused() ? 0 : super.maxDeposit(receiver);
    }

    /// @inheritdoc ERC4626
    function maxMint(address receiver) public view override returns (uint256) {
        return paused() ? 0 : super.maxMint(receiver);
    }

    /// @inheritdoc ERC4626
    function previewWithdraw(uint256 assets) public view override returns (uint256) {
        return super.previewWithdraw(assets + _feeOnNet(assets));
    }

    /// @inheritdoc ERC4626
    function previewRedeem(uint256 shares) public view override returns (uint256) {
        uint256 gross = super.previewRedeem(shares);
        return gross - gross.mulDiv(feeBps, BPS, Math.Rounding.Ceil);
    }

    function _deposit(address caller, address receiver, uint256 assets, uint256 shares)
        internal
        override
        whenNotPaused
        nonReentrant
    {
        super._deposit(caller, receiver, assets, shares);
    }

    function _withdraw(address caller, address receiver, address owner, uint256 assets, uint256 shares)
        internal
        override
        nonReentrant
    {
        super._withdraw(caller, receiver, owner, assets, shares);

        uint256 fee = _feeOnNet(assets);
        if (fee > 0) {
            IERC20(asset()).safeTransfer(feeRecipient, fee);
            emit FeePaid(feeRecipient, fee);
        }
    }

    function _feeOnNet(uint256 assets) private view returns (uint256) {
        return assets.mulDiv(feeBps, BPS - feeBps, Math.Rounding.Ceil);
    }

    function _decimalsOffset() internal pure override returns (uint8) {
        return 6;
    }
}
