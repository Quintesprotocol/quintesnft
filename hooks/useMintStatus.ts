import { useAccount, useReadContracts } from "wagmi";
import { QuintesABI, QUINTES_CONTRACT_ADDRESS } from "@/lib/contract";
import { formatEther } from "viem";
import { targetChainId } from "@/lib/wagmi";

export type MintPhase = "GTD" | "FCFS" | "PAUSED";

export function useMintStatus() {
    const { address } = useAccount();

    const contractConfig = {
        address: QUINTES_CONTRACT_ADDRESS,
        abi: QuintesABI,
        chainId: targetChainId, // Force reads from the correct chain
    } as const;

    const { data, isLoading, isError, refetch } = useReadContracts({
        contracts: [
            { ...contractConfig, functionName: "totalSupply" },
            { ...contractConfig, functionName: "maxSupply" },
            { ...contractConfig, functionName: "price" },
            { ...contractConfig, functionName: "gtdPhaseActive" },
            { ...contractConfig, functionName: "fcfsPhaseActive" },
            { ...contractConfig, functionName: "paused" },
            ...(address
                ? [
                    { ...contractConfig, functionName: "hasMinted", args: [address] },
                    { ...contractConfig, functionName: "getTeamMintInfo", args: [address] },
                ]
                : []),
        ],
        // Poll contract state every 5 seconds to catch phase changes
        query: {
            refetchInterval: 5000,
            staleTime: 3000,
        },
    });

    const totalSupply = data?.[0]?.result ? Number(data[0].result) : 0;
    const maxSupply = data?.[1]?.result ? Number(data[1].result) : 1000;
    const priceWei = data?.[2]?.result ? data[2].result : 0n;
    const gtdActive = !!data?.[3]?.result;
    const fcfsActive = !!data?.[4]?.result;
    const isPaused = !!data?.[5]?.result;
    const hasMinted = address && data?.[6] ? !!data[6].result : false;

    // Team mint info: [isTeam, minted, remaining]
    const teamMintInfo = address && data?.[7]?.result as [boolean, bigint, bigint] | undefined;
    const isTeamWallet = teamMintInfo ? teamMintInfo[0] : false;
    const teamMintedCount = teamMintInfo ? Number(teamMintInfo[1]) : 0;
    const teamMintRemaining = teamMintInfo ? Number(teamMintInfo[2]) : 0;

    let phase: MintPhase = "PAUSED";
    if (gtdActive) phase = "GTD";
    else if (fcfsActive) phase = "FCFS";

    // Override if paused is explicitly true
    if (isPaused) phase = "PAUSED";

    return {
        phase,
        gtdActive,
        fcfsActive,
        totalSupply,
        maxSupply,
        remaining: maxSupply - totalSupply,
        price: formatEther(BigInt(priceWei as bigint)),
        priceWei: BigInt(priceWei as bigint),
        hasMinted,
        isPaused,
        isTeamWallet,
        teamMintedCount,
        teamMintRemaining,
        isLoading,
        isError,
        refetch,
    };
}
