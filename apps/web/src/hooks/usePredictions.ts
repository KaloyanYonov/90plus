import { useCallback, useEffect, useState } from "react";
import {
  deletePrediction,
  fetchMyPredictions,
  fetchPredictionFixtures,
  savePrediction,
  type MyPredictions,
  type Prediction,
  type PredictionFixtures,
  type PredictionScore,
} from "../services/predictions";

interface PredictionsState {
  board: PredictionFixtures | null;
  mine: MyPredictions | null;
  isLoading: boolean;
  error: string;
}

function withFixturePrediction(
  board: PredictionFixtures | null,
  matchId: number,
  prediction: PredictionScore | null,
) {
  if (!board) return board;
  const fixture = board.fixtures.find((entry) => entry.id === matchId);
  if (!fixture) return board;
  const change =
    fixture.prediction === null && prediction !== null
      ? 1
      : fixture.prediction !== null && prediction === null
        ? -1
        : 0;
  return {
    ...board,
    weeks: board.weeks.map((week) =>
      week.start === fixture.weekStart
        ? { ...week, used: week.used + change }
        : week,
    ),
    fixtures: board.fixtures.map((entry) =>
      entry.id === matchId ? { ...entry, prediction } : entry,
    ),
  };
}

function withSavedPrediction(
  mine: MyPredictions | null,
  prediction: Prediction,
) {
  if (!mine) return mine;
  const others = mine.predictions.filter(
    (entry) => entry.matchId !== prediction.matchId,
  );
  return {
    ...mine,
    predictions: [prediction, ...others].sort(
      (a, b) => Date.parse(b.kickoffAt) - Date.parse(a.kickoffAt),
    ),
  };
}

export function usePredictions() {
  const [state, setState] = useState<PredictionsState>({
    board: null,
    mine: null,
    isLoading: true,
    error: "",
  });

  const load = useCallback(
    () =>
      Promise.all([fetchPredictionFixtures(), fetchMyPredictions()])
        .then(([board, mine]) =>
          setState({ board, mine, isLoading: false, error: "" }),
        )
        .catch(() =>
          setState({
            board: null,
            mine: null,
            isLoading: false,
            error: "Could not load predictions. Please try again later.",
          }),
        ),
    [],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const retry = useCallback(() => {
    setState((current) => ({ ...current, isLoading: true, error: "" }));
    void load();
  }, [load]);

  const save = useCallback(async (matchId: number, score: PredictionScore) => {
    const prediction = await savePrediction(matchId, score);
    setState((current) => ({
      ...current,
      board: withFixturePrediction(
        current.board,
        matchId,
        prediction.predicted,
      ),
      mine: withSavedPrediction(current.mine, prediction),
    }));
  }, []);

  const remove = useCallback(async (matchId: number) => {
    await deletePrediction(matchId);
    setState((current) => ({
      ...current,
      board: withFixturePrediction(current.board, matchId, null),
      mine: current.mine && {
        ...current.mine,
        predictions: current.mine.predictions.filter(
          (entry) => entry.matchId !== matchId,
        ),
      },
    }));
  }, []);

  return { ...state, retry, save, remove };
}
