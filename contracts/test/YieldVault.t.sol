// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IAccessControl} from "@openzeppelin/contracts/access/IAccessControl.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {ERC4626} from "@openzeppelin/contracts/token/ERC20/extensions/ERC4626.sol";
import {IERC4626} from "@openzeppelin/contracts/interfaces/IERC4626.sol";
import {IERC20Errors} from "@openzeppelin/contracts/interfaces/draft-IERC6093.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {Test} from "forge-std/Test.sol";
import {DemoUSDT} from "../src/DemoUSDT.sol";
import {YieldVault} from "../src/YieldVault.sol";

contract YieldVaultTest is Test {
    uint256 constant SHARE = 1e24;

    DemoUSDT token;
    YieldVault vault;
    address admin = makeAddr("admin");
    address treasury = makeAddr("treasury");
    address asha = makeAddr("asha");
    address ravi = makeAddr("ravi");

    function setUp() public {
        token = new DemoUSDT();
        vault = new YieldVault(IERC20(address(token)), admin, treasury);

        address[3] memory users = [admin, asha, ravi];
        for (uint256 i = 0; i < users.length; i++) {
            token.transfer(users[i], 10_000e18);
            vm.prank(users[i]);
            token.approve(address(vault), type(uint256).max);
        }
    }

    function _deposit(address user, uint256 assets) internal returns (uint256) {
        vm.prank(user);
        return vault.deposit(assets, user);
    }

    function _distribute(uint256 amount) internal {
        vm.prank(admin);
        vault.distributeYield(amount);
    }

    function _setFee(uint256 bps) internal {
        vm.prank(admin);
        vault.setFee(bps);
    }

    function _pause() internal {
        vm.prank(admin);
        vault.pause();
    }

    function _expectMissingRole(bytes32 role) internal {
        vm.expectRevert(abi.encodeWithSelector(IAccessControl.AccessControlUnauthorizedAccount.selector, asha, role));
        vm.prank(asha);
    }

    // Deployment

    function test_DeployState() public view {
        assertEq(vault.asset(), address(token));
        assertEq(vault.name(), "Kosha Vault Share");
        assertEq(vault.symbol(), "KVS");
        assertEq(vault.decimals(), 24);
        assertEq(vault.feeBps(), 10);
        assertEq(vault.MAX_FEE_BPS(), 100);
        assertEq(vault.feeRecipient(), treasury);
        assertTrue(vault.hasRole(vault.DEFAULT_ADMIN_ROLE(), admin));
        assertTrue(vault.hasRole(vault.PAUSER_ROLE(), admin));
        assertTrue(vault.hasRole(vault.FEE_ROLE(), admin));
        assertTrue(vault.hasRole(vault.YIELD_ROLE(), admin));
        assertFalse(vault.hasRole(vault.DEFAULT_ADMIN_ROLE(), address(this)));
    }

    function test_RevertWhen_DeployedWithZeroAddress() public {
        vm.expectRevert(YieldVault.ZeroAddress.selector);
        new YieldVault(IERC20(address(0)), admin, treasury);
        vm.expectRevert(YieldVault.ZeroAddress.selector);
        new YieldVault(IERC20(address(token)), address(0), treasury);
        vm.expectRevert(YieldVault.ZeroAddress.selector);
        new YieldVault(IERC20(address(token)), admin, address(0));
    }

    // Deposit and mint

    function test_Deposit() public {
        uint256 preview = vault.previewDeposit(100e18);

        vm.expectEmit(address(vault));
        emit IERC4626.Deposit(asha, asha, 100e18, 100 * SHARE);
        uint256 shares = _deposit(asha, 100e18);

        assertEq(shares, 100 * SHARE);
        assertEq(shares, preview);
        assertEq(vault.balanceOf(asha), shares);
        assertEq(vault.totalAssets(), 100e18);
        assertEq(token.balanceOf(asha), 9_900e18);
    }

    function test_DepositForSomeoneElse() public {
        vm.prank(asha);
        vault.deposit(100e18, ravi);

        assertEq(vault.balanceOf(ravi), 100 * SHARE);
        assertEq(vault.balanceOf(asha), 0);
    }

    function test_Mint() public {
        uint256 preview = vault.previewMint(50 * SHARE);
        vm.prank(asha);
        uint256 assets = vault.mint(50 * SHARE, asha);

        assertEq(assets, 50e18);
        assertEq(assets, preview);
        assertEq(vault.balanceOf(asha), 50 * SHARE);
    }

    function test_DepositWithMinShares() public {
        vm.prank(asha);
        uint256 shares = vault.depositWithMinShares(100e18, asha, 100 * SHARE);
        assertEq(shares, 100 * SHARE);
    }

    function test_RevertWhen_DepositGivesTooFewShares() public {
        uint256 minShares = 100 * SHARE + 1;
        vm.expectRevert(abi.encodeWithSelector(YieldVault.SlippageExceeded.selector, 100 * SHARE, minShares));
        vm.prank(asha);
        vault.depositWithMinShares(100e18, asha, minShares);
    }

    // Withdraw and redeem

    function test_WithdrawPaysExactAssetsAndFee() public {
        _deposit(asha, 200e18);
        uint256 preview = vault.previewWithdraw(99.9e18);

        vm.expectEmit(address(vault));
        emit IERC4626.Withdraw(asha, asha, asha, 99.9e18, 100 * SHARE);
        vm.expectEmit(address(vault));
        emit YieldVault.FeePaid(treasury, 0.1e18);
        vm.prank(asha);
        uint256 shares = vault.withdraw(99.9e18, asha, asha);

        assertEq(shares, 100 * SHARE);
        assertEq(shares, preview);
        assertEq(token.balanceOf(asha), 9_899.9e18);
        assertEq(token.balanceOf(treasury), 0.1e18);
        assertEq(vault.totalAssets(), 100e18);
    }

    function test_RedeemPaysPreviewAndFee() public {
        _deposit(asha, 100e18);
        uint256 preview = vault.previewRedeem(100 * SHARE);

        vm.expectEmit(address(vault));
        emit IERC4626.Withdraw(asha, ravi, asha, 99.9e18, 100 * SHARE);
        vm.prank(asha);
        uint256 assets = vault.redeem(100 * SHARE, ravi, asha);

        assertEq(assets, 99.9e18);
        assertEq(assets, preview);
        assertEq(token.balanceOf(ravi), 10_099.9e18);
        assertEq(token.balanceOf(treasury), 0.1e18);
        assertEq(vault.totalSupply(), 0);
    }

    function test_MaxWithdrawIsNetOfFeeAndUsable() public {
        _deposit(asha, 100e18);
        uint256 max = vault.maxWithdraw(asha);
        assertEq(max, 99.9e18);

        vm.prank(asha);
        vault.withdraw(max, asha, asha);
        assertEq(vault.balanceOf(asha), 0);
    }

    function test_RevertWhen_WithdrawAboveMax() public {
        _deposit(asha, 100e18);
        uint256 max = vault.maxWithdraw(asha);

        vm.expectRevert(abi.encodeWithSelector(ERC4626.ERC4626ExceededMaxWithdraw.selector, asha, max + 1, max));
        vm.prank(asha);
        vault.withdraw(max + 1, asha, asha);
    }

    function test_FeeRoundsAgainstTheUser() public {
        _deposit(asha, 100e18);

        vm.prank(asha);
        vault.withdraw(1, asha, asha);
        assertEq(token.balanceOf(treasury), 1);

        vm.prank(asha);
        assertEq(vault.redeem(1e6, asha, asha), 0);
    }

    function test_RedeemWithAllowance() public {
        _deposit(asha, 100e18);
        vm.prank(asha);
        vault.approve(ravi, 40 * SHARE);

        vm.prank(ravi);
        vault.redeem(40 * SHARE, ravi, asha);

        assertEq(vault.balanceOf(asha), 60 * SHARE);
        assertEq(vault.allowance(asha, ravi), 0);
    }

    function test_RevertWhen_RedeemWithoutAllowance() public {
        _deposit(asha, 100e18);

        vm.expectRevert(abi.encodeWithSelector(IERC20Errors.ERC20InsufficientAllowance.selector, ravi, 0, SHARE));
        vm.prank(ravi);
        vault.redeem(SHARE, ravi, asha);
    }

    function test_RedeemWithMinAssets() public {
        _deposit(asha, 100e18);
        vm.prank(asha);
        assertEq(vault.redeemWithMinAssets(100 * SHARE, asha, asha, 99.9e18), 99.9e18);
    }

    function test_RevertWhen_RedeemGivesTooFewAssets() public {
        _deposit(asha, 100e18);
        _setFee(100);

        vm.expectRevert(abi.encodeWithSelector(YieldVault.SlippageExceeded.selector, 99e18, 99.9e18));
        vm.prank(asha);
        vault.redeemWithMinAssets(100 * SHARE, asha, asha, 99.9e18);
    }

    // Yield

    function test_AshaAndRaviStory() public {
        _setFee(0);
        _deposit(asha, 100e18);
        _distribute(10e18);
        skip(24 hours);

        assertApproxEqAbs(vault.convertToAssets(SHARE), 1.1e18, 1);
        assertApproxEqAbs(_deposit(ravi, 110e18), 100 * SHARE, 1e6);

        vm.prank(asha);
        assertApproxEqAbs(vault.redeem(100 * SHARE, asha, asha), 110e18, 2);
        assertApproxEqAbs(vault.maxWithdraw(ravi), 110e18, 2);
    }

    function test_YieldUnlocksLinearly() public {
        _deposit(asha, 100e18);

        vm.expectEmit(address(vault));
        emit YieldVault.YieldDistributed(admin, 10e18, 10e18, block.timestamp + 24 hours);
        _distribute(10e18);

        assertEq(token.balanceOf(address(vault)), 110e18);
        assertEq(vault.lockedYield(), 10e18);
        assertEq(vault.totalAssets(), 100e18);

        skip(6 hours);
        assertEq(vault.totalAssets(), 102.5e18);
        skip(6 hours);
        assertEq(vault.totalAssets(), 105e18);
        skip(12 hours);
        assertEq(vault.lockedYield(), 0);
        assertEq(vault.totalAssets(), 110e18);
        skip(365 days);
        assertEq(vault.totalAssets(), 110e18);
    }

    function test_LockedYieldRoundsUp() public {
        _deposit(asha, 100e18);
        _distribute(1);
        skip(24 hours - 1);
        assertEq(vault.lockedYield(), 1);
        assertEq(vault.totalAssets(), 100e18);
    }

    function test_NewYieldJoinsOldLockedYieldAndRestartsTheClock() public {
        _deposit(asha, 100e18);
        _distribute(10e18);
        skip(12 hours);

        _distribute(20e18);
        assertEq(vault.lockedYield(), 25e18);
        assertEq(vault.totalAssets(), 105e18);
        assertEq(vault.unlockEndsAt(), block.timestamp + 24 hours);

        skip(12 hours);
        assertEq(vault.totalAssets(), 117.5e18);
        skip(12 hours);
        assertEq(vault.totalAssets(), 130e18);
    }

    function test_NewYieldAfterFullUnlock() public {
        _deposit(asha, 100e18);
        _distribute(10e18);
        skip(48 hours);

        _distribute(5e18);
        assertEq(vault.lockedYield(), 5e18);
        assertEq(vault.totalAssets(), 110e18);
    }

    function test_LastUserLeavingEarlyDoesNotHurtTheNextOne() public {
        _setFee(0);
        _deposit(asha, 100e18);
        _distribute(10e18);
        skip(12 hours);
        vm.prank(asha);
        vault.redeem(100 * SHARE, asha, asha);
        skip(12 hours);

        _deposit(ravi, 100e18);
        assertApproxEqAbs(vault.maxWithdraw(ravi), 100e18, 0.00001e18);
    }

    function test_RevertWhen_YieldWithoutShares() public {
        vm.expectRevert(YieldVault.NoShares.selector);
        _distribute(10e18);
    }

    function test_RevertWhen_YieldIsZero() public {
        _deposit(asha, 100e18);
        vm.expectRevert(YieldVault.ZeroAmount.selector);
        _distribute(0);
    }

    function test_RevertWhen_YieldWithoutRole() public {
        _deposit(asha, 100e18);
        bytes32 role = vault.YIELD_ROLE();
        _expectMissingRole(role);
        vault.distributeYield(1e18);
    }

    function test_PlaygroundNumbers() public {
        _checkPlayground(100e18, 10e18, 10, 1.1e18, 109.89e18);
        _checkPlayground(250e18, 7.5e18, 100, 1.03e18, 254.925e18);
        _checkPlayground(1_000e18, 0, 50, 1e18, 995e18);
    }

    function _checkPlayground(uint256 assets, uint256 yield, uint256 bps, uint256 price, uint256 payout) internal {
        uint256 snapshot = vm.snapshotState();
        _setFee(bps);
        uint256 shares = _deposit(asha, assets);
        if (yield > 0) _distribute(yield);
        skip(24 hours);

        assertApproxEqAbs(vault.convertToAssets(SHARE), price, 1);
        vm.prank(asha);
        assertApproxEqAbs(vault.redeem(shares, asha, asha), payout, 2);
        vm.revertToState(snapshot);
    }

    // Pause

    function test_PauseBlocksDepositsAndMints() public {
        vm.expectEmit(address(vault));
        emit Pausable.Paused(admin);
        _pause();

        assertEq(vault.maxDeposit(asha), 0);
        assertEq(vault.maxMint(asha), 0);

        vm.startPrank(asha);
        vm.expectRevert(abi.encodeWithSelector(ERC4626.ERC4626ExceededMaxDeposit.selector, asha, 1e18, 0));
        vault.deposit(1e18, asha);
        vm.expectRevert(abi.encodeWithSelector(ERC4626.ERC4626ExceededMaxMint.selector, asha, SHARE, 0));
        vault.mint(SHARE, asha);
        vm.expectRevert(abi.encodeWithSelector(ERC4626.ERC4626ExceededMaxDeposit.selector, asha, 1e18, 0));
        vault.depositWithMinShares(1e18, asha, 0);
        vm.expectRevert(Pausable.EnforcedPause.selector);
        vault.deposit(0, asha);
    }

    function test_WithdrawalsWorkWhilePaused() public {
        _deposit(asha, 100e18);
        _pause();

        vm.startPrank(asha);
        vault.withdraw(10e18, asha, asha);
        vault.redeem(10 * SHARE, asha, asha);
        vault.redeemWithMinAssets(vault.balanceOf(asha), asha, asha, 1);
        assertEq(vault.balanceOf(asha), 0);
    }

    function test_UnpauseAllowsDepositsAgain() public {
        _pause();
        vm.prank(admin);
        vault.unpause();

        assertEq(vault.maxDeposit(asha), type(uint256).max);
        assertEq(vault.maxMint(asha), type(uint256).max);
        _deposit(asha, 1e18);
    }

    function test_RevertWhen_PauseWithoutRole() public {
        bytes32 role = vault.PAUSER_ROLE();
        _expectMissingRole(role);
        vault.pause();

        _pause();
        _expectMissingRole(role);
        vault.unpause();
    }

    // Fee settings and roles

    function test_SetFee() public {
        vm.expectEmit(address(vault));
        emit YieldVault.FeeUpdated(10, 100);
        _setFee(100);
        assertEq(vault.feeBps(), 100);
    }

    function test_RevertWhen_FeeAboveMaximum() public {
        vm.expectRevert(abi.encodeWithSelector(YieldVault.FeeTooHigh.selector, 101, 100));
        _setFee(101);
    }

    function test_ZeroFeePaysEverythingToTheUser() public {
        _setFee(0);
        _deposit(asha, 100e18);
        vm.prank(asha);
        vault.redeem(100 * SHARE, asha, asha);

        assertEq(token.balanceOf(asha), 10_000e18);
        assertEq(token.balanceOf(treasury), 0);
    }

    function test_SetFeeRecipient() public {
        vm.expectEmit(address(vault));
        emit YieldVault.FeeRecipientUpdated(treasury, ravi);
        vm.prank(admin);
        vault.setFeeRecipient(ravi);
        assertEq(vault.feeRecipient(), ravi);
    }

    function test_RevertWhen_FeeRecipientIsZero() public {
        vm.expectRevert(YieldVault.ZeroAddress.selector);
        vm.prank(admin);
        vault.setFeeRecipient(address(0));
    }

    function test_RevertWhen_FeeSettingsWithoutRole() public {
        bytes32 role = vault.FEE_ROLE();
        _expectMissingRole(role);
        vault.setFee(1);
        _expectMissingRole(role);
        vault.setFeeRecipient(asha);
    }

    function test_AdminCanSplitRoles() public {
        bytes32 role = vault.PAUSER_ROLE();
        vm.startPrank(admin);
        vault.grantRole(role, ravi);
        vault.revokeRole(role, admin);
        vm.expectRevert(abi.encodeWithSelector(IAccessControl.AccessControlUnauthorizedAccount.selector, admin, role));
        vault.pause();
        vm.stopPrank();

        vm.prank(ravi);
        vault.pause();
        assertTrue(vault.paused());
    }

    function test_RevertWhen_NonAdminGrantsRole() public {
        bytes32 role = vault.YIELD_ROLE();
        _expectMissingRole(0x00);
        vault.grantRole(role, asha);
    }
}
