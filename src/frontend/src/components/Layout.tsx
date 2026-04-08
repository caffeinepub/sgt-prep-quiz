import type { LocalScore } from "@/types";
import { Link } from "@tanstack/react-router";
import { BookOpen, Clock, Shield, Star } from "lucide-react";
import type { ReactNode } from "react";

interface LayoutProps {
  children: ReactNode;
  localScore?: LocalScore | null;
}

export function Layout({ children, localScore }: LayoutProps) {
  const year = new Date().getFullYear();
  const hostname =
    typeof window !== "undefined" ? window.location.hostname : "";
  const utmLink = `https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(hostname)}`;

  const totalAnswered = localScore?.total ?? 0;
  const totalCorrect = localScore?.correct ?? 0;
  const pct =
    totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header
        className="sticky top-0 z-50 bg-card border-b border-primary/30 shadow-elevated"
        data-ocid="app-header"
        style={{ borderBottom: "2px solid oklch(0.52 0.24 265 / 0.5)" }}
      >
        <div className="max-w-2xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          {/* Brand */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-primary/10 border-2 border-primary flex items-center justify-center flex-shrink-0">
              <Shield className="w-5 h-5 text-primary" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display font-bold text-foreground text-base leading-tight tracking-tight truncate">
                  SGT Prep Quiz
                </span>
              </div>
              <p className="text-label text-muted-foreground text-[10px] leading-none mt-0.5">
                NYPD Patrol Guide
              </p>
            </div>
          </div>

          {/* Nav + Score */}
          <div className="flex items-center gap-3 flex-shrink-0">
            {/* Score display */}
            {totalAnswered > 0 && (
              <div
                className="flex items-center gap-2 bg-muted/60 border border-border px-3 py-1.5 rounded-md"
                data-ocid="score-display"
              >
                <Star className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                <span className="font-mono text-sm font-bold text-foreground">
                  {totalCorrect}
                  <span className="text-muted-foreground font-normal">
                    /{totalAnswered}
                  </span>
                </span>
                <span className="text-label text-accent text-[10px]">
                  {pct}%
                </span>
              </div>
            )}

            {/* History nav link */}
            <Link
              to="/history"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors duration-150 text-sm font-medium"
              activeProps={{ className: "text-primary bg-primary/10" }}
              data-ocid="nav-history"
              aria-label="View history"
            >
              <Clock className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">History</span>
            </Link>

            {/* Quiz nav link */}
            <Link
              to="/"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors duration-150 text-sm font-medium"
              activeProps={{ className: "text-primary bg-primary/10" }}
              data-ocid="nav-quiz"
              aria-label="Take quiz"
            >
              <BookOpen className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Quiz</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 flex flex-col" data-ocid="main-content">
        {children}
      </main>

      {/* Footer */}
      <footer
        className="bg-card border-t border-border py-4 mt-8"
        data-ocid="app-footer"
      >
        <div className="max-w-2xl mx-auto px-4 flex items-center justify-center">
          <p className="text-xs text-muted-foreground text-center">
            © {year}.{" "}
            <a
              href={utmLink}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-foreground transition-colors duration-200 underline underline-offset-2"
            >
              Built with love using caffeine.ai
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
