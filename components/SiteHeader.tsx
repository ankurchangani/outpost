"use client";
import Image from "next/image";
import Link from "next/link";
import React, { useEffect, useRef, useState } from "react";
import {
    Show,
    SignInButton,
    SignUpButton,
    UserButton,
    OrganizationSwitcher,
    useAuth,
} from "@clerk/nextjs";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Menu, X } from "lucide-react";
import { Button } from "./ui/button";

gsap.registerPlugin(useGSAP);

const NAV_LINKS = [
    { href: "#product", label: "Product" },
    { href: "#how-it-works", label: "How it works" },
    { href: "#pricing", label: "Pricing" },
] as const;

const CTA_MOTION =
    "inline-flex transition-transform duration-200 ease-out hover:-translate-y-px hover:scale-[1.025] active:scale-[0.97] motion-reduce:transform-none motion-reduce:transition-none";

const SCROLL_THRESHOLD = 24;

const SiteHeader = () => {
    const pathname = usePathname();
    const { isSignedIn } = useAuth();
    const isLandingPage = pathname === "/";

    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const menuOpen = isLandingPage && isMobileMenuOpen;

    const headerRef = useRef<HTMLElement>(null);
    const scrolledBgRef = useRef<HTMLSpanElement>(null);
    const progressRef = useRef<HTMLSpanElement>(null);
    const mobileMenuRef = useRef<HTMLDivElement>(null);
    const mobileToggleRef = useRef<HTMLButtonElement>(null);
    const isScrolledRef = useRef(false);
    const hasInteractedMenuRef = useRef(false);

    const closeMenu = () => setIsMobileMenuOpen(false);
    const toggleMenu = () => {
        hasInteractedMenuRef.current = true;
        setIsMobileMenuOpen((prev) => !prev);
    };

    // Dismiss mobile menu on Escape, outside click, or desktop resize.
    useEffect(() => {
        if (!menuOpen) return;

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setIsMobileMenuOpen(false);
                mobileToggleRef.current?.focus();
            }
        };
        const onPointerDown = (e: PointerEvent) => {
            if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
                setIsMobileMenuOpen(false);
            }
        };
        const mq = window.matchMedia("(min-width: 768px)");
        const onResize = (e: MediaQueryListEvent) => {
            if (e.matches) setIsMobileMenuOpen(false);
        };

        document.addEventListener("keydown", onKeyDown);
        document.addEventListener("pointerdown", onPointerDown);
        mq.addEventListener("change", onResize);

        return () => {
            document.removeEventListener("keydown", onKeyDown);
            document.removeEventListener("pointerdown", onPointerDown);
            mq.removeEventListener("change", onResize);
        };
    }, [menuOpen]);

    // Scoped entrance timeline & rAF-throttled scroll polish (auto-reverted by useGSAP).
    const { contextSafe } = useGSAP(
        () => {
            const header = headerRef.current;
            const scrolledBg = scrolledBgRef.current;
            const progressBar = progressRef.current;
            if (!header) return;

            const mm = gsap.matchMedia();
            const setProgress = progressBar
                ? gsap.quickSetter(progressBar, "scaleX")
                : null;

            const bindScroll = (allowMotion: boolean) => {
                const update = (instant: boolean) => {
                    const y = window.scrollY;
                    const scrolled = y > SCROLL_THRESHOLD;

                    if (scrolledBg && scrolled !== isScrolledRef.current) {
                        isScrolledRef.current = scrolled;
                        if (instant || !allowMotion) {
                            gsap.set(scrolledBg, { opacity: scrolled ? 1 : 0 });
                        } else {
                            gsap.to(scrolledBg, {
                                opacity: scrolled ? 1 : 0,
                                duration: 0.25,
                                ease: "power2.out",
                                overwrite: "auto",
                            });
                        }
                    }

                    if (setProgress) {
                        const max =
                            document.documentElement.scrollHeight - window.innerHeight;
                        setProgress(max > 0 ? Math.min(Math.max(y / max, 0), 1) : 0);
                    }
                };

                let ticking = false;
                const onScroll = () => {
                    if (ticking) return;
                    ticking = true;
                    requestAnimationFrame(() => {
                        update(false);
                        ticking = false;
                    });
                };

                update(true);
                window.addEventListener("scroll", onScroll, { passive: true });
                window.addEventListener("resize", onScroll, { passive: true });

                return () => {
                    window.removeEventListener("scroll", onScroll);
                    window.removeEventListener("resize", onScroll);
                };
            };

            mm.add("(prefers-reduced-motion: no-preference)", () => {
                const tl = gsap.timeline({
                    defaults: {
                        ease: "power3.out",
                        clearProps: "transform,opacity,visibility",
                    },
                });

                tl.from(header, { y: -12, autoAlpha: 0, duration: 0.42 })
                    .from("[data-header-logo]", { y: -6, autoAlpha: 0, duration: 0.34 }, "-=0.28");

                if (header.querySelector("[data-nav-item]")) {
                    tl.from(
                        "[data-nav-item]",
                        { y: -6, autoAlpha: 0, duration: 0.3, stagger: 0.05 },
                        "-=0.24"
                    );
                }

                tl.from("[data-header-actions]", { y: -6, autoAlpha: 0, duration: 0.32 }, "-=0.22");

                return bindScroll(true);
            });

            mm.add("(prefers-reduced-motion: reduce)", () => bindScroll(false));
        },
        { scope: headerRef }
    );

    // Smooth mobile menu open/close stagger (revertOnUpdate: false allows mid-toggle reversal; still reverts on unmount).
    useGSAP(
        () => {
            const panel = mobileMenuRef.current;
            if (!panel || !isLandingPage) return;

            const items = panel.querySelectorAll<HTMLElement>("[data-mobile-nav-item]");
            const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

            if (!hasInteractedMenuRef.current && !menuOpen) {
                gsap.set(panel, { display: "none", autoAlpha: 0, y: -10 });
                gsap.set(items, { autoAlpha: 0, x: -10 });
                return;
            }

            gsap.killTweensOf([panel, ...items]);

            if (menuOpen) {
                if (panel.style.display === "none") {
                    gsap.set(panel, { display: "block", autoAlpha: 0, y: -10 });
                    gsap.set(items, { autoAlpha: 0, x: -10 });
                }
                if (reduced) {
                    gsap.set(panel, { display: "block", autoAlpha: 1, y: 0 });
                    gsap.set(items, { autoAlpha: 1, x: 0 });
                    return;
                }
                gsap.timeline({ defaults: { ease: "power3.out" } })
                    .to(panel, { autoAlpha: 1, y: 0, duration: 0.26 })
                    .to(items, { autoAlpha: 1, x: 0, duration: 0.22, stagger: 0.05 }, "-=0.16");
            } else {
                if (reduced) {
                    gsap.set(panel, { display: "none", autoAlpha: 0, y: -10 });
                    return;
                }
                gsap.timeline({
                    onComplete: () => {
                        gsap.set(panel, { display: "none" });
                    },
                })
                    .to(items, {
                        autoAlpha: 0,
                        x: -6,
                        duration: 0.12,
                        stagger: { each: 0.025, from: "end" },
                        ease: "power2.in",
                    })
                    .to(panel, { autoAlpha: 0, y: -8, duration: 0.18, ease: "power2.in" }, "-=0.06");
            }
        },
        {
            scope: headerRef,
            dependencies: [menuOpen, isLandingPage],
            revertOnUpdate: false,
        }
    );

    // Left-to-right GSAP underline animation with reduced-motion check.
    const animateUnderline = contextSafe(
        (target: EventTarget | null, show: boolean) => {
            if (!(target instanceof HTMLElement)) return;
            if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

            const line = target.querySelector<HTMLElement>("[data-nav-underline]");
            if (!line) return;

            gsap.killTweensOf(line);
            if (show) {
                gsap.set(line, { transformOrigin: "left center" });
                gsap.to(line, { scaleX: 1, duration: 0.26, ease: "power3.out" });
            } else {
                gsap.set(line, { transformOrigin: "right center" });
                gsap.to(line, { scaleX: 0, duration: 0.2, ease: "power2.in" });
            }
        }
    );

    return (
        <header
            ref={headerRef}
            className="fixed inset-x-0 top-0 z-20 flex h-18 items-center justify-between border-b border-white/6 bg-background/70 px-6 backdrop-blur-md md:px-10"
        >
            <span
                ref={scrolledBgRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10 border-b border-white/12 bg-background/90 opacity-0 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.55)]"
            />
            <span
                ref={progressRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 bg-linear-to-r from-primary/40 via-primary to-primary/40"
            />

            <Link
                href={isSignedIn && !isLandingPage ? "/dashboard" : "/"}
                data-header-logo
                onClick={closeMenu}
                className="flex items-center transition-transform duration-200 ease-out hover:scale-[1.03] motion-reduce:transform-none motion-reduce:transition-none"
            >
                <Image
                    src="/brand/logo-navbar-dark.png"
                    alt="Outpost"
                    width={314}
                    height={160}
                    className="h-9 w-auto"
                />
            </Link>

            {isLandingPage && (
                <nav
                    aria-label="Primary"
                    className="hidden items-center gap-8 text-sm text-muted-foreground md:flex"
                >
                    {NAV_LINKS.map(({ href, label }) => (
                        <Link
                            key={href}
                            href={href}
                            data-nav-item
                            onPointerEnter={(e) => animateUnderline(e.currentTarget, true)}
                            onPointerLeave={(e) => animateUnderline(e.currentTarget, false)}
                            onFocus={(e) => animateUnderline(e.currentTarget, true)}
                            onBlur={(e) => animateUnderline(e.currentTarget, false)}
                            className="relative py-1 transition-colors hover:text-foreground"
                        >
                            {label}
                            <span
                                data-nav-underline
                                aria-hidden="true"
                                className="pointer-events-none absolute bottom-0 left-0 h-[1.5px] w-full origin-left scale-x-0 rounded-full bg-primary"
                            />
                        </Link>
                    ))}
                </nav>
            )}

            <div data-header-actions className="flex items-center gap-3">
                <Show when="signed-out">
                    <span className={CTA_MOTION}>
                        <SignInButton mode="modal">
                            <Button variant="ghost" size="sm">
                                Sign in
                            </Button>
                        </SignInButton>
                    </span>
                    <span className={CTA_MOTION}>
                        <SignUpButton mode="modal">
                            <Button size="sm">Get Started</Button>
                        </SignUpButton>
                    </span>
                </Show>

                <Show when="signed-in">
                    <OrganizationSwitcher
                        afterCreateOrganizationUrl="/dashboard"
                        afterSelectOrganizationUrl="/dashboard"
                    />
                    {isLandingPage && (
                        <span className={CTA_MOTION}>
                            <Button onClick={closeMenu}>
                                <Link href="dashboard">Dashboard</Link>
                            </Button>
                        </span>
                    )}
                    <UserButton />
                </Show>

                {isLandingPage && (
                    <Button
                        ref={mobileToggleRef}
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className="relative md:hidden"
                        aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
                        aria-expanded={menuOpen}
                        aria-controls="mobile-nav"
                        onClick={toggleMenu}
                    >
                        <Menu
                            aria-hidden="true"
                            className={`transition-all duration-200 motion-reduce:transition-none ${
                                menuOpen
                                    ? "scale-75 rotate-90 opacity-0"
                                    : "scale-100 rotate-0 opacity-100"
                            }`}
                        />
                        <X
                            aria-hidden="true"
                            className={`absolute transition-all duration-200 motion-reduce:transition-none ${
                                menuOpen
                                    ? "scale-100 rotate-0 opacity-100"
                                    : "scale-75 -rotate-90 opacity-0"
                            }`}
                        />
                    </Button>
                )}
            </div>

            {isLandingPage && (
                <div
                    ref={mobileMenuRef}
                    id="mobile-nav"
                    aria-hidden={!menuOpen}
                    style={{ display: "none" }}
                    className="absolute inset-x-0 top-full border-b border-white/10 bg-background/95 px-6 py-4 shadow-[0_18px_40px_-16px_rgba(0,0,0,0.7)] backdrop-blur-xl md:hidden"
                >
                    <nav
                        aria-label="Mobile"
                        className="flex flex-col gap-1 text-sm text-muted-foreground"
                    >
                        {NAV_LINKS.map(({ href, label }) => (
                            <Link
                                key={href}
                                href={href}
                                data-mobile-nav-item
                                tabIndex={menuOpen ? 0 : -1}
                                onClick={closeMenu}
                                className="rounded-md px-3 py-2.5 transition-colors hover:bg-white/5 hover:text-foreground"
                            >
                                {label}
                            </Link>
                        ))}
                    </nav>
                </div>
            )}
        </header>
    );
};

export default SiteHeader;
