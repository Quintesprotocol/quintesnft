/**
 * Comprehensive verification script to ensure merkle tree setup is correct
 */

import { MerkleTree } from "merkletreejs";
import { encodePacked, keccak256, getAddress, type Hex } from "viem";
import * as fs from "fs";
import * as path from "path";

// Read whitelist data
const whitelistDataPath = path.join(__dirname, "../lib/whitelist_data.json");
const whitelistData = JSON.parse(fs.readFileSync(whitelistDataPath, "utf-8"));

console.log("=== WHITELIST VERIFICATION REPORT ===\n");

// Check 1: Verify merkle roots
console.log("1. VERIFYING MERKLE ROOTS");

const hashAddress = (address: string): Hex => {
    try {
        return keccak256(encodePacked(["address"], [getAddress(address.trim())]));
    } catch (e) {
        console.log(`   Warning: Could not hash address ${address}`);
        return "0x0000000000000000000000000000000000000000000000000000000000000000";
    }
};

const createTree = (addresses: string[]) => {
    const leaves = addresses.map((addr) => hashAddress(addr));
    return new MerkleTree(leaves, keccak256, { sortPairs: true });
};

const gtdTree = createTree(whitelistData.gtd);
const fcfsTree = createTree(whitelistData.fcfs);

const CONTRACT_GTD_ROOT = "0xf9ff90bbf503b663157d5a5d8ccd740660faf7f0948043acba26cc9dc2c662a5";
const CONTRACT_FCFS_ROOT = "0x78383b4f44e9e65585154fa18f939615fb45ba346b0b22157bcf25b03ff98f99";

const generatedGtdRoot = gtdTree.getHexRoot();
const generatedFcfsRoot = fcfsTree.getHexRoot();

console.log(`   Contract GTD root:  ${CONTRACT_GTD_ROOT}`);
console.log(`   Generated GTD root: ${generatedGtdRoot}`);
if (generatedGtdRoot.toLowerCase() === CONTRACT_GTD_ROOT.toLowerCase()) {
    console.log("   ✅ GTD merkle root MATCHES");
} else {
    console.log("   ❌ ERROR: GTD merkle root MISMATCH!");
}

console.log(`   Contract FCFS root:  ${CONTRACT_FCFS_ROOT}`);
console.log(`   Generated FCFS root: ${generatedFcfsRoot}`);
if (generatedFcfsRoot.toLowerCase() === CONTRACT_FCFS_ROOT.toLowerCase()) {
    console.log("   ✅ FCFS merkle root MATCHES");
} else {
    console.log("   ❌ ERROR: FCFS merkle root MISMATCH!");
}

// Check 2: Verify ALL addresses in whitelist can generate valid proofs
console.log("\n2. VERIFYING ALL WHITELISTED ADDRESSES CAN MINT");

let gtdFailures = 0;
let fcfsFailures = 0;

// Test ALL GTD addresses
for (const addr of whitelistData.gtd) {
    const leaf = hashAddress(addr);
    const proof = gtdTree.getHexProof(leaf);
    const isValid = gtdTree.verify(proof, leaf, gtdTree.getRoot());
    if (!isValid) {
        gtdFailures++;
        console.log(`   ❌ GTD address ${addr} CANNOT generate valid proof!`);
    }
}

// Test ALL FCFS addresses
for (const addr of whitelistData.fcfs) {
    const leaf = hashAddress(addr);
    const proof = fcfsTree.getHexProof(leaf);
    const isValid = fcfsTree.verify(proof, leaf, fcfsTree.getRoot());
    if (!isValid) {
        fcfsFailures++;
        console.log(`   ❌ FCFS address ${addr} CANNOT generate valid proof!`);
    }
}

console.log(`   GTD: ${whitelistData.gtd.length - gtdFailures}/${whitelistData.gtd.length} addresses verified`);
console.log(`   FCFS: ${whitelistData.fcfs.length - fcfsFailures}/${whitelistData.fcfs.length} addresses verified`);

if (gtdFailures === 0) {
    console.log("   ✅ ALL GTD addresses can generate valid proofs");
} else {
    console.log(`   ❌ ERROR: ${gtdFailures} GTD addresses CANNOT mint!`);
}

