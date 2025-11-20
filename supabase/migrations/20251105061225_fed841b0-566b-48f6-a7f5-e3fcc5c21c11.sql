-- Ajouter un champ pour stocker les préférences de thème personnalisées
ALTER TABLE public.profiles 
ADD COLUMN theme_preferences jsonb DEFAULT '{
  "primary": "262 83% 58%",
  "secondary": "328 86% 70%",
  "accent": "217 91% 60%"
}'::jsonb;