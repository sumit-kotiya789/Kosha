// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {Test} from "forge-std/Test.sol";
import {DemoUSDT} from "../src/DemoUSDT.sol";
import {YieldVault} from "../src/YieldVault.sol";

abstract contract VaultFixture is Test {
    uint256 constant SHARE = 1e24;

    DemoUSDT token;
    YieldVault vault;
    address admin = makeAddr("admin");
    address treasury = makeAddr("treasury");
    address asha = makeAddr("asha");
    address ravi = makeAddr("ravi");

    function setUp() public virtual {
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
}
