import { useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { QuintesABI, QUINTES_CONTRACT_ADDRESS } from "@/lib/contract";
import { targetChainId } from "@/lib/wagmi";

export function useMintFCFS() {
    const { data: hash, writeContract, isPending, error } = useWriteContract();

    const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
        hash,
    });

    const mintFCFS = (proof: string[], priceWei: bigint) => {
        writeContract({
            address: QUINTES_CONTRACT_ADDRESS,
            abi: QuintesABI,
            functionName: "mintFCFS",
            args: [proof as `0x${string}`[]],
            value: priceWei,
            chainId: targetChainId,
        });
    };

    return {
        mintFCFS,
        hash,
        isPending,
        isConfirming,
        isSuccess,
        error,
    };
}
