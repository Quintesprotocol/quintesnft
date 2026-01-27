import { NextRequest, NextResponse } from "next/server";
import { createPublicClient, http, type Hex } from "viem";
import { mainnet } from "viem/chains";
import { getMerkleProof, verifyProof, isInLocalWhitelist } from "@/lib/merkle";
import { QUINTES_CONTRACT_ADDRESS, QuintesABI } from "@/lib/contract";

// Team wallets from the contract
const TEAM_WALLETS = [
    "0x77EC7217E1fe9f1D114AcB130835537672100A4E",
    "0xe42C825Fbbe9B1101001fBa9aCF3829Eb709D740",
    "0x8c2865E01a2904a46Bd7084A4E4Cf72541429ACe",
    "0x14c4A82038c435548BAbA507b8d8A710F660664B"
].map(addr => addr.toLowerCase());

// Mainnet is the only supported network.
const getChain = () => mainnet;

// Mainnet RPC URL (hardcoded for production stability)
const RPC_URL = "https://eth-mainnet.g.alchemy.com/v2/HxXYMVmwCTrRJTBBw8XC7iuwc8A7sQpm";

// Create public client for contract reads
const getPublicClient = () => createPublicClient({
    chain: getChain(),
    transport: http(RPC_URL),
});

/**
 * Fetches the merkle root directly from the contract (source of truth)
 */
async function getOnChainMerkleRoot(phase: "gtd" | "fcfs"): Promise<Hex | null> {
    if (!QUINTES_CONTRACT_ADDRESS || QUINTES_CONTRACT_ADDRESS === "0x0000000000000000000000000000000000000000") {
        return null;
    }

    try {
        const client = getPublicClient();
        const functionName = phase === "gtd" ? "gtdMerkleRoot" : "fcfsMerkleRoot";
        
        return await client.readContract({
            address: QUINTES_CONTRACT_ADDRESS,
            abi: QuintesABI,
            functionName,
        }) as Hex;
    } catch (error) {
        console.error(`Failed to fetch ${phase} merkle root:`, error);
        return null;
    }
}

export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams;
    const address = searchParams.get("address");
    const phaseParam = searchParams.get("phase")?.toLowerCase();
    const phase: "gtd" | "fcfs" = phaseParam === "fcfs" ? "fcfs" : "gtd";

    console.log("[API /proof] Request:", { address, phase });

    if (!address) {
        return NextResponse.json({ error: "Address required" }, { status: 400 });
    }

    const normalizedAddress = address.toLowerCase();
    const isTeam = TEAM_WALLETS.includes(normalizedAddress);

    // Quick check: is the address in our local whitelist?
    const inGtdList = isInLocalWhitelist(address, "gtd");
    const inFcfsList = isInLocalWhitelist(address, "fcfs");
    
    console.log("[API /proof] Local whitelist check:", { inGtdList, inFcfsList, isTeam });

    // If not in local whitelist at all, no point checking further
    if (phase === "gtd" && !inGtdList) {
        return NextResponse.json({ 
            proof: [], 
            eligible: false, 
            phase,
            isTeam,
            isGtdEligible: false,
            isFcfsEligible: inFcfsList,
        });
    }
    if (phase === "fcfs" && !inFcfsList) {
        return NextResponse.json({ 
            proof: [], 
            eligible: false, 
            phase,
            isTeam,
            isGtdEligible: inGtdList,
            isFcfsEligible: false,
        });
    }

    // Generate proof from local whitelist
    const proof = getMerkleProof(address, phase);
    console.log("[API /proof] Generated proof:", { proofLength: proof.length, firstElements: proof.slice(0, 2) });

    // Fetch the on-chain merkle root (source of truth)
    const onChainRoot = await getOnChainMerkleRoot(phase);
    console.log("[API /proof] On-chain root:", onChainRoot);

    // If we can't fetch on-chain root (contract not deployed yet), return proof anyway
    // The frontend should handle this case appropriately
    if (!onChainRoot) {
        console.log("[API /proof] No on-chain root - returning proof without verification");
        return NextResponse.json({ 
            proof, 
            eligible: true,
            phase,
            isTeam,
            isGtdEligible: inGtdList,
            isFcfsEligible: inFcfsList,
            warning: "Contract not available - proof not verified against on-chain root"
        });
    }

    // Verify proof against the on-chain root
    const isValid = verifyProof(address, proof, onChainRoot);
    console.log("[API /proof] Proof verification result:", { isValid, address, onChainRoot });

    if (!isValid) {
        console.log("[API /proof] VERIFICATION FAILED - returning empty proof");
        return NextResponse.json({ 
            proof: [], 
            eligible: false, 
            phase,
            isTeam,
            isGtdEligible: false,
            isFcfsEligible: phase === "fcfs" ? false : inFcfsList,
            error: "Proof verification failed against on-chain root"
        });
    }
    
    console.log("[API /proof] VERIFICATION PASSED - returning valid proof");

    // Proof is valid against on-chain root
    return NextResponse.json({ 
        proof, 
        eligible: true,
        phase,
        isTeam,
        isGtdEligible: phase === "gtd" ? true : inGtdList,
        isFcfsEligible: phase === "fcfs" ? true : inFcfsList,
    });
}
