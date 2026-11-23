import { useCallback, useEffect, useState } from "react";
import {
  fetchBadges,
  purchaseBadge,
  setFeaturedBadge,
  type BadgeShop,
} from "../services/badges";
import { useViewer } from "./useViewer";

export function useBadges() {
  const { refresh } = useViewer();
  const [shop, setShop] = useState<BadgeShop | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(
    () =>
      fetchBadges()
        .then(setShop)
        .catch(() =>
          setError("Could not load your badges. Please try again later."),
        )
        .finally(() => setIsLoading(false)),
    [],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const retry = useCallback(() => {
    setIsLoading(true);
    setError("");
    void load();
  }, [load]);

  const purchase = useCallback(
    async (badgeId: string) => {
      setShop(await purchaseBadge(badgeId));
      void refresh();
    },
    [refresh],
  );

  const feature = useCallback(
    async (badgeId: string | null) => {
      setShop(await setFeaturedBadge(badgeId));
      void refresh();
    },
    [refresh],
  );

  return { shop, isLoading, error, retry, purchase, feature };
}
