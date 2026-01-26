import { useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { QuintesABI, QUINTES_CONTRACT_ADDRESS } from "@/lib/contract";
import { targetChainId } from "@/lib/wagmi";

export function useMintGTD() {
    const { data: hash, writeContract, isPending, error } = useWriteContract();

    const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
        hash,
    });

    const mintGTD = (proof: string[]) => {
        writeContract({
            address: QUINTES_CONTRACT_ADDRESS,
            abi: QuintesABI,
            functionName: "mintGTD",
            args: [proof as `0x${string}`[]],
            chainId: targetChainId,
        });
    };

    return {
        mintGTD,
        hash,
        isPending, // Wallet confirmation pending
        isConfirming, // Transaction mining
        isSuccess,
        error,
    };
}
