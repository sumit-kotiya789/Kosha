// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {YieldVault} from "../../src/YieldVault.sol";
import {VaultFixture} from "../VaultFixture.sol";
import {HookToken, ReentrantAttacker} from "./Reentrancy.sol";
import {VulnerableVault} from "./VulnerableVault.sol";

contract AttacksTest is VaultFixture {
    VulnerableVault weakVault;
    address attacker = makeAddr("attacker");

    function setUp() public override {
        super.setUp();
        weakVault = new VulnerableVault(IERC20(address(token)));
        token.transfer(attacker, 20_000e18);

        address[3] memory users = [admin, asha, attacker];
        for (uint256 i = 0; i < users.length; i++) {
            vm.startPrank(users[i]);
            token.approve(address(weakVault), type(uint256).max);
            token.approve(address(vault), type(uint256).max);
            vm.stopPrank();
        }
    }

    // Inflation: deposit 1 wei, donate to push the share price up, let the victim round down to nothing.

    function test_Inflation_WorksOnVulnerableVault() public {
        vm.startPrank(attacker);
        weakVault.deposit(1, attacker);
        token.transfer(address(weakVault), 10_000e18);
        vm.stopPrank();

        vm.prank(asha);
        assertEq(weakVault.deposit(10_000e18, asha), 0);

        vm.prank(attacker);
        weakVault.redeem(1, attacker, attacker);
        assertEq(token.balanceOf(attacker), 30_000e18);
        assertEq(token.balanceOf(asha), 0);
    }

    function test_Inflation_FailsOnYieldVault() public {
        _setFee(0);
        vm.startPrank(attacker);
        uint256 attackerShares = vault.deposit(1, attacker);
        token.transfer(address(vault), 10_000e18);
        vm.stopPrank();
        uint256 ashaShares = _deposit(asha, 10_000e18);

        vm.prank(attacker);
        vault.redeem(attackerShares, attacker, attacker);
        vm.prank(asha);
        vault.redeem(ashaShares, asha, asha);

        assertGt(token.balanceOf(asha), 9_999.99e18);
        assertLt(token.balanceOf(attacker), 15_001e18);
    }

    // Yield sandwich: deposit just before the yield, leave just after with most of it.

    function test_YieldSandwich_WorksOnVulnerableVault() public {
        vm.prank(asha);
        weakVault.deposit(100e18, asha);

        vm.prank(attacker);
        uint256 shares = weakVault.deposit(10_000e18, attacker);
        vm.prank(admin);
        weakVault.distributeYield(10e18);
        vm.prank(attacker);
        weakVault.redeem(shares, attacker, attacker);

        assertGt(token.balanceOf(attacker), 20_009.9e18);
    }

    function test_YieldSandwich_FailsOnYieldVault() public {
        _deposit(asha, 100e18);

        uint256 shares = _deposit(attacker, 10_000e18);
        _distribute(10e18);
        skip(1);
        vm.prank(attacker);
        vault.redeem(shares, attacker, attacker);

        assertLt(token.balanceOf(attacker), 19_990.001e18);
    }

    function test_YieldSandwich_FailsEvenWithoutFee() public {
        _setFee(0);
        _deposit(asha, 100e18);

        uint256 shares = _deposit(attacker, 10_000e18);
        _distribute(10e18);
        vm.prank(attacker);
        vault.redeem(shares, attacker, attacker);

        assertLe(token.balanceOf(attacker), 20_000e18);
    }

    // Reentrancy: use a token callback to redeem again before the vault has updated its books.

    function test_Reentrancy_WorksOnVulnerableVault() public {
        HookToken hookToken = new HookToken();
        VulnerableVault target = new VulnerableVault(hookToken);
        ReentrantAttacker robber = new ReentrantAttacker(hookToken, address(target));
        hookToken.approve(address(target), type(uint256).max);
        target.deposit(300e18, asha);
        target.deposit(100e18, address(robber));

        bytes memory redeemAll = abi.encodeCall(target.redeem, (100e18, address(robber), address(robber)));
        robber.attack(redeemAll, redeemAll);

        assertEq(hookToken.balanceOf(address(robber)), 175e18);
    }

    function test_Reentrancy_FailsOnYieldVault() public {
        HookToken hookToken = new HookToken();
        YieldVault target = new YieldVault(hookToken, admin, treasury);
        ReentrantAttacker robber = new ReentrantAttacker(hookToken, address(target));
        address thief = address(robber);
        hookToken.approve(address(target), type(uint256).max);
        target.deposit(300e18, asha);
        target.deposit(100e18, thief);

        bytes memory firstCall = abi.encodeCall(target.redeem, (50 * SHARE, thief, thief));
        bytes[4] memory secondCalls = [
            abi.encodeCall(target.redeem, (50 * SHARE, thief, thief)),
            abi.encodeCall(target.withdraw, (1e18, thief, thief)),
            abi.encodeCall(target.deposit, (1e18, thief)),
            abi.encodeCall(target.mint, (SHARE, thief))
        ];
        for (uint256 i = 0; i < secondCalls.length; i++) {
            vm.expectRevert(ReentrancyGuard.ReentrancyGuardReentrantCall.selector);
            robber.attack(firstCall, secondCalls[i]);
        }
        assertEq(target.balanceOf(thief), 100 * SHARE);

        robber.attack(firstCall, "");
        assertEq(hookToken.balanceOf(thief), 49.95e18);
    }
}
