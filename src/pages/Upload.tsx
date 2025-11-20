import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Upload as UploadIcon, ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import Header from "@/components/Header";
import { z } from "zod";
import VideoEditor from "@/components/VideoEditor";

const MAX_VIDEO_SIZE = 100 * 1024 * 1024; // 100MB
const MAX_THUMBNAIL_SIZE = 5 * 1024 * 1024; // 5MB

const uploadSchema = z.object({
  title: z.string().trim().min(1, "Le titre est requis").max(200, "Le titre ne peut pas dépasser 200 caractères"),
  description: z.string().trim().max(5000, "La description ne peut pas dépasser 5000 caractères").optional(),
  videoType: z.enum(['normal', 'short']),
  channel: z.string().trim().min(1).max(100, "Le nom de la chaîne ne peut pas dépasser 100 caractères")
});

const Upload = () => {
  const [user, setUser] = useState<any>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [editedVideoFile, setEditedVideoFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [videoType, setVideoType] = useState<'normal' | 'short'>('normal');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) navigate("/auth");
      else setUser(session.user);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!session) navigate("/auth");
      else setUser(session.user);
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !editedVideoFile) return;

    setLoading(true);

    try {
      if (editedVideoFile.size > MAX_VIDEO_SIZE) throw new Error("La vidéo ne peut pas dépasser 100MB");
      if (thumbnailFile && thumbnailFile.size > MAX_THUMBNAIL_SIZE) throw new Error("La miniature ne peut pas dépasser 5MB");

      const validVideoTypes = ['video/mp4', 'video/webm', 'video/ogg', 'video/quicktime'];
      if (!validVideoTypes.includes(editedVideoFile.type)) throw new Error("Format vidéo non supporté.");

      if (thumbnailFile) {
        const validImageTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
        if (!validImageTypes.includes(thumbnailFile.type)) throw new Error("Format d'image non supporté pour la miniature.");
      }

      const validatedData = uploadSchema.parse({
        title,
        description: description || undefined,
        videoType,
        channel: user.user_metadata?.channel || "Ma chaîne"
      });

      // Upload vidéo
      const videoPath = `${user.id}/${Date.now()}_${editedVideoFile.name}`;
      const { error: videoError } = await supabase.storage.from("videos").upload(videoPath, editedVideoFile);
      if (videoError) throw videoError;

      const { data: { publicUrl: videoUrl } } = supabase.storage.from("videos").getPublicUrl(videoPath);

      // Upload miniature
      let thumbnailUrl = null;
      if (thumbnailFile) {
        const thumbnailPath = `${user.id}/${Date.now()}_${thumbnailFile.name}`;
        const { error: thumbnailError } = await supabase.storage.from("thumbnails").upload(thumbnailPath, thumbnailFile);
        if (thumbnailError) throw thumbnailError;

        const { data: { publicUrl } } = supabase.storage.from("thumbnails").getPublicUrl(thumbnailPath);
        thumbnailUrl = publicUrl;
      }

      // Durée vidéo
      const videoEl = document.createElement('video');
      videoEl.preload = 'metadata';
      videoEl.src = URL.createObjectURL(editedVideoFile);
      
      await new Promise<void>((resolve, reject) => {
        videoEl.onloadedmetadata = () => resolve();
        videoEl.onerror = () => reject(new Error("Impossible de charger la vidéo"));
        setTimeout(() => reject(new Error("Timeout lors du chargement de la vidéo")), 10000);
      });

      const duration = Math.floor(videoEl.duration);
      const mins = Math.floor(duration / 60);
      const secs = duration % 60;
      const durationStr = `${mins}:${secs.toString().padStart(2, '0')}`;

      const { error: insertError } = await supabase.from("videos").insert({
        user_id: user.id,
        title: validatedData.title,
        description: validatedData.description || null,
        video_url: videoUrl,
        thumbnail_url: thumbnailUrl,
        duration: durationStr,
        channel: validatedData.channel,
        video_type: validatedData.videoType,
      });

      if (insertError) throw insertError;

      URL.revokeObjectURL(videoEl.src);
      toast({ title: "Vidéo publiée !", description: "Ta vidéo est maintenant en ligne" });
      navigate("/");

    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error instanceof z.ZodError ? error.errors[0].message : error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black">
      <Header onSearch={() => {}} />

      <main className="container px-2 sm:px-4 py-4 sm:py-8">
        <div className="max-w-2xl mx-auto">
          <button onClick={() => navigate("/")} className="flex items-center gap-2 text-white hover:text-gray-300 mb-4 sm:mb-6 text-sm sm:text-base">
            <ArrowLeft className="w-3 h-3 sm:w-4 sm:h-4" />
            Retour
          </button>

          <Card className="p-4 sm:p-6 md:p-8 border-border bg-gray-900">
            <div className="flex items-center gap-2 sm:gap-3 mb-4 sm:mb-6">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center shrink-0">
                <UploadIcon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
              </div>
              <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-white">Publier une vidéo</h1>
            </div>

            <form onSubmit={handleUpload} className="space-y-4 sm:space-y-6">
              {/* Titre */}
              <div>
                <label className="block text-xs sm:text-sm font-medium text-white mb-1 sm:mb-2">Titre *</label>
                <Input type="text" placeholder="Titre" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} className="text-white bg-gray-800 text-sm sm:text-base h-9 sm:h-10" />
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs sm:text-sm font-medium text-white mb-1 sm:mb-2">Description</label>
                <Textarea placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} maxLength={5000} className="text-white bg-gray-800 text-sm sm:text-base" />
              </div>

              {/* Fichier vidéo */}
              <div>
                <label className="block text-xs sm:text-sm font-medium text-white mb-1 sm:mb-2">Fichier vidéo *</label>
                <Input type="file" accept="video/mp4,video/webm,video/ogg,video/quicktime"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;
                    setVideoFile(file);
                    setEditedVideoFile(file);
                  }} required className="text-white bg-gray-800 text-xs sm:text-sm h-9 sm:h-10" />
              </div>

              {/* VideoEditor */}
              {videoFile && editedVideoFile && (
                <VideoEditor file={editedVideoFile} videoType={videoType} onConfirm={setEditedVideoFile} />
              )}

              {/* Type de vidéo */}
              <div>
                <label className="block text-xs sm:text-sm font-medium text-white mb-1 sm:mb-2">Type de vidéo *</label>
                <select
                  value={videoType}
                  onChange={(e) => setVideoType(e.target.value as 'normal' | 'short')}
                  className="flex h-9 sm:h-10 w-full rounded-md border border-gray-600 bg-gray-800 px-2 sm:px-3 py-1 sm:py-2 text-xs sm:text-sm text-white focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 appearance-none"
                >
                  <option value="normal">Vidéo normale (Accueil)</option>
                  <option value="short">Hollowvue (Short)</option>
                </select>
              </div>

              {/* Miniature */}
              <div>
                <label className="block text-xs sm:text-sm font-medium text-white mb-1 sm:mb-2">Miniature</label>
                <Input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(e) => setThumbnailFile(e.target.files?.[0] || null)} className="text-white bg-gray-800 text-xs sm:text-sm h-9 sm:h-10" />
              </div>

              {/* Bouton publier */}
              <Button type="submit" disabled={loading} className="w-full h-10 sm:h-11 text-sm sm:text-base">
                {loading ? "Publication en cours..." : "Publier la vidéo"}
              </Button>
            </form>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default Upload;