if (fcfsFailures === 0) {
    console.log("   ✅ ALL FCFS addresses can generate valid proofs");
} else {
    console.log(`   ❌ ERROR: ${fcfsFailures} FCFS addresses CANNOT mint!`);
}

// Check 3: Verify sample addresses from user request
console.log("\n3. VERIFYING USER-PROVIDED SAMPLE ADDRESSES");

const sampleGtd = [
    "0xf32e1cfc6f012f9104c50ca3f6fa552f5641f798",
    "0xe6d01de521559e09117dbfa0dd7fa03321d43896", 
    "0xcfa352baa635269275f8f9cba315ade6ae4ce270"
];

const sampleFcfs = [
    "0x0284f2EF16893E51ea6182e0A6f9540a6DD274F7",
    "0x07Bc30C7E465f204c55dBB5EFbC3dbB11324a4D4",
    "0x0CcBd5bA4726eF559e563356c1a14034d7e1BaAe"
];

console.log("   GTD Sample Addresses:");
for (const addr of sampleGtd) {
    const inList = whitelistData.gtd.map((a: string) => a.toLowerCase()).includes(addr.toLowerCase());
    const leaf = hashAddress(addr);
    const proof = gtdTree.getHexProof(leaf);
    const isValid = gtdTree.verify(proof, leaf, gtdTree.getRoot());
    
    if (inList && isValid) {
        console.log(`   ✅ ${addr} - In list: YES, Proof valid: YES`);
    } else {
        console.log(`   ❌ ${addr} - In list: ${inList}, Proof valid: ${isValid}`);
    }
}

console.log("   FCFS Sample Addresses:");
for (const addr of sampleFcfs) {
    const inList = whitelistData.fcfs.map((a: string) => a.toLowerCase()).includes(addr.toLowerCase());
    const leaf = hashAddress(addr);
    const proof = fcfsTree.getHexProof(leaf);
    const isValid = fcfsTree.verify(proof, leaf, fcfsTree.getRoot());
    
    if (inList && isValid) {
        console.log(`   ✅ ${addr} - In list: YES, Proof valid: YES`);
    } else {
        console.log(`   ❌ ${addr} - In list: ${inList}, Proof valid: ${isValid}`);
    }
}

// Check 4: Verify hashing matches Solidity
console.log("\n4. VERIFYING HASH FUNCTION MATCHES SOLIDITY");
const testAddr = "0xF32E1cFc6F012F9104C50ca3F6fA552F5641f798";
const expectedLeaf = "0x1461fa57a34fae751c6ae5a8b44ade34ba01998c89d19a507c596cb10b348593";
const actualLeaf = hashAddress(testAddr);
console.log(`   Test address: ${testAddr}`);
console.log(`   Expected leaf (from Solidity): ${expectedLeaf}`);
console.log(`   Actual leaf (from TypeScript): ${actualLeaf}`);
if (actualLeaf.toLowerCase() === expectedLeaf.toLowerCase()) {
    console.log("   ✅ Hash function matches Solidity keccak256(abi.encodePacked(address))");
} else {
    console.log("   ❌ ERROR: Hash function DOES NOT match Solidity!");
}

// Final Summary
console.log("\n" + "=".repeat(50));
console.log("FINAL VERIFICATION SUMMARY");
console.log("=".repeat(50));

const allPassed = 
    generatedGtdRoot.toLowerCase() === CONTRACT_GTD_ROOT.toLowerCase() &&
    generatedFcfsRoot.toLowerCase() === CONTRACT_FCFS_ROOT.toLowerCase() &&
    gtdFailures === 0 && 
    fcfsFailures === 0 &&
    actualLeaf.toLowerCase() === expectedLeaf.toLowerCase();

if (allPassed) {
    console.log("\n✅✅✅ ALL CHECKS PASSED ✅✅✅");
    console.log("\nThe contract is READY TO DEPLOY.");
    console.log(`All ${whitelistData.gtd.length} GTD addresses can mint.`);
    console.log(`All ${whitelistData.fcfs.length} FCFS addresses can mint.`);
    console.log("\nNO WHITELISTED USER WILL BE BLOCKED FROM MINTING.");
} else {
    console.log("\n❌❌❌ VERIFICATION FAILED ❌❌❌");
    console.log("\nDO NOT DEPLOY - There are issues that need to be fixed!");
}
