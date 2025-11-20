import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Upload from "./pages/Upload";
import Hollowvue from "./pages/Hollowvue";
import ProfileSettings from "./components/ProfileSettings";
import MyVideos from "./pages/MyVideos";
import Moderation from "./pages/Moderation";
import ModerationLogin from "./pages/ModerationLogin";
import NotFound from "./pages/NotFound";
import { UserThemeProvider } from "./components/UserThemeProvider";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <UserThemeProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/upload" element={<Upload />} />
            <Route path="/hollowvue" element={<Hollowvue />} />
            <Route path="/profile" element={<ProfileSettings />} />
            <Route path="/my-videos" element={<MyVideos />} />
            <Route path="/moderation-login" element={<ModerationLogin />} />
            <Route path="/moderation" element={<Moderation />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </UserThemeProvider>
  </QueryClientProvider>
);

export default App;
