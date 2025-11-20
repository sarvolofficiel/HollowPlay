import { Search, Play, Upload, LogOut, LogIn, User as UserIcon, Film, Shield } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

interface HeaderProps {
  onSearch: (query: string) => void;
}

const Header = ({ onSearch }: HeaderProps) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [user, setUser] = useState<any>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const checkUser = async () => {
      // Récupérer la session
      const { data: { session } } = await supabase.auth.getSession();
      const currentUser = session?.user ?? null;
      setUser(currentUser);

      if (!currentUser) {
        setIsAdmin(false);
        setAvatarUrl(null);
        return;
      }

      // Vérifier si email correspond à l'admin
      const adminEmail = "sarvolbd@gmail.com";
      const emailIsAdmin = currentUser.email?.toLowerCase() === adminEmail;

      setIsAdmin(emailIsAdmin);

      // Charger l'avatar
      const { data: profileData } = await supabase
        .from("profiles")
        .select("avatar_url")
        .eq("id", currentUser.id)
        .maybeSingle();

      setAvatarUrl(profileData?.avatar_url || null);
    };

    checkUser();

    // Abonnement aux changements de session
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      if (currentUser) checkUser();
      else {
        setAvatarUrl(null);
        setIsAdmin(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(searchQuery);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 sm:h-16 items-center gap-2 sm:gap-4 px-2 sm:px-4">
        {/* Logo */}
        <a href="/" className="flex items-center gap-1 sm:gap-2 font-bold text-base sm:text-xl shrink-0">
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center shadow-glow">
            <Play className="w-4 h-4 sm:w-6 sm:h-6 text-primary-foreground fill-current" />
          </div>
          <span className="hidden sm:inline bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
            HollowPlay
          </span>
        </a>

        {/* Barre de recherche */}
        <form onSubmit={handleSearch} className="flex-1 max-w-2xl">
          <div className="relative">
            <Search className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Rechercher..."
              className="pl-7 sm:pl-10 text-sm sm:text-base h-9 sm:h-10 bg-muted/50 border-border focus-visible:ring-primary"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </form>

        {/* Boutons utilisateur */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {/* Bouton Modération */}
          {isAdmin && (
            <Button
              onClick={() => navigate("/moderation-login")}
              variant="ghost"
              size="sm"
              className="gap-1 h-8 sm:h-9 px-2 sm:px-3"
            >
              <Shield className="w-3 h-3 sm:w-4 sm:h-4" />
              <span className="hidden md:inline text-xs sm:text-sm">Modération</span>
            </Button>
          )}

          {/* Toggle thème */}
          <div className="hidden sm:block">
            <ThemeToggle />
          </div>

          {/* Hollowvue */}
          <Button
            onClick={() => navigate("/hollowvue")}
            variant="ghost"
            size="sm"
            className="gap-1 h-8 sm:h-9 px-2 sm:px-3"
          >
            <Film className="w-3 h-3 sm:w-4 sm:h-4" />
            <span className="hidden md:inline text-xs sm:text-sm">Hollowvue</span>
          </Button>


          {user ? (
            <>
              {/* Upload */}
              <Button
                onClick={() => navigate("/upload")}
                variant="outline"
                size="sm"
                className="w-8 h-8 sm:w-9 sm:h-9 px-0"
              >
                <Upload className="w-3 h-3 sm:w-4 sm:h-4" />
              </Button>

              {/* Profil */}
              <Button
                onClick={() => navigate("/my-videos")}
                variant="ghost"
                size="sm"
                className="w-8 h-8 sm:w-9 sm:h-9 px-0"
              >
                <Avatar className="h-7 w-7 sm:h-8 sm:w-8">
                  <AvatarImage src={avatarUrl || undefined} />
                  <AvatarFallback>
                    <UserIcon className="h-3 w-3 sm:h-4 sm:w-4" />
                  </AvatarFallback>
                </Avatar>
              </Button>

              {/* Déconnexion */}
              <Button
                onClick={handleSignOut}
                variant="outline"
                size="sm"
                className="w-8 h-8 sm:w-9 sm:h-9 px-0"
              >
                <LogOut className="w-3 h-3 sm:w-4 sm:h-4" />
              </Button>
            </>
          ) : (
            <Button
              onClick={() => navigate("/auth")}
              variant="outline"
              size="sm"
              className="gap-1 h-8 sm:h-9 px-2 sm:px-3"
            >
              <LogIn className="w-3 h-3 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline text-xs sm:text-sm">Connexion</span>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
