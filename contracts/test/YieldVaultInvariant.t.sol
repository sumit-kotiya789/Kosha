// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {VaultFixture} from "./VaultFixture.sol";
import {VaultHandler} from "./VaultHandler.sol";

contract YieldVaultInvariantTest is VaultFixture {
    VaultHandler handler;

    function setUp() public override {
        super.setUp();
        address[] memory users = new address[](4);
        users[0] = asha;
        users[1] = ravi;
        users[2] = makeAddr("meera");
        users[3] = makeAddr("kabir");

        for (uint256 i = 0; i < users.length; i++) {
            token.transfer(users[i], 1_000_000e18);
            vm.prank(users[i]);
            token.approve(address(vault), type(uint256).max);
        }
        token.transfer(admin, 1_000_000e18);

        handler = new VaultHandler(token, vault, admin, users);
        targetContract(address(handler));
    }

    function _moneyIn() internal view returns (uint256) {
        return handler.deposited() + handler.yieldAdded() + handler.donated();
    }

    function invariant_BalanceCoversAssetsAndLockedYield() public view {
        uint256 balance = token.balanceOf(address(vault));
        assertGe(balance, vault.totalAssets() + vault.lockedYield());
        assertEq(balance + handler.withdrawn() + token.balanceOf(treasury), _moneyIn());
    }

    function invariant_UsersNeverGetMoreThanWentIn() public view {
        uint256 claims;
        for (uint256 i = 0; i < handler.userCount(); i++) {
            claims += vault.convertToAssets(vault.balanceOf(handler.users(i)));
        }
        assertLe(claims, vault.totalAssets());
        assertLe(claims + handler.withdrawn() + token.balanceOf(treasury), _moneyIn());
    }

    function invariant_FeeStaysUnderMaximum() public view {
        assertLe(vault.feeBps(), 100);
    }

    function invariant_SharePriceNeverFalls() public view {
        assertFalse(handler.priceFell());
    }

    function invariant_EveryoneCanExitWhilePaused() public {
        uint256 snapshot = vm.snapshotState();
        if (!vault.paused()) _pause();

        for (uint256 i = 0; i < handler.userCount(); i++) {
            address user = handler.users(i);
            uint256 shares = vault.balanceOf(user);
            vm.prank(user);
            vault.redeem(shares, user, user);
        }
        assertEq(vault.totalSupply(), 0);
        assertGe(token.balanceOf(address(vault)), vault.lockedYield());
        vm.revertToState(snapshot);
    }
}
