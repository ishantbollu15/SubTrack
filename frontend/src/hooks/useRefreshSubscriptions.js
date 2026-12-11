import { useQueryClient } from "@tanstack/react-query";

export default function useRefreshSubscriptions() {
  const queryClient = useQueryClient();

  return () => {
    queryClient.invalidateQueries({ queryKey: ["subscriptions"] });
    queryClient.invalidateQueries({ queryKey: ["summary"] });
  };
}