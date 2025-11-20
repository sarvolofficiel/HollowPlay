import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

interface ThemePreferences {
  primary: string;
  secondary: string;
  accent: string;
}

export const UserThemeProvider = ({ children }: { children: React.ReactNode }) => {
  useEffect(() => {
    loadAndApplyUserTheme();

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      loadAndApplyUserTheme();
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const loadAndApplyUserTheme = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      // Reset to default theme if not logged in
      applyTheme({
        primary: "262 83% 58%",
        secondary: "328 86% 70%",
        accent: "217 91% 60%"
      });
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("theme_preferences")
      .eq("id", user.id)
      .maybeSingle();

    if (profile?.theme_preferences && typeof profile.theme_preferences === 'object' && !Array.isArray(profile.theme_preferences)) {
      const prefs = profile.theme_preferences as unknown as ThemePreferences;
      applyTheme(prefs);
    } else {
      // Apply default theme
      applyTheme({
        primary: "262 83% 58%",
        secondary: "328 86% 70%",
        accent: "217 91% 60%"
      });
    }
  };

  const applyTheme = (theme: ThemePreferences) => {
    const root = document.documentElement;
    root.style.setProperty('--primary', theme.primary);
    root.style.setProperty('--secondary', theme.secondary);
    root.style.setProperty('--accent', theme.accent);
  };

  return <>{children}</>;
};
