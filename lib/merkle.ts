import { MerkleTree } from "merkletreejs";
import { encodePacked, keccak256, getAddress, type Hex } from "viem";
import whitelistData from "./whitelist_data.json";

/**
 * Hashing function that matches Solidity's keccak256(abi.encodePacked(address))
 * It also normalizes the address using getAddress() to ensure consistent checksumming.
 */
export const hashAddress = (address: string): Hex => {
    try {
        return keccak256(encodePacked(["address"], [getAddress(address.trim())]));
    } catch (e) {
        // Fallback for potentially malformed addresses
        return "0x0000000000000000000000000000000000000000000000000000000000000000";
    }
};

// Helper to create a tree from a list of addresses
const createTree = (addresses: string[]) => {
    const leaves = addresses.map((addr) => hashAddress(addr));
    return new MerkleTree(leaves, keccak256, { sortPairs: true });
};

// Construct trees for both phases
const gtdTree = createTree(whitelistData.gtd);
const fcfsTree = createTree(whitelistData.fcfs);

/**
 * Gets the Merkle Proof for a specific address in a specific phase
 */
export const getMerkleProof = (address: string, phase: "gtd" | "fcfs" = "gtd"): Hex[] => {
    const tree = phase === "gtd" ? gtdTree : fcfsTree;
    const leaf = hashAddress(address);
    return tree.getHexProof(leaf) as Hex[];
};

/**
 * Verifies a proof against a given merkle root (the on-chain root)
 * This is the key function - it validates against the contract's root
 */
export const verifyProof = (
    address: string,
    proof: Hex[],
    merkleRoot: Hex
): boolean => {
    const leaf = hashAddress(address);
    // Use MerkleTree's static verify method with the on-chain root
    return MerkleTree.verify(proof, leaf, merkleRoot, keccak256, { sortPairs: true });
};

/**
 * Checks if an address is in the local whitelist (quick check before generating proof)
 */
export const isInLocalWhitelist = (address: string, phase: "gtd" | "fcfs" = "gtd"): boolean => {
    const list = phase === "gtd" ? whitelistData.gtd : whitelistData.fcfs;
    return list.some(addr => addr.toLowerCase() === address.toLowerCase());
};
