// SPDX-License-Identifier: MIT
pragma solidity ^0.8.13;

import "forge-std/Script.sol";
import "../src/QuintesNFT.sol";

contract DeployQuintesNFT is Script {
    function run() external {
        // Retrieve the private key from the environment
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");

        // Start broadcasting transactions to the network
        vm.startBroadcast(deployerPrivateKey);

        // Deploy the contract
        QuintesNFT nft = new QuintesNFT();

        // Optional: Perform initial setup
        // nft.setPrice(0.05 ether);
        // nft.setGtdMerkleRoot(0x...);
        // nft.setFcfsMerkleRoot(0x...);

        vm.stopBroadcast();

        console.log("QuintesNFT deployed to:", address(nft));
    }
}
