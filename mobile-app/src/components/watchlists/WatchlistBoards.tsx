import React from "react";
import LoadError from "@/src/components/ui/LoadError";
import { LoadingSection } from "@/src/components/ui/LoadingState";
import { Text } from "@/src/components/ui/Text";
import UnderlineTabs from "@/src/components/ui/UnderlineTabs";
import { useWatchlists } from "@/src/queries/watchlists";
import { useColors } from "@/src/utils/useColors";

export default function WatchlistBoards({
  selectedId,
  onSelect,
}: {
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const colors = useColors();
  const query = useWatchlists();
  const watchlists = query.data ?? [];

  if (query.isLoading) return <LoadingSection layout="list" label="Loading watchlists" rows={3} />;
  if (query.isLoadingError) {
    return <LoadError message="Watchlists could not be loaded." onRetry={query.refetch} />;
  }
  if (watchlists.length === 0) {
    return <Text style={{ color: colors.notification }}>No watchlists yet. Create your first one above.</Text>;
  }
  return (
    <UnderlineTabs
      tabs={watchlists.map(({ _id, name }) => ({ key: _id, label: name }))}
      value={selectedId}
      onChange={onSelect}
    />
  );
}
