import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import Header from "@/components/Header";
import { useToast } from "@/hooks/use-toast";

interface Profile {
  id: string;
  channel_name: string;
  avatar_url: string | null;
  created_at: string;
}

interface Video {
  id: string;
  title: string;
  user_id: string;
  video_url: string;
  channel: string;
  created_at: string;
}

interface SupabaseUser {
  id: string;
}

const Moderation = () => {
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(false);
  const [accessGranted, setAccessGranted] = useState(false);

  const navigate = useNavigate();
  const { toast } = useToast();

  // Vérifier si le code a été validé
  useEffect(() => {
    const loggedIn = sessionStorage.getItem("isAdminLoggedIn");
    if (loggedIn === "true") {
      setAccessGranted(true);
    } else {
      navigate("/moderation-login");
    }
  }, [navigate]);

  // Vérifier l’auth
  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        navigate("/auth");
        return;
      }
      setUser({ id: session.user.id });
    };
    checkAuth();
  }, [navigate]);

  // Récupérer les profils
  const fetchProfiles = async () => {
    const { data, error } = await supabase.from("profiles").select("*");
    if (error) {
      toast({ title: "Erreur", description: error.message, variant: "destructive" });
    } else {
      setProfiles(data || []);
    }
  };

  // Récupérer les vidéos
  const fetchVideos = async () => {
    const { data, error } = await supabase.from("videos").select("*");
    if (error) {
      toast({ title: "Erreur", description: error.message, variant: "destructive" });
    } else {
      setVideos(data || []);
    }
  };

  // Charger profils et vidéos si accès accordé
  useEffect(() => {
    if (user && accessGranted) {
      fetchProfiles();
      fetchVideos();
    }
  }, [user, accessGranted]);

  // Supprimer une vidéo
  const handleDeleteVideo = async (videoId: string) => {
    setLoading(true);
    const { error } = await supabase.from("videos").delete().eq("id", videoId);
    if (error) {
      toast({ title: "Erreur", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Vidéo supprimée !" });
      setVideos(videos.filter(v => v.id !== videoId));
    }
    setLoading(false);
  };

  // Bannir un utilisateur
  const handleBanUser = async (userId: string) => {
    setLoading(true);
    await supabase.from("videos").delete().eq("user_id", userId);
    toast({ title: "Utilisateur exclu", description: "Toutes ses vidéos ont été supprimées" });
    setProfiles(profiles.filter(u => u.id !== userId));
    fetchVideos();
    setLoading(false);
  };

  if (!accessGranted) return null;

  return (
    <div className="min-h-screen bg-black text-white">
      <Header onSearch={() => {}} />

      <main className="container px-2 sm:px-4 lg:px-6 py-4 sm:py-6 lg:py-8 space-y-6 sm:space-y-8 lg:space-y-10 max-w-7xl mx-auto">
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-4 sm:mb-6">Tableau de modération</h1>

        {/* Utilisateurs */}
        <Card className="p-4 sm:p-6 lg:p-8 bg-gray-900">
          <h2 className="text-xl sm:text-2xl font-semibold mb-3 sm:mb-4">Hollowstar</h2>
          {profiles.length === 0 ? (
            <p className="text-sm sm:text-base">Aucun utilisateur trouvé.</p>
          ) : (
            <div className="space-y-2 sm:space-y-3">
              {profiles.map((u: Profile) => (
                <div
                  key={u.id}
                  className="flex flex-col sm:flex-row sm:justify-between sm:items-center bg-gray-800 p-3 sm:p-4 rounded gap-3 sm:gap-0"
                >
                  <div className="flex-1">
                    <p className="font-bold text-sm sm:text-base">{u.channel_name}</p>
                    <p className="text-xs sm:text-sm text-gray-300">
                      Créé le {new Date(u.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <Button
                    variant="destructive"
                    onClick={() => handleBanUser(u.id)}
                    disabled={loading}
                    className="w-full sm:w-auto text-sm"
                    size="sm"
                  >
                    Exclure
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Vidéos */}
        <Card className="p-4 sm:p-6 lg:p-8 bg-gray-900">
          <h2 className="text-xl sm:text-2xl font-semibold mb-3 sm:mb-4">Vidéos</h2>
          {videos.length === 0 ? (
            <p className="text-sm sm:text-base">Aucune vidéo trouvée.</p>
          ) : (
            <div className="space-y-2 sm:space-y-3">
              {videos.map((v: Video) => (
                <div
                  key={v.id}
                  className="flex flex-col sm:flex-row sm:justify-between sm:items-center bg-gray-800 p-3 sm:p-4 rounded gap-3 sm:gap-0"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm sm:text-base truncate">{v.title}</p>
                    <p className="text-xs sm:text-sm text-gray-300">{v.channel}</p>
                  </div>
                  <Button
                    variant="destructive"
                    onClick={() => handleDeleteVideo(v.id)}
                    disabled={loading}
                    className="w-full sm:w-auto text-sm"
                    size="sm"
                  >
                    Supprimer
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </main>
    </div>
  );
};

export default Moderation;
