import { createConfig, http } from "wagmi";
import { mainnet } from "wagmi/chains";
import { getDefaultConfig } from "connectkit";

// Mainnet RPC URL (hardcoded for production stability)
const rpcUrl = "https://eth-mainnet.g.alchemy.com/v2/HxXYMVmwCTrRJTBBw8XC7iuwc8A7sQpm";

// Mainnet is the only supported network.
const targetChain = mainnet;
export const targetChainId = targetChain.id;
const chains = [targetChain] as const;

const transport = http(rpcUrl);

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
