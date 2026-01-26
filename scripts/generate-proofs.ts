/**
 * Script to generate Merkle proofs for test addresses
 * Run with: npx tsx scripts/generate-proofs.ts
 */

import { MerkleTree } from "merkletreejs";
import { encodePacked, keccak256, getAddress, type Hex } from "viem";
import * as fs from "fs";
import * as path from "path";

// Read whitelist data
const whitelistDataPath = path.join(__dirname, "../lib/whitelist_data.json");
const whitelistData = JSON.parse(fs.readFileSync(whitelistDataPath, "utf-8"));

/**
 * Hash function matching Solidity's keccak256(abi.encodePacked(address))
 */
const hashAddress = (address: string): Hex => {
    try {
        return keccak256(encodePacked(["address"], [getAddress(address.trim())]));
    } catch (e) {
        return "0x0000000000000000000000000000000000000000000000000000000000000000";
    }
};

// Create merkle trees
const createTree = (addresses: string[]) => {
    const leaves = addresses.map((addr) => hashAddress(addr));
    return new MerkleTree(leaves, keccak256, { sortPairs: true });
};

const gtdTree = createTree(whitelistData.gtd);
const fcfsTree = createTree(whitelistData.fcfs);

// GTD sample wallets
const gtdSampleWallets = [
    "0xf32e1cfc6f012f9104c50ca3f6fa552f5641f798",
    "0xe6d01de521559e09117dbfa0dd7fa03321d43896",
    "0xcfa352baa635269275f8f9cba315ade6ae4ce270"
];

// FCFS sample wallets
const fcfsSampleWallets = [
    "0x0284f2EF16893E51ea6182e0A6f9540a6DD274F7",
    "0x07Bc30C7E465f204c55dBB5EFbC3dbB11324a4D4",
    "0x0CcBd5bA4726eF559e563356c1a14034d7e1BaAe"
];

console.log("=== GTD Merkle Root ===");
console.log(gtdTree.getHexRoot());
console.log("");

console.log("=== FCFS Merkle Root ===");
console.log(fcfsTree.getHexRoot());
console.log("");

console.log("=== GTD Sample Proofs ===");
for (const wallet of gtdSampleWallets) {
    const leaf = hashAddress(wallet);
    const proof = gtdTree.getHexProof(leaf);
    const isValid = gtdTree.verify(proof, leaf, gtdTree.getRoot());
    
    console.log(`\nWallet: ${wallet}`);
    console.log(`Leaf: ${leaf}`);
    console.log(`Valid: ${isValid}`);
    console.log(`Proof (${proof.length} elements):`);
    
    // Format for Solidity
    console.log("Solidity array:");
    if (proof.length === 0) {
        console.log("bytes32[] memory proof = new bytes32[](0);");
    } else {
        console.log(`bytes32[] memory proof = new bytes32[](${proof.length});`);
        proof.forEach((p, i) => {
            console.log(`proof[${i}] = ${p};`);
        });
    }
}

console.log("\n=== FCFS Sample Proofs ===");
for (const wallet of fcfsSampleWallets) {
    const leaf = hashAddress(wallet);
    const proof = fcfsTree.getHexProof(leaf);
    const isValid = fcfsTree.verify(proof, leaf, fcfsTree.getRoot());
    
    console.log(`\nWallet: ${wallet}`);
    console.log(`Leaf: ${leaf}`);
    console.log(`Valid: ${isValid}`);
    console.log(`Proof (${proof.length} elements):`);
    
    // Format for Solidity
    console.log("Solidity array:");
    if (proof.length === 0) {
        console.log("bytes32[] memory proof = new bytes32[](0);");
    } else {
        console.log(`bytes32[] memory proof = new bytes32[](${proof.length});`);
        proof.forEach((p, i) => {
            console.log(`proof[${i}] = ${p};`);
        });
    }
}

// Non-whitelisted addresses for negative tests
const nonWhitelistedAddresses = [
    "0x1111111111111111111111111111111111111111",
    "0x2222222222222222222222222222222222222222",
    "0x3333333333333333333333333333333333333333"
];

console.log("\n=== Non-Whitelisted Address Proofs (should fail verification) ===");
for (const wallet of nonWhitelistedAddresses) {
    const leaf = hashAddress(wallet);
    const gtdProof = gtdTree.getHexProof(leaf);
    const fcfsProof = fcfsTree.getHexProof(leaf);
    
    console.log(`\nWallet: ${wallet}`);
    console.log(`GTD Proof length: ${gtdProof.length} (should be 0 or invalid)`);
    console.log(`FCFS Proof length: ${fcfsProof.length} (should be 0 or invalid)`);
    
    // Verify they fail
    const gtdValid = gtdTree.verify(gtdProof, leaf, gtdTree.getRoot());
    const fcfsValid = fcfsTree.verify(fcfsProof, leaf, fcfsTree.getRoot());
    console.log(`GTD Valid: ${gtdValid} (should be false)`);
    console.log(`FCFS Valid: ${fcfsValid} (should be false)`);
}

// Output summary for copy-paste into tests
console.log("\n\n========================================");
console.log("COPY-PASTE SUMMARY FOR SOLIDITY TESTS");
console.log("========================================\n");

console.log("// GTD Merkle Root");
console.log(`bytes32 constant GTD_MERKLE_ROOT = ${gtdTree.getHexRoot()};`);
console.log("\n// FCFS Merkle Root");
console.log(`bytes32 constant FCFS_MERKLE_ROOT = ${fcfsTree.getHexRoot()};`);

console.log("\n// GTD Test Addresses");
gtdSampleWallets.forEach((w, i) => {
    console.log(`address constant GTD_USER_${i + 1} = ${getAddress(w)};`);
});

console.log("\n// FCFS Test Addresses");
fcfsSampleWallets.forEach((w, i) => {
    console.log(`address constant FCFS_USER_${i + 1} = ${getAddress(w)};`);
});
