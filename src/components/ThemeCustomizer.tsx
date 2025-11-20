import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Palette } from "lucide-react";

interface ThemePreferences {
  primary: string;
  secondary: string;
  accent: string;
}

const PRESET_THEMES = [
  {
    name: "Violet & Rose (Par défaut)",
    colors: {
      primary: "262 83% 58%",
      secondary: "328 86% 70%",
      accent: "217 91% 60%"
    }
  },
  {
    name: "Bleu Ocean",
    colors: {
      primary: "200 100% 50%",
      secondary: "180 100% 40%",
      accent: "220 90% 60%"
    }
  },
  {
    name: "Vert Forêt",
    colors: {
      primary: "140 70% 45%",
      secondary: "160 60% 50%",
      accent: "120 65% 55%"
    }
  },
  {
    name: "Orange Sunset",
    colors: {
      primary: "25 95% 53%",
      secondary: "10 90% 60%",
      accent: "35 100% 50%"
    }
  },
  {
    name: "Rouge Passion",
    colors: {
      primary: "0 84% 60%",
      secondary: "340 85% 65%",
      accent: "15 90% 55%"
    }
  },
  {
    name: "Cyan Électrique",
    colors: {
      primary: "180 100% 45%",
      secondary: "190 90% 50%",
      accent: "170 95% 40%"
    }
  }
];

const ThemeCustomizer = () => {
  const { toast } = useToast();
  const [user, setUser] = useState<any>(null);
  const [currentTheme, setCurrentTheme] = useState<ThemePreferences>({
    primary: "262 83% 58%",
    secondary: "328 86% 70%",
    accent: "217 91% 60%"
  });
  const [selectedPreset, setSelectedPreset] = useState(0);

  useEffect(() => {
    loadUserTheme();
  }, []);

  const loadUserTheme = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    setUser(user);

    const { data: profile } = await supabase
      .from("profiles")
      .select("theme_preferences")
      .eq("id", user.id)
      .maybeSingle();

    if (profile?.theme_preferences && typeof profile.theme_preferences === 'object' && !Array.isArray(profile.theme_preferences)) {
      const prefs = profile.theme_preferences as unknown as ThemePreferences;
      setCurrentTheme(prefs);
      applyTheme(prefs);
    }
  };

  const applyTheme = (theme: ThemePreferences) => {
    const root = document.documentElement;
    root.style.setProperty('--primary', theme.primary);
    root.style.setProperty('--secondary', theme.secondary);
    root.style.setProperty('--accent', theme.accent);
  };

  const handlePresetSelect = (index: number) => {
    setSelectedPreset(index);
    const theme = PRESET_THEMES[index].colors;
    setCurrentTheme(theme);
    applyTheme(theme);
  };

  const handleSave = async () => {
    if (!user) {
      toast({
        title: "Erreur",
        description: "Vous devez être connecté pour personnaliser le thème",
        variant: "destructive",
      });
      return;
    }

    try {
      const { error } = await supabase
        .from("profiles")
        .update({ theme_preferences: currentTheme as any })
        .eq("id", user.id);

      if (error) throw error;

      toast({
        title: "Thème sauvegardé",
        description: "Vos préférences de couleurs ont été enregistrées",
      });
    } catch (error: any) {
      console.error("Error saving theme:", error);
      toast({
        title: "Erreur",
        description: "Impossible de sauvegarder le thème",
        variant: "destructive",
      });
    }
  };

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 mb-6">
        <Palette className="w-5 h-5 text-primary" />
        <h2 className="text-xl font-semibold">Personnaliser les couleurs</h2>
      </div>

      <div className="space-y-6">
        <div>
          <Label className="text-base font-medium mb-3 block">
            Thèmes prédéfinis
          </Label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {PRESET_THEMES.map((preset, index) => (
              <button
                key={index}
                onClick={() => handlePresetSelect(index)}
                className={`p-4 rounded-lg border-2 transition-all text-left ${
                  selectedPreset === index
                    ? "border-primary bg-primary/10"
                    : "border-border hover:border-primary/50"
                }`}
              >
                <div className="font-medium mb-2">{preset.name}</div>
                <div className="flex gap-2">
                  <div
                    className="w-8 h-8 rounded"
                    style={{ backgroundColor: `hsl(${preset.colors.primary})` }}
                  />
                  <div
                    className="w-8 h-8 rounded"
                    style={{ backgroundColor: `hsl(${preset.colors.secondary})` }}
                  />
                  <div
                    className="w-8 h-8 rounded"
                    style={{ backgroundColor: `hsl(${preset.colors.accent})` }}
                  />
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="pt-4">
          <Label className="text-base font-medium mb-3 block">
            Aperçu du thème actuel
          </Label>
          <div className="flex gap-3 mb-4">
            <div className="flex-1">
              <div className="text-sm text-muted-foreground mb-2">Primaire</div>
              <div
                className="w-full h-16 rounded-lg border border-border"
                style={{ backgroundColor: `hsl(${currentTheme.primary})` }}
              />
            </div>
            <div className="flex-1">
              <div className="text-sm text-muted-foreground mb-2">Secondaire</div>
              <div
                className="w-full h-16 rounded-lg border border-border"
                style={{ backgroundColor: `hsl(${currentTheme.secondary})` }}
              />
            </div>
            <div className="flex-1">
              <div className="text-sm text-muted-foreground mb-2">Accent</div>
              <div
                className="w-full h-16 rounded-lg border border-border"
                style={{ backgroundColor: `hsl(${currentTheme.accent})` }}
              />
            </div>
          </div>

          <div className="flex gap-2">
            <Button className="bg-primary text-primary-foreground">
              Bouton Primaire
            </Button>
            <Button variant="secondary" className="bg-secondary text-secondary-foreground">
              Bouton Secondaire
            </Button>
            <Button variant="outline">
              Bouton Outline
            </Button>
          </div>
        </div>

        <div className="flex gap-3">
          <Button onClick={handleSave} className="flex-1">
            Sauvegarder le thème
          </Button>
          <Button
            onClick={() => handlePresetSelect(0)}
            variant="outline"
          >
            Réinitialiser
          </Button>
        </div>
      </div>
    </Card>
  );
};

export default ThemeCustomizer;
