import { useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { QuintesABI, QUINTES_CONTRACT_ADDRESS } from "@/lib/contract";
import { targetChainId } from "@/lib/wagmi";

export function useMintTeam() {
    const { data: hash, writeContract, isPending, error } = useWriteContract();

    const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
        hash,
    });

    const mintTeam = (quantity: number) => {
        writeContract({
            address: QUINTES_CONTRACT_ADDRESS,
            abi: QuintesABI,
            functionName: "teamMint",
            args: [BigInt(quantity)],
            chainId: targetChainId,
        });
    };

    return {
        mintTeam,
        hash,
        isPending,
        isConfirming,
        isSuccess,
        error,
    };
}
