import { createConfig, http } from "wagmi";
import { mainnet } from "wagmi/chains";
import { getDefaultConfig } from "connectkit";

// Use custom RPC URL if provided, otherwise fall back to defaults
const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL;

// Mainnet is the only supported network.
const targetChain = mainnet;
export const targetChainId = targetChain.id;
const chains = [targetChain] as const;

const transport = rpcUrl ? http(rpcUrl) : http();

export const config = createConfig(
    getDefaultConfig({
        // Your dApps chains
        chains,
        transports: {
            [targetChain.id]: transport,
        },

        // Required API Keys
        walletConnectProjectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || "f0e39a65122b99311b30fb9b43f49dc8",

        // Required App Info
        appName: "Quintes Mint",

        // Optional App Info
        appDescription: "Mint your Quintes NFT",
        appUrl: "https://quintes.xyz", // Placeholder
        appIcon: "https://family.co/logo.png", // Placeholder
    })
);
