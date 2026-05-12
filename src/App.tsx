import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { MainLayout } from "@/components/layout/MainLayout";
import Dashboard from "./pages/Dashboard";
import Applications from "./pages/Applications";
import Documents from "./pages/Documents";
import DocumentReview from "./pages/DocumentReview";
import Transactions from "./pages/Transactions";
import AuditSampling from "./pages/AuditSampling";
import Providers from "./pages/Providers";
import Reports from "./pages/Reports";
import EmailIntake from "./pages/EmailIntake";
import BulkUpload from "./pages/BulkUpload";
import Admin from "./pages/Admin";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/auth" element={<Auth />} />
            <Route element={
              <ProtectedRoute>
                <MainLayout />
              </ProtectedRoute>
            }>
              <Route path="/" element={<Dashboard />} />
              <Route path="/applications" element={<Applications />} />
              <Route path="/documents" element={<Documents />} />
              <Route path="/document-review" element={<DocumentReview />} />
              <Route path="/transactions" element={<Transactions />} />
              <Route path="/audit" element={<AuditSampling />} />
              <Route path="/providers" element={<Providers />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/email-intake" element={<EmailIntake />} />
              <Route path="/bulk-upload" element={<BulkUpload />} />
              <Route path="/admin" element={<Admin />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
