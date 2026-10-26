import { ReactNode, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Home, Users, Network, BarChart3, User, Menu, Bug, Info } from "lucide-react";
import logo from "@/assets/logo.png";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import ParticleBackground from "@/components/ParticleBackground";
import { NotificationBell } from "@/components/NotificationBell";
import { ReportIssueDialog } from "@/components/ReportIssueDialog";
import { CohortSelector } from "@/components/CohortSelector";

interface LayoutProps {
  children: ReactNode;
}

const navItems = [
  { path: "/", label: "בית", icon: Home },
  { path: "/network-view", label: "רשת הקהילה", icon: Network },
  { path: "/network", label: "הרשת שלי", icon: Users },
  { path: "/analytics", label: "תובנות", icon: BarChart3 },
  { path: "/profile", label: "פרופיל", icon: User },
];

export function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen gradient-mesh relative">
      <ParticleBackground />
      <div className="sticky top-0 z-[60] w-full bg-accent text-accent-foreground text-center text-xs font-medium py-1" role="note">
        דמו – נתונים לדוגמה
      </div>
      {/* Mobile Header */}
      <header className="sticky top-0 z-50 glass-strong md:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <img 
              src={logo} 
              alt="תרבות בונה מקום" 
              className="h-10 w-10 rounded-full object-cover"
            />
            <h1 className="text-xl font-bold text-gradient">מחוברות</h1>
          </div>
          <div className="flex items-center gap-1">
            <NotificationBell />
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="hover:bg-primary/10">
                  <Menu className="h-5 w-5" />
                </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72 gradient-sidebar border-l-0">
              <div className="flex items-center gap-2 mb-4">
                <img 
                  src={logo} 
                  alt="תרבות בונה מקום" 
                  className="h-12 w-12 rounded-full object-cover"
                />
                <div>
                  <h2 className="text-lg font-bold text-sidebar-foreground">מחוברות</h2>
                  <p className="text-xs text-sidebar-foreground/60">רשת קהילת ״תרבות בונה מקום״</p>
                </div>
              </div>
              {/* Cohort Selector for Mobile */}
              <div className="mb-6">
                <CohortSelector />
              </div>
              <nav className="flex flex-col gap-2 flex-1">
                {navItems.map((item) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-4 py-3 text-base font-medium transition-all duration-300",
                      location.pathname === item.path
                        ? "gradient-primary text-primary-foreground shadow-glow-primary"
                        : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground",
                    )}
                  >
                    <item.icon className="h-5 w-5" />
                    {item.label}
                  </Link>
                ))}
              </nav>
              <div className="mt-auto pt-4 border-t border-sidebar-border/30 space-y-3">
                <Link
                  to="/about"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 w-full px-3 py-2 text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent rounded-lg transition-colors"
                >
                  <Info className="h-4 w-4" />
                  אודות
                </Link>
                <ReportIssueDialog
                  trigger={
                    <Button variant="ghost" size="sm" className="w-full gap-2 text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent">
                      <Bug className="h-4 w-4" />
                      דווח על תקלה
                    </Button>
                  }
                />
                <div className="text-center">
                  <p className="text-xs text-sidebar-foreground/50">
                    נוצר ע״י Guy Kornblit
                  </p>
                  <a 
                    href="mailto:guykornblit@gmail.com" 
                    className="text-xs text-sidebar-foreground/40 hover:text-sidebar-foreground/70 transition-colors"
                  >
                    guykornblit@gmail.com
                  </a>
                </div>
              </div>
            </SheetContent>
          </Sheet>
          </div>
        </div>
      </header>

      {/* Desktop Sidebar */}
      <aside className="fixed right-0 top-0 z-40 hidden h-screen w-72 gradient-sidebar border-l border-sidebar-border/50 md:block">
        <div className="flex h-full flex-col">
          <div className="border-b border-sidebar-border/30 p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img 
                  src={logo} 
                  alt="תרבות בונה מקום" 
                  className="h-14 w-14 rounded-full object-cover"
                />
                <div>
                  <h1 className="text-2xl font-bold text-sidebar-foreground">מחוברות</h1>
                  <p className="text-sm text-sidebar-foreground/60">רשת קהילת ״תרבות בונה מקום״</p>
                </div>
              </div>
              <NotificationBell className="text-sidebar-foreground" />
            </div>
            {/* Cohort Selector */}
            <div className="mt-4">
              <CohortSelector />
            </div>
          </div>
          <nav className="flex-1 p-4">
            <div className="flex flex-col gap-2">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={cn(
                    "group flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-medium transition-all duration-300",
                    location.pathname === item.path
                      ? "gradient-primary text-primary-foreground shadow-glow-primary"
                      : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground",
                  )}
                >
                  <item.icon
                    className={cn(
                      "h-5 w-5 transition-transform duration-300",
                      location.pathname !== item.path && "group-hover:scale-110",
                    )}
                  />
                  {item.label}
                </Link>
              ))}
            </div>
          </nav>

          {/* About link, Report issue and creator credit */}
          <div className="p-4 border-t border-sidebar-border/30 space-y-3 relative z-10">
            <Link
              to="/about"
              className="flex items-center gap-2 w-full px-3 py-2 text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent rounded-lg transition-colors"
            >
              <Info className="h-4 w-4" />
              אודות
            </Link>
            <ReportIssueDialog
              trigger={
                <Button variant="ghost" size="sm" className="w-full gap-2 text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent">
                  <Bug className="h-4 w-4" />
                  דווח על תקלה
                </Button>
              }
            />
            <div className="text-center">
              <p className="text-xs text-sidebar-foreground/50">
                נוצר ע״י Guy Kornblit
              </p>
              <a 
                href="mailto:guykornblit@gmail.com" 
                className="text-xs text-sidebar-foreground/40 hover:text-sidebar-foreground/70 transition-colors"
              >
                guykornblit@gmail.com
              </a>
            </div>
          </div>

          {/* Decorative gradient orb */}
          <div className="absolute bottom-0 left-0 right-0 h-40 pointer-events-none overflow-hidden">
            <div className="absolute -bottom-20 left-1/2 -translate-x-1/2 w-60 h-60 rounded-full bg-gradient-to-t from-primary/20 to-transparent blur-3xl" />
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="md:mr-72">
        <div className="container max-w-4xl py-6 px-4 pb-24 md:pb-6">
          {children}
          
          {/* Page footer credit - visible on desktop */}
          <footer className="mt-12 pt-6 border-t border-border/30 text-center hidden md:block">
            <p className="text-xs text-muted-foreground/50">
              נוצר ע״י Guy Kornblit • <a href="mailto:guykornblit@gmail.com" className="hover:text-muted-foreground transition-colors">guykornblit@gmail.com</a>
            </p>
          </footer>
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 glass-strong border-t border-border/50 md:hidden">
        <div className="flex items-center justify-around py-2 px-2">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex flex-col items-center gap-1 px-4 py-2 rounded-xl text-xs transition-all duration-300",
                location.pathname === item.path
                  ? "text-primary bg-primary/10"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <item.icon
                className={cn("h-5 w-5 transition-all duration-300", location.pathname === item.path && "scale-110")}
              />
              <span className="font-medium">{item.label}</span>
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
