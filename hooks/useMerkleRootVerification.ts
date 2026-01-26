import { useReadContract } from "wagmi";
import { QUINTES_CONTRACT_ADDRESS, QuintesABI } from "@/lib/contract";
import type { Hex } from "viem";

/**
 * Hook to fetch the on-chain merkle root for a specific phase
 * The contract is the source of truth
 */
export function useOnChainMerkleRoot(phase: "gtd" | "fcfs") {
    const functionName = phase === "gtd" ? "gtdMerkleRoot" : "fcfsMerkleRoot";

    const { data, isLoading, error, refetch } = useReadContract({
        address: QUINTES_CONTRACT_ADDRESS,
        abi: QuintesABI,
        functionName,
    });

    return {
        root: data as Hex | undefined,
        isLoading,
        error,
        refetch,
    };
}

/**
 * Hook to fetch both merkle roots from the contract
 */
export function useOnChainMerkleRoots() {
    const gtd = useOnChainMerkleRoot("gtd");
    const fcfs = useOnChainMerkleRoot("fcfs");

    return {
        gtdRoot: gtd.root,
        fcfsRoot: fcfs.root,
        isLoading: gtd.isLoading || fcfs.isLoading,
        error: gtd.error || fcfs.error,
    };
}
