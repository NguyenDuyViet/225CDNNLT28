import { useCallback, useState } from "react";

export function useAsync(asyncFunction) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const execute = useCallback(
    async (...args) => {
      setLoading(true);
      setError("");
      try {
        return await asyncFunction(...args);
      } catch (err) {
        const message =
          err.response?.data?.detail ||
          err.message ||
          "Something went wrong. Please try again.";
        setError(Array.isArray(message) ? message[0]?.msg : message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [asyncFunction]
  );

  return { execute, loading, error, setError };
}
