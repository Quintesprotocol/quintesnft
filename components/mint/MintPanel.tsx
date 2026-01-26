"use client";

import { useState, useCallback } from "react";
import { useAccount, useDisconnect, useSwitchChain } from "wagmi";
import { ConnectKitButton } from "connectkit";
import { motion } from "framer-motion";
import { targetChainId } from "@/lib/wagmi";
import { useMintStatus } from "@/hooks/useMintStatus";
import { useMintGTD } from "@/hooks/useMintGTD";
import { useMintFCFS } from "@/hooks/useMintFCFS";
import { useMintTeam } from "@/hooks/useMintTeam";
import PhaseToggle from "./PhaseToggle";
import StatsBar from "./StatsBar";
import EligibilityCard from "./EligibilityCard";
import TxStatus from "./TxStatus";

interface WalletEligibility {
    isTeam: boolean;
    isGtdEligible: boolean;
    isFcfsEligible: boolean;
    proof: string[];
}

export default function MintPanel() {
    const { address, isConnected, chainId } = useAccount();
    const { disconnect } = useDisconnect();
    const { switchChain, isPending: isSwitching, error: switchError } = useSwitchChain();
    // Treat any chainId that isn't exactly the target as wrong network (including undefined)
    const isWrongNetwork = isConnected && chainId !== targetChainId;

    const {
        phase,
        gtdActive,
        fcfsActive,
        totalSupply,
        maxSupply,
        remaining,
        price,
        priceWei,
        hasMinted,
        isPaused,
        isTeamWallet,
        teamMintedCount,
        teamMintRemaining,
        isLoading,
        refetch
    } = useMintStatus();

    const { mintGTD, hash: gtdHash, isPending: gtdPending, isConfirming: gtdConfirming, isSuccess: gtdSuccess, error: gtdError } = useMintGTD();
    const { mintFCFS, hash: fcfsHash, isPending: fcfsPending, isConfirming: fcfsConfirming, isSuccess: fcfsSuccess, error: fcfsError } = useMintFCFS();
    const { mintTeam, hash: teamHash, isPending: teamPending, isConfirming: teamConfirming, isSuccess: teamSuccess, error: teamError } = useMintTeam();

    const [proof, setProof] = useState<string[]>([]);
    const [eligibility, setEligibility] = useState<WalletEligibility>({
        isTeam: false,
        isGtdEligible: false,
        isFcfsEligible: false,
        proof: [],
    });
    const [teamQuantity, setTeamQuantity] = useState(1);

    const handleProofLoaded = useCallback((proofData: string[], eligible: boolean) => {
        setProof(proofData);
    }, []);

    const handleEligibilityLoaded = useCallback((newEligibility: WalletEligibility) => {
        setEligibility(newEligibility);
    }, []);

    const handleMint = async () => {
        if (isWrongNetwork) return;
        // Team minting
        if (isTeamWallet && gtdActive && teamMintRemaining > 0) {
            mintTeam(teamQuantity);
            return;
        }

        // GTD minting (proof can be empty for single-element trees)
        if (gtdActive && eligibility.isGtdEligible) {
            mintGTD(proof);
            return;
        }

        // FCFS minting (proof can be empty for single-element trees)
        if (fcfsActive && eligibility.isFcfsEligible) {
            mintFCFS(proof, priceWei);
            return;
        }
    };

    const isMinting = gtdPending || gtdConfirming || fcfsPending || fcfsConfirming || teamPending || teamConfirming;
    const isSuccess = gtdSuccess || fcfsSuccess || teamSuccess;
    const currentError = gtdError || fcfsError || teamError;
    const currentHash = gtdHash || fcfsHash || teamHash;

    // Determine if minting is possible
    const bothPhasesInactive = !gtdActive && !fcfsActive;

    // Button disabled logic
    const getButtonDisabled = () => {
        if (isWrongNetwork) return true;
        if (!isConnected || isPaused || isMinting || remaining === 0) return true;

        // Team wallet logic
        if (isTeamWallet) {
            // Can mint if GTD phase is active and has remaining allocation
            return !gtdActive || teamMintRemaining === 0;
        }

        // Regular wallet - already minted
        if (hasMinted) return true;

        // Before launch - no minting
        if (bothPhasesInactive) return true;

        // GTD phase - need to be GTD eligible]
        if (gtdActive) {
            return !eligibility.isGtdEligible;
        }

        // FCFS phase - need to be FCFS eligible
        if (fcfsActive) {
            return !eligibility.isFcfsEligible;
        }

        return true;
    };

    const isButtonDisabled = getButtonDisabled();

    // Get button text
    const getButtonText = () => {
        if (isMinting) {
            return (
                <span className="flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    Processing...
                </span>
            );
        }

        if (isTeamWallet && gtdActive && teamMintRemaining > 0) {
            return `Mint ${teamQuantity} NFT${teamQuantity > 1 ? "s" : ""} (Team)`;
        }

        if (gtdActive) return "Mint GTD";
        if (fcfsActive) return "Mint FCFS";
        if (bothPhasesInactive) return "Minting Not Started";
        return "Mint Paused";
    };

    // Refetch on success
    if (isSuccess && refetch) {
        refetch();
    }

    // Check if we should show the "already minted" message
    const showAlreadyMinted = () => {
        if (isTeamWallet) {
            return teamMintRemaining === 0;
        }
        return hasMinted;
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="w-full max-w-md quintes-card rounded-2xl p-8"
        >
            {/* Header */}
            <div className="flex justify-between items-start mb-8">
                <div>
                    <h2 className="text-2xl font-display font-medium quintes-gradient-text">Mint Status</h2>
                    <p className="text-sm text-quintes-muted mt-1">Quintes NFT Collection</p>
                </div>
                <div className="text-right">
                    <div className="text-xs text-quintes-muted uppercase tracking-wider">Price</div>
                    <div className="font-display text-xl text-quintes-text">{price === "0" ? "FREE" : `${price} ETH`}</div>
                </div>
            </div>

            {/* Phase & Stats */}
            <PhaseToggle currentPhase={phase} />
            <StatsBar totalSupply={totalSupply} maxSupply={maxSupply} remaining={remaining} />

            {/* Wallet Connection / Mint Button */}
            {!isConnected ? (
                <div className="mt-8">
                    <ConnectKitButton.Custom>
                        {({ show }) => (
                            <button
                                onClick={show}
                                className="w-full py-4 quintes-btn-primary rounded-xl text-lg"
                            >
                                Connect Wallet
                            </button>
                        )}
                    </ConnectKitButton.Custom>
                </div>
            ) : (
                <>
                    {isWrongNetwork ? (
                        <div className="mt-8">
                            <div className="p-4 rounded-xl bg-red-900/10 border border-red-500/30 text-red-400 text-sm">
                                Incorrect network. Please switch to Ethereum Mainnet to continue.
                            </div>
                            <button
                                onClick={() => switchChain({ chainId: targetChainId })}
                                disabled={isSwitching}
                                className={`w-full mt-4 py-3 rounded-xl text-sm font-medium transition-all
                ${isSwitching
                                        ? "bg-quintes-surface text-quintes-muted cursor-not-allowed border border-quintes-border/20"
                                        : "quintes-btn-primary"
                                    }`}
                            >
                                {isSwitching ? "Switching..." : "Switch to Ethereum Mainnet"}
                            </button>
                            {switchError ? (
                                <div className="mt-2 text-xs text-red-400">
                                    {switchError.message.slice(0, 80)}...
                                </div>
                            ) : null}
                        </div>
                    ) : (
                        <>
                            <EligibilityCard
                                phase={phase}
                                gtdActive={gtdActive}
                                fcfsActive={fcfsActive}
                                hasMinted={hasMinted}
                                isTeamWallet={isTeamWallet}
                                teamMintedCount={teamMintedCount}
                                teamMintRemaining={teamMintRemaining}
                                onProofLoaded={handleProofLoaded}
                                onEligibilityLoaded={handleEligibilityLoaded}
                            />

                            {/* Team Quantity Input */}
                            {isTeamWallet && gtdActive && teamMintRemaining > 0 && (
                                <div className="mb-6 p-4 rounded-xl bg-amber-500/5 border border-amber-500/20">
                                    <label className="block text-sm text-amber-400 mb-2">
                                        Select quantity to mint
                                    </label>
                                    <div className="flex items-center gap-3">
                                        <button
                                            onClick={() => setTeamQuantity(Math.max(1, teamQuantity - 1))}
                                            className="w-10 h-10 rounded-lg bg-quintes-surface border border-quintes-border/30 text-quintes-text hover:bg-quintes-surface/80 transition-colors"
                                        >
                                            -
                                        </button>
                                        <input
                                            type="number"
                                            min={1}
                                            max={teamMintRemaining}
                                            value={teamQuantity}
                                            onChange={(e) => {
                                                const val = parseInt(e.target.value) || 1;
                                                setTeamQuantity(Math.min(Math.max(1, val), teamMintRemaining));
                                            }}
                                            className="flex-1 h-10 rounded-lg bg-quintes-surface border border-quintes-border/30 text-center text-quintes-text [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                        />
                                        <button
                                            onClick={() => setTeamQuantity(Math.min(teamMintRemaining, teamQuantity + 1))}
                                            className="w-10 h-10 rounded-lg bg-quintes-surface border border-quintes-border/30 text-quintes-text hover:bg-quintes-surface/80 transition-colors"
                                        >
                                            +
                                        </button>
                                    </div>
                                    <p className="text-xs text-amber-400/70 mt-2">
                                        Max: {teamMintRemaining} NFTs
                                    </p>
                                </div>
                            )}

                            {showAlreadyMinted() && !isTeamWallet ? (
                                <div className="w-full py-4 bg-green-900/10 border border-green-500/30 text-green-400 font-medium rounded-xl text-center">
                                    ✓ You have already minted!
                                </div>
                            ) : (
                                <button
                                    onClick={handleMint}
                                    disabled={isButtonDisabled}
                                    className={`w-full py-4 rounded-xl text-lg font-medium transition-all
                ${isButtonDisabled
                                            ? "bg-quintes-surface text-quintes-muted cursor-not-allowed border border-quintes-border/20"
                                            : "quintes-btn-primary"
                                        }`}
                                >
                                    {getButtonText()}
                                </button>
                            )}
                        </>
                    )}

                    {/* Disconnect Button */}
                    <button
                        onClick={() => disconnect()}
                        className="w-full mt-4 py-2 text-sm text-quintes-muted hover:text-quintes-text transition-colors flex items-center justify-center gap-2"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
                        Disconnect Wallet
                    </button>
                </>
            )}
 
            {/* Transaction Status */}
            <TxStatus
                hash={currentHash}
                isPending={gtdPending || fcfsPending || teamPending}
                isConfirming={gtdConfirming || fcfsConfirming || teamConfirming}
                isSuccess={isSuccess}
                error={currentError}
            />

            {/* Footer Note */}
            <p className="mt-8 text-xs text-center text-quintes-muted">
                {isTeamWallet ? "Team wallets can mint up to 25 NFTs • Gas fees apply" : "1 NFT per wallet across all phases • Gas fees apply"}
            </p>
        </motion.div>
    );
}
