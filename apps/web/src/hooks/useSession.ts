import { useEffect, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

export function useSession() {
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function checkSession() {
      try {
        const response = await fetch(`${API_URL}/me`, {
          credentials: "include",
        });
        if (!response.ok && response.status !== 401) {
          throw new Error("Session check failed");
        }
        if (active) setAuthenticated(response.ok);
      } catch {
        if (active) {
          setError("Could not check your session. Please reload to try again.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void checkSession();
    return () => {
      active = false;
    };
  }, []);

  return { loading, authenticated, error };
}
