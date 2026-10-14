import { useCallback, useEffect, useState, type ReactNode } from "react";
import { TeamsContext } from "./TeamsContext";
import { fetchTeamsCatalog, type League, type Team } from "../services/teams";

function TeamsProvider({ children }: { children: ReactNode }) {
  const [teams, setTeams] = useState<Team[]>([]);
  const [leagues, setLeagues] = useState<League[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadCatalog = useCallback(async () => {
    return fetchTeamsCatalog()
      .then((catalog) => {
        setTeams(catalog.teams);
        setLeagues(catalog.leagues);
        setError("");
      })
      .catch(() => {
        setError(
          "Could not load the teams catalog. Check that the backend is running.",
        );
      })
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  function reload() {
    setIsLoading(true);
    setError("");
    void loadCatalog();
  }

  return (
    <TeamsContext.Provider value={{ teams, leagues, isLoading, error, reload }}>
      {children}
    </TeamsContext.Provider>
  );
}

export default TeamsProvider;
