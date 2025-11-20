import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { User, Send, Trash2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import { z } from "zod";

const commentSchema = z.object({
  content: z.string().trim().min(1, "Le commentaire ne peut pas être vide").max(2000, "Le commentaire ne peut pas dépasser 2000 caractères")
});

interface Comment {
  id: string;
  content: string;
  created_at: string;
  user_id: string;
  user?: {
    channel_name: string;
    avatar_url: string | null;
  };
}

interface CommentsProps {
  videoId: string;
}

const Comments = ({ videoId }: CommentsProps) => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const { toast } = useToast();

  useEffect(() => {
    loadComments();
    loadCurrentUser();

    // Real-time subscription
    const channel = supabase
      .channel(`comments:${videoId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'comments',
          filter: `video_id=eq.${videoId}`
        },
        () => {
          loadComments();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [videoId]);

  const loadCurrentUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    setCurrentUser(user);
  };

  const loadComments = async () => {
    const { data: commentsData, error } = await supabase
      .from("comments")
      .select("*")
      .eq("video_id", videoId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error loading comments:", error);
      return;
    }

    // Load user profiles for comments
    const userIds = [...new Set(commentsData.map(c => c.user_id))];
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, channel_name, avatar_url")
      .in("id", userIds);

    const commentsWithProfiles = commentsData.map(comment => ({
      ...comment,
      user: profiles?.find(p => p.id === comment.user_id)
    }));

    setComments(commentsWithProfiles);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!currentUser) {
      toast({
        title: "Connexion requise",
        description: "Vous devez être connecté pour commenter",
        variant: "destructive",
      });
      return;
    }

    if (!newComment.trim()) return;

    setLoading(true);

    try {
      // Validate comment content
      const validatedData = commentSchema.parse({
        content: newComment.trim()
      });

      const { error } = await supabase
        .from("comments")
        .insert({
          video_id: videoId,
          user_id: currentUser.id,
          content: validatedData.content,
        });

      if (error) throw error;

      setNewComment("");
      toast({
        title: "Commentaire ajouté",
        description: "Votre commentaire a été publié",
      });
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error instanceof z.ZodError 
          ? error.errors[0].message 
          : "Impossible d'ajouter le commentaire",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    try {
      const { error } = await supabase
        .from("comments")
        .delete()
        .eq("id", commentId);

      if (error) throw error;

      toast({
        title: "Commentaire supprimé",
        description: "Votre commentaire a été supprimé",
      });
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: "Impossible de supprimer le commentaire",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6">
      <h3 className="text-xl font-semibold text-foreground">
        Commentaires ({comments.length})
      </h3>

      {/* New comment form */}
      {currentUser ? (
        <form onSubmit={handleSubmit} className="space-y-3">
          <Textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Ajouter un commentaire... (max 2000 caractères)"
            className="resize-none bg-muted/50"
            rows={3}
            maxLength={2000}
          />
          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={loading || !newComment.trim()}
              className="gap-2"
            >
              <Send className="w-4 h-4" />
              Publier
            </Button>
          </div>
        </form>
      ) : (
        <div className="p-4 bg-muted/50 rounded-lg text-center text-muted-foreground">
          Connectez-vous pour laisser un commentaire
        </div>
      )}

      {/* Comments list */}
      <div className="space-y-4">
        {comments.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">
            Aucun commentaire pour le moment
          </p>
        ) : (
          comments.map((comment) => (
            <div
              key={comment.id}
              className="flex gap-3 p-4 bg-card rounded-lg border border-border"
            >
              <Avatar className="h-10 w-10 flex-shrink-0">
                <AvatarImage src={comment.user?.avatar_url || undefined} />
                <AvatarFallback>
                  <User className="h-5 w-5" />
                </AvatarFallback>
              </Avatar>

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <p className="font-semibold text-foreground text-sm">
                      {comment.user?.channel_name || "Utilisateur"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(comment.created_at), {
                        addSuffix: true,
                        locale: fr,
                      })}
                    </p>
                  </div>
                  
                  {currentUser?.id === comment.user_id && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(comment.id)}
                      className="text-destructive hover:text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>

                <p className="text-foreground mt-2 break-words">
                  {comment.content}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Comments;