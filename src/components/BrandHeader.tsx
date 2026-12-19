import Link from "next/link";
import Image from "next/image";
import { ThemeToggle } from "./ThemeToggle";

interface BrandHeaderProps {
  rightSlot?: React.ReactNode;
}

export function BrandHeader({ rightSlot }: BrandHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-page)]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF2E7A] rounded-xl"
        >
          <Image
            src="/logo.svg"
            alt="Flechazo IG"
            width={156}
            height={38}
            priority
            className="h-9 w-auto"
          />
        </Link>
        <div className="flex items-center gap-2 sm:gap-3">
          {rightSlot}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
