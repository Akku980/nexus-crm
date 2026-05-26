import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  Users, 
  Target, 
  Trello, 
  BarChart3, 
  CheckSquare, 
  Sparkles,
  LogOut,
  Menu
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

const navItems = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Customers", href: "/customers", icon: Users },
  { name: "Leads", href: "/leads", icon: Target },
  { name: "Pipeline", href: "/pipeline", icon: Trello },
  { name: "Analytics", href: "/analytics", icon: BarChart3 },
  { name: "Tasks", href: "/tasks", icon: CheckSquare },
  { name: "AI Insights", href: "/ai", icon: Sparkles },
];

export default function AppLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { user, logout } = useAuth();

  const NavLinks = () => (
    <>
      {navItems.map((item) => (
        <Link key={item.href} href={item.href}>
          <a className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
            location === item.href 
              ? "bg-primary/10 text-primary font-medium" 
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          }`}>
            <item.icon className="h-5 w-5" />
            {item.name}
          </a>
        </Link>
      ))}
    </>
  );

  return (
    <div className="min-h-screen flex w-full bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 flex-col border-r bg-card px-4 py-6">
        <div className="flex items-center gap-2 px-2 mb-8 text-primary">
          <Target className="h-6 w-6" />
          <span className="text-xl font-bold tracking-tight">Nexus CRM</span>
        </div>
        
        <nav className="flex-1 flex flex-col gap-1">
          <NavLinks />
        </nav>

        <div className="mt-auto border-t pt-4">
          <div className="flex items-center gap-3 px-3 py-2 mb-2">
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold">
              {user?.name?.charAt(0) || "U"}
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-medium leading-none">{user?.name}</span>
              <span className="text-xs text-muted-foreground">{user?.email}</span>
            </div>
          </div>
          <Button variant="ghost" className="w-full justify-start text-muted-foreground" onClick={logout}>
            <LogOut className="h-4 w-4 mr-2" />
            Logout
          </Button>
        </div>
      </aside>

      {/* Mobile Header & Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="md:hidden flex items-center justify-between h-14 border-b px-4 bg-card">
          <div className="flex items-center gap-2 text-primary">
            <Target className="h-5 w-5" />
            <span className="font-bold">Nexus</span>
          </div>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 p-0">
              <div className="flex flex-col h-full px-4 py-6">
                <div className="flex items-center gap-2 px-2 mb-8 text-primary">
                  <Target className="h-6 w-6" />
                  <span className="text-xl font-bold">Nexus CRM</span>
                </div>
                <nav className="flex-1 flex flex-col gap-1">
                  <NavLinks />
                </nav>
                <div className="mt-auto border-t pt-4">
                  <Button variant="ghost" className="w-full justify-start text-muted-foreground" onClick={logout}>
                    <LogOut className="h-4 w-4 mr-2" />
                    Logout
                  </Button>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </header>

        <main className="flex-1 overflow-auto p-4 md:p-8">
          <div className="max-w-7xl mx-auto h-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
