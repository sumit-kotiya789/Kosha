// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {Test} from "forge-std/Test.sol";
import {DemoUSDT} from "../src/DemoUSDT.sol";
import {YieldVault} from "../src/YieldVault.sol";

contract YieldVaultForkTest is Test {
    DemoUSDT constant TOKEN = DemoUSDT(0x95E39e3bB456F49078855C3d6Dee02563Ea286B0);

    function test_FullFlowWithDeployedToken() public {
        string memory rpcUrl = vm.envOr("BSC_RPC_URL", string(""));
        vm.skip(bytes(rpcUrl).length == 0);
        vm.createSelectFork(rpcUrl);
        assertEq(block.chainid, 56);

        address admin = TOKEN.owner();
        address treasury = makeAddr("treasury");
        address asha = makeAddr("asha");
        YieldVault vault = new YieldVault(IERC20(address(TOKEN)), admin, treasury);

        vm.startPrank(asha);
        TOKEN.claim();
        TOKEN.approve(address(vault), 100e18);
        uint256 shares = vault.depositWithMinShares(100e18, asha, 100e24);
        vm.stopPrank();

        vm.startPrank(admin);
        TOKEN.approve(address(vault), 10e18);
        vault.distributeYield(10e18);
        vm.stopPrank();
        skip(24 hours);

        uint256 preview = vault.previewRedeem(shares);
        assertApproxEqAbs(preview, 109.89e18, 2);
        vm.prank(asha);
        assertEq(vault.redeemWithMinAssets(shares, asha, asha, preview), preview);

        assertEq(TOKEN.balanceOf(asha), 900e18 + preview);
        assertApproxEqAbs(TOKEN.balanceOf(treasury), 0.11e18, 1);
    }
}
