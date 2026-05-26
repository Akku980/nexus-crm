import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import NotFound from "@/pages/not-found";

// Pages
import Login from "@/pages/login";
import Register from "@/pages/register";
import Dashboard from "@/pages/dashboard";
import Customers from "@/pages/customers";
import CustomerDetail from "@/pages/customer-detail";
import Leads from "@/pages/leads";
import Pipeline from "@/pages/pipeline";
import Analytics from "@/pages/analytics";
import Tasks from "@/pages/tasks";
import AiInsights from "@/pages/ai";
import AppLayout from "@/components/layout/app-layout";

const queryClient = new QueryClient();

function ProtectedRoute({ component: Component, ...rest }: any) {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  if (isLoading) {
    return <div className="flex h-screen w-full items-center justify-center">Loading...</div>;
  }

  if (!user) {
    setLocation("/login");
    return null;
  }

  return (
    <AppLayout>
      <Component {...rest} />
    </AppLayout>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      
      <Route path="/">
        {(params) => <ProtectedRoute component={Dashboard} params={params} />}
      </Route>
      <Route path="/customers">
        {(params) => <ProtectedRoute component={Customers} params={params} />}
      </Route>
      <Route path="/customers/:id">
        {(params) => <ProtectedRoute component={CustomerDetail} params={params} />}
      </Route>
      <Route path="/leads">
        {(params) => <ProtectedRoute component={Leads} params={params} />}
      </Route>
      <Route path="/pipeline">
        {(params) => <ProtectedRoute component={Pipeline} params={params} />}
      </Route>
      <Route path="/analytics">
        {(params) => <ProtectedRoute component={Analytics} params={params} />}
      </Route>
      <Route path="/tasks">
        {(params) => <ProtectedRoute component={Tasks} params={params} />}
      </Route>
      <Route path="/ai">
        {(params) => <ProtectedRoute component={AiInsights} params={params} />}
      </Route>
      
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <Router />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
