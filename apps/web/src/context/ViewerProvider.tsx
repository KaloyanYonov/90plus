import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { ViewerContext } from "./ViewerContext";
import {
  fetchCurrentUser,
  fetchUserProfile,
  type UserProfile,
} from "../services/users";

function ViewerProvider({ children }: { children: ReactNode }) {
  const [id, setId] = useState<number | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  useEffect(() => {
    let active = true;

    async function loadViewer() {
      try {
        const user = await fetchCurrentUser();
        if (!active) return;
        setId(user.id);
        const loaded = await fetchUserProfile(user.id).catch(() => null);
        if (active && loaded) setProfile(loaded);
      } catch {
        if (active) setId(null);
      }
    }

    void loadViewer();
    return () => {
      active = false;
    };
  }, []);

  const refresh = useCallback(() => {
    if (id === null) return Promise.resolve();
    return fetchUserProfile(id)
      .then((loaded) => {
        if (loaded) setProfile(loaded);
      })
      .catch(() => {});
  }, [id]);

  const value = useMemo(
    () => ({ id, profile, refresh }),
    [id, profile, refresh],
  );

  return (
    <ViewerContext.Provider value={value}>{children}</ViewerContext.Provider>
  );
}

export default ViewerProvider;
