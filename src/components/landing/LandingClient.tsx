"use client";

import * as React from "react";
import Link from "next/link";
import { Menu, X, LogIn, UserCheck } from "lucide-react";

const NAV_LINKS = [
  { label: "Beranda", href: "#beranda" },
  { label: "Fitur Sistem", href: "#fitur" },
  { label: "Cara Kerja", href: "#cara-kerja" },
  { label: "Keamanan", href: "#keamanan" },
];

export const LandingHeader: React.FC = () => {
  const [menuOpen, setMenuOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-[#E9E3EF]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand — Official Pemuda GMIM Logo */}
        <Link href="/" className="flex items-center gap-2.5 min-w-0">
          <img
            src="/images/logo-pemuda-gmim.png"
            alt="Logo Pemuda GMIM"
            className="w-9 h-9 rounded-full object-contain bg-white border border-[#D8C8EC] p-0.5 flex-shrink-0"
          />
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#43236B] leading-tight truncate">
              Pemuda GMIM
            </p>
            <p className="text-[10px] font-medium text-[#746B7D] uppercase tracking-wider truncate">
              Finance Platform
            </p>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-6" aria-label="Navigasi Utama">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-[#52485C] hover:text-[#43236B] transition"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden md:flex items-center gap-2.5">
          <Link
            href="/anggota-portal"
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl text-sm font-semibold text-[#43236B] bg-[#F0EBF6] hover:bg-[#D8C8EC]/60 transition"
          >
            <UserCheck className="w-4 h-4" />
            Portal Anggota
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl text-sm font-semibold text-white bg-[#43236B] hover:bg-[#302047] transition shadow-sm"
          >
            <LogIn className="w-4 h-4" />
            Masuk
          </Link>
        </div>

        {/* Mobile Hamburger */}
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-xl text-[#43236B] hover:bg-[#F0EBF6] transition"
          aria-label={menuOpen ? "Tutup menu" : "Buka menu"}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {menuOpen && (
        <div className="md:hidden border-t border-[#E9E3EF] bg-white px-4 py-4 space-y-2 shadow-lg">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMenuOpen(false)}
              className="flex items-center h-11 px-3 rounded-xl text-sm font-medium text-[#241B2D] hover:bg-[#F0EBF6] hover:text-[#43236B] transition"
            >
              {item.label}
            </a>
          ))}
          <div className="pt-2 grid grid-cols-1 gap-2 border-t border-[#E9E3EF]">
            <Link
              href="/anggota-portal"
              onClick={() => setMenuOpen(false)}
              className="inline-flex items-center justify-center gap-2 h-11 px-4 rounded-xl text-sm font-semibold text-[#43236B] bg-[#F0EBF6]"
            >
              <UserCheck className="w-4 h-4" />
              Portal Anggota
            </Link>
            <Link
              href="/login"
              onClick={() => setMenuOpen(false)}
              className="inline-flex items-center justify-center gap-2 h-11 px-4 rounded-xl text-sm font-semibold text-white bg-[#43236B]"
            >
              <LogIn className="w-4 h-4" />
              Masuk ke Sistem
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};
