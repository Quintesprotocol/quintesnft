"use client";

import Link from "next/link";
import Image from "next/image";
import { useAccount, useDisconnect } from "wagmi";

export default function Header() {
    const { isConnected, address } = useAccount();
    const { disconnect } = useDisconnect();

    return (
        <header className="w-full py-6 px-6 md:px-12 flex justify-between items-center z-10 relative">
            <div className="flex items-center gap-2">
                {/* Quintes Logo */}
                <Link href="/" className="flex items-center gap-3">
                    <Image
                        src="/logo-light.svg"
                        alt="Quintes"
                        width={36}
                        height={36}
                        className="w-9 h-9"
                    />
                    <span className="text-xl font-display font-semibold tracking-tight text-quintes-text">
                        QUINTES
                    </span>
                </Link>
            </div>
            <nav className="hidden md:flex gap-8 text-sm font-medium text-quintes-muted items-center">
                <Link href="#about" className="hover:text-quintes-text transition-colors">
                    About
                </Link>
                <Link href="#faq" className="hover:text-quintes-text transition-colors">
                    FAQ
                </Link>
                <Link
                    href="https://x.com/Quintesorg"
                    target="_blank"
                    className="hover:text-quintes-text transition-colors"
                >
                    X (Twitter)
                </Link>
                {isConnected && (
                    <button
                        onClick={() => disconnect()}
                        className="bg-quintes-surface border border-quintes-border/30 px-4 py-1.5 rounded-lg text-xs text-quintes-text hover:bg-quintes-surface/80 transition-colors flex items-center gap-2"
                    >
                        <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                        {address?.slice(0, 6)}...{address?.slice(-4)}
                        <span className="text-quintes-muted ml-1">| Disconnect</span>
                    </button>
                )}
            </nav>
            <div className="w-8 h-8 md:hidden" />
        </header>
    );
}
