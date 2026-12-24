// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {YieldVault} from "../src/YieldVault.sol";
import {VaultFixture} from "./VaultFixture.sol";

contract YieldVaultFuzzTest is VaultFixture {
    function _seedVault(uint256 assets, uint256 yield, uint256 elapsed) internal {
        _deposit(ravi, bound(assets, 1, 10_000e18));
        _distribute(bound(yield, 1, 5_000e18));
        skip(bound(elapsed, 0, 2 days));
    }

    function testFuzz_Deposit(uint256 seedAssets, uint256 yield, uint256 elapsed, uint256 assets) public {
        _seedVault(seedAssets, yield, elapsed);
        assets = bound(assets, 0, 10_000e18);
        uint256 preview = vault.previewDeposit(assets);

        assertEq(_deposit(asha, assets), preview);
        assertEq(token.balanceOf(asha), 10_000e18 - assets);
        assertLe(vault.convertToAssets(preview), assets);
    }

    function testFuzz_Mint(uint256 seedAssets, uint256 yield, uint256 elapsed, uint256 shares) public {
        _seedVault(seedAssets, yield, elapsed);
        shares = bound(shares, 0, vault.previewDeposit(10_000e18));
        uint256 preview = vault.previewMint(shares);

        vm.prank(asha);
        assertEq(vault.mint(shares, asha), preview);
        assertEq(vault.balanceOf(asha), shares);
        assertGe(preview, vault.convertToAssets(shares));
    }

    function testFuzz_Withdraw(uint256 seedAssets, uint256 yield, uint256 elapsed, uint256 assets, uint256 bps) public {
        _setFee(bound(bps, 0, 100));
        _seedVault(seedAssets, yield, elapsed);
        assets = bound(assets, 0, vault.maxWithdraw(ravi));
        uint256 preview = vault.previewWithdraw(assets);
        uint256 balanceBefore = token.balanceOf(ravi);

        vm.prank(ravi);
        assertEq(vault.withdraw(assets, ravi, ravi), preview);
        assertEq(token.balanceOf(ravi), balanceBefore + assets);
        _assertFeeWithinLimit(assets);
    }

    function testFuzz_Redeem(uint256 seedAssets, uint256 yield, uint256 elapsed, uint256 shares, uint256 bps) public {
        _setFee(bound(bps, 0, 100));
        _seedVault(seedAssets, yield, elapsed);
        shares = bound(shares, 0, vault.balanceOf(ravi));
        uint256 preview = vault.previewRedeem(shares);
        uint256 gross = vault.convertToAssets(shares);
        uint256 balanceBefore = token.balanceOf(ravi);

        vm.prank(ravi);
        assertEq(vault.redeem(shares, ravi, ravi), preview);
        assertEq(token.balanceOf(ravi), balanceBefore + preview);
        assertLe(preview + token.balanceOf(treasury), gross);
        _assertFeeWithinLimit(preview);
    }

    function _assertFeeWithinLimit(uint256 net) internal view {
        uint256 fee = token.balanceOf(treasury);
        assertLe(fee, (net + fee) / 100 + 1);
    }

    function testFuzz_SetFeeNeverPassesMaximum(uint256 bps) public {
        if (bps > 100) vm.expectRevert(abi.encodeWithSelector(YieldVault.FeeTooHigh.selector, bps, 100));
        _setFee(bps);
        assertLe(vault.feeBps(), 100);
    }

    function testFuzz_DepositThenRedeemNeverProfits(uint256 seedAssets, uint256 yield, uint256 elapsed, uint256 assets)
        public
    {
        _setFee(0);
        _seedVault(seedAssets, yield, elapsed);
        uint256 shares = _deposit(asha, bound(assets, 1, 10_000e18));

        vm.prank(asha);
        vault.redeem(shares, asha, asha);
        assertLe(token.balanceOf(asha), 10_000e18);
    }

    function testFuzz_YieldTiming(uint256 amount, uint256 first, uint256 second) public {
        _deposit(asha, 100e18);
        amount = bound(amount, 1, 10_000e18);
        first = bound(first, 0, 24 hours);
        second = bound(second, first, 24 hours);
        uint256 start = block.timestamp;
        _distribute(amount);

        vm.warp(start + first);
        uint256 assetsAtFirst = vault.totalAssets();
        assertEq(assetsAtFirst, 100e18 + amount * first / 24 hours);
        assertEq(assetsAtFirst + vault.lockedYield(), token.balanceOf(address(vault)));

        vm.warp(start + second);
        assertGe(vault.totalAssets(), assetsAtFirst);

        vm.warp(start + 24 hours);
        assertEq(vault.totalAssets(), 100e18 + amount);
    }

    function testFuzz_NewYieldNeverMovesThePriceAtOnce(uint256 oldYield, uint256 elapsed, uint256 newYield) public {
        _seedVault(100e18, oldYield, elapsed);
        uint256 assetsBefore = vault.totalAssets();
        uint256 lockedBefore = vault.lockedYield();
        newYield = bound(newYield, 1, 5_000e18);

        _distribute(newYield);
        assertEq(vault.totalAssets(), assetsBefore);
        assertEq(vault.lockedYield(), lockedBefore + newYield);
    }
}
