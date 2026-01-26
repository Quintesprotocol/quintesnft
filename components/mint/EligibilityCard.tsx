"use client";

import { useEffect, useState, useCallback } from "react";
import { useAccount } from "wagmi";
import { MintPhase } from "@/hooks/useMintStatus";

interface WalletEligibility {
    isTeam: boolean;
    isGtdEligible: boolean;
    isFcfsEligible: boolean;
    proof: string[];
}

interface EligibilityCardProps {
    phase: MintPhase;
    gtdActive: boolean;
    fcfsActive: boolean;
    hasMinted: boolean;
    isTeamWallet: boolean;
    teamMintedCount: number;
    teamMintRemaining: number;
    onProofLoaded: (proof: string[], eligible: boolean) => void;
    onEligibilityLoaded: (eligibility: WalletEligibility) => void;
}

export default function EligibilityCard({
    phase,
    gtdActive,
    fcfsActive,
    hasMinted,
    isTeamWallet,
    teamMintedCount,
    teamMintRemaining,
    onProofLoaded,
    onEligibilityLoaded,
}: EligibilityCardProps) {
    const { address, isConnected } = useAccount();
    const [status, setStatus] = useState<"loading" | "loaded" | "idle">("idle");
    const [eligibility, setEligibility] = useState<WalletEligibility>({
        isTeam: false,
        isGtdEligible: false,
        isFcfsEligible: false,
        proof: [],
    });

    const checkEligibility = useCallback(async () => {
        if (!isConnected || !address) {
            setStatus("idle");
            onProofLoaded([], false);
            onEligibilityLoaded({ isTeam: false, isGtdEligible: false, isFcfsEligible: false, proof: [] });
            return;
        }

        setStatus("loading");
        try {
            // Determine which phase to request proof for
            const currentPhase = gtdActive ? "gtd" : fcfsActive ? "fcfs" : "gtd";
            const res = await fetch(`/api/proof?address=${address}&phase=${currentPhase}`);
            const data = await res.json();

            const newEligibility: WalletEligibility = {
                isTeam: data.isTeam || isTeamWallet,
                isGtdEligible: data.isGtdEligible,
                isFcfsEligible: data.isFcfsEligible,
                proof: data.proof || [],
            };

            setEligibility(newEligibility);
            setStatus("loaded");
            onProofLoaded(data.proof || [], data.eligible);
            onEligibilityLoaded(newEligibility);
        } catch (err) {
            console.error("Failed to check eligibility", err);
            setStatus("loaded");
            onProofLoaded([], false);
            onEligibilityLoaded({ isTeam: isTeamWallet, isGtdEligible: false, isFcfsEligible: false, proof: [] });
        }
    }, [address, isConnected, gtdActive, fcfsActive, isTeamWallet, onProofLoaded, onEligibilityLoaded]);

    useEffect(() => {
        checkEligibility();
    }, [checkEligibility]);

    if (!isConnected) return null;

    // Determine the message to display
    const renderMessage = () => {
        const bothPhasesInactive = !gtdActive && !fcfsActive;
        const isTeam = eligibility.isTeam || isTeamWallet;

        // Loading state
        if (status === "loading") {
            return (
                <div className="flex items-center gap-2 text-quintes-muted">
                    <div className="w-2 h-2 rounded-full bg-quintes-muted animate-pulse" />
                    <span>Checking eligibility...</span>
                </div>
            );
        }

        // ========== TEAM WALLET ==========
        if (isTeam) {
            // Team wallet - both phases inactive (pre-launch)
            if (bothPhasesInactive) {
                return (
                    <div className="flex items-center gap-2 text-amber-400">
                        <div className="w-2 h-2 rounded-full bg-amber-400" />
                        <span>You are eligible to mint 25 NFTs once minting phase begins</span>
                    </div>
                );
            }

            // Team wallet - GTD or FCFS phase active
            if (teamMintRemaining > 0) {
                return (
                    <div className="flex items-center gap-2 text-amber-400">
                        <div className="w-2 h-2 rounded-full bg-amber-400" />
                        <span>Team Wallet • {teamMintRemaining} NFTs remaining ({teamMintedCount}/25 minted)</span>
                    </div>
                );
            } else {
                return (
                    <div className="flex items-center gap-2 text-green-400">
                        <div className="w-2 h-2 rounded-full bg-green-400" />
                        <span>You have minted your full team allocation</span>
                    </div>
                );
            }
        }

        // ========== REGULAR WALLETS ==========

        // Already minted
        if (hasMinted) {
            return (
                <div className="flex items-center gap-2 text-green-400">
                    <div className="w-2 h-2 rounded-full bg-green-400" />
                    <span>You have minted your Quintes NFT</span>
                </div>
            );
        }

        // Both phases inactive (pre-launch)
        if (bothPhasesInactive) {
            if (eligibility.isGtdEligible) {
                return (
                    <div className="flex items-center gap-2 text-green-400">
                        <div className="w-2 h-2 rounded-full bg-green-400" />
                        <span>You are eligible for GTD minting</span>
                    </div>
                );
            }
            if (eligibility.isFcfsEligible) {
                return (
                    <div className="flex items-center gap-2 text-blue-400">
                        <div className="w-2 h-2 rounded-full bg-blue-400" />
                        <span>You are eligible for FCFS minting</span>
                    </div>
                );
            }
            return (
                <div className="flex items-center gap-2 text-quintes-muted">
                    <div className="w-2 h-2 rounded-full bg-quintes-muted" />
                    <span>You are not eligible for NFT mint</span>
                </div>
            );
        }

        // GTD Phase Active
        if (gtdActive) {
            if (eligibility.isGtdEligible) {
                return (
                    <div className="flex items-center gap-2 text-green-400">
                        <div className="w-2 h-2 rounded-full bg-green-400" />
                        <span>You are GTD-allowlisted • Ready to mint</span>
                    </div>
                );
            }
            if (eligibility.isFcfsEligible) {
                return (
                    <div className="flex items-center gap-2 text-blue-400">
                        <div className="w-2 h-2 rounded-full bg-blue-400" />
                        <span>You can mint during FCFS phase</span>
                    </div>
                );
            }
            return (
                <div className="flex items-center gap-2 text-quintes-muted">
                    <div className="w-2 h-2 rounded-full bg-quintes-muted" />
                    <span>You are not eligible for NFT mint</span>
                </div>
            );
        }

        // FCFS Phase Active
        if (fcfsActive) {
            if (eligibility.isFcfsEligible) {
                return (
                    <div className="flex items-center gap-2 text-green-400">
                        <div className="w-2 h-2 rounded-full bg-green-400" />
                        <span>You are FCFS-allowlisted • Ready to mint</span>
                    </div>
                );
            }
            return (
                <div className="flex items-center gap-2 text-quintes-muted">
                    <div className="w-2 h-2 rounded-full bg-quintes-muted" />
                    <span>You are not eligible for NFT mint</span>
                </div>
            );
        }

        // Paused state
        return (
            <div className="flex items-center gap-2 text-quintes-muted">
                <div className="w-2 h-2 rounded-full bg-quintes-muted" />
                <span>Minting is currently paused</span>
            </div>
        );
    };

    return (
        <div className="mb-6 p-4 rounded-xl bg-quintes-surface/50 border border-quintes-border/20 text-sm">
            {renderMessage()}
        </div>
    );
}
