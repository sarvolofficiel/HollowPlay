import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const ModerationLogin = () => {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const adminCode = "1234"; // ton code secret à 4 chiffres

  const handleSubmit = () => {
    if (code === adminCode) {
      // Accès autorisé → on sauvegarde dans le sessionStorage que l'admin est connecté
      sessionStorage.setItem("isAdminLoggedIn", "true");
      navigate("/moderation");
    } else {
      setError("Code incorrect");
      setCode("");
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-black text-white">
      <h1 className="text-2xl mb-4">Entrer le code admin</h1>
      <Input
        type="password"
        maxLength={4}
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="••••"
        className="mb-2 text-center w-24"
      />
      {error && <p className="text-red-500 mb-2">{error}</p>}
      <Button onClick={handleSubmit}>Valider</Button>
    </div>
  );
};

export default ModerationLogin;
