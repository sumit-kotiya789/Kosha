// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {Script} from "forge-std/Script.sol";
import {YieldVault} from "../src/YieldVault.sol";

contract DeployVault is Script {
    function run(address admin, address feeRecipient) external returns (YieldVault vault) {
        string memory key = string.concat(".", vm.toString(block.chainid), ".dUSDT.address");
        address token = vm.parseJsonAddress(vm.readFile("../deployments.json"), key);

        vm.broadcast();
        vault = new YieldVault(IERC20(token), admin, feeRecipient);
    }
}
