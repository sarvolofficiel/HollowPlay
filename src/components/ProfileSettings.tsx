import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { Upload, User, ArrowLeft } from "lucide-react";
import ThemeCustomizer from "@/components/ThemeCustomizer";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const ProfileSettings = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [channelName, setChannelName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      setUser(user);

      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      if (profile) {
        setChannelName(profile.channel_name);
        setAvatarUrl(profile.avatar_url);
      }
    } catch (error: any) {
      console.error("Error loading profile:", error);
    }
  };

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    try {
      setUploading(true);

      if (!event.target.files || event.target.files.length === 0) {
        return;
      }

      const file = event.target.files[0];
      const fileExt = file.name.split(".").pop();
      const filePath = `${user.id}/avatar.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from("avatars")
        .getPublicUrl(filePath);

      // Add timestamp to force cache refresh
      const avatarUrlWithTimestamp = `${data.publicUrl}?t=${Date.now()}`;
      setAvatarUrl(avatarUrlWithTimestamp);

      // Save to database immediately
      const { error: updateError } = await supabase
        .from("profiles")
        .upsert({
          id: user.id,
          channel_name: channelName || "Ma chaîne",
          avatar_url: data.publicUrl,
        });

      if (updateError) throw updateError;

      toast({
        title: "Photo de profil mise à jour",
        description: "Votre avatar a été mis à jour avec succès",
      });
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: "Impossible de télécharger la photo",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProfile = async () => {
    try {
      setLoading(true);

      const { error } = await supabase
        .from("profiles")
        .upsert({
          id: user.id,
          channel_name: channelName,
          avatar_url: avatarUrl,
        });

      if (error) throw error;

      toast({
        title: "Profil enregistré",
        description: "Votre profil a été mis à jour avec succès",
      });
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: "Impossible de sauvegarder le profil",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="text-center text-muted-foreground">
        Vous devez être connecté pour modifier votre profil
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <button
        onClick={() => navigate("/")}
        className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Retour à l'accueil
      </button>

      <h1 className="text-3xl font-bold mb-6">Paramètres</h1>

      <Tabs defaultValue="profile" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-6">
          <TabsTrigger value="profile">Profil</TabsTrigger>
          <TabsTrigger value="theme">Personnalisation</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <Card className="p-6">
            <h2 className="text-2xl font-bold mb-6 text-foreground">Mon Profil</h2>

            <div className="space-y-6">
              <div className="flex flex-col items-center gap-4">
                <Avatar className="h-32 w-32">
                  <AvatarImage src={avatarUrl || undefined} />
                  <AvatarFallback>
                    <User className="h-16 w-16" />
                  </AvatarFallback>
                </Avatar>

                <div>
                  <Input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    disabled={uploading}
                    className="hidden"
                    id="avatar-upload"
                  />
                  <Label htmlFor="avatar-upload">
                    <Button
                      variant="outline"
                      disabled={uploading}
                      className="gap-2"
                      asChild
                    >
                      <span>
                        <Upload className="h-4 w-4" />
                        {uploading ? "Téléchargement..." : "Changer la photo"}
                      </span>
                    </Button>
                  </Label>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="channelName">Nom de la chaîne</Label>
                <Input
                  id="channelName"
                  type="text"
                  value={channelName}
                  onChange={(e) => setChannelName(e.target.value)}
                  placeholder="Ma super chaîne"
                />
              </div>

              <Button
                onClick={handleSaveProfile}
                disabled={loading || !channelName}
                className="w-full"
              >
                {loading ? "Enregistrement..." : "Enregistrer le profil"}
              </Button>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="theme">
          <ThemeCustomizer />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ProfileSettings;
