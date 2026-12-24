import React from "react";
import ProfileSection from "@/src/components/profileComponents/ProfileSection";
import Badge from "@/src/components/ui/Badge";
import ListRow from "@/src/components/ui/ListRow";
import { Text } from "@/src/components/ui/Text";
import type { Award, Title } from "@/src/data/Types";
import { safeDecodeURIComponent } from "@/src/utils/playerDisplay";
import { useColors } from "@/src/utils/useColors";

/** Titles or awards, each with how often it was won. */
export default function Titles({ heading, titles }: { heading: string; titles: Array<Title | Award> }) {
  const colors = useColors();
  return (
    <ProfileSection title={heading}>
      {titles.map(({ name, number }, index) => (
        <ListRow key={`${name}-${number}-${index}`} thin last={index === titles.length - 1}>
          <Text style={{ flex: 1, fontSize: 15, color: colors.text }}>{safeDecodeURIComponent(name) || "–"}</Text>
          <Badge>{number || "–"}</Badge>
        </ListRow>
      ))}
    </ProfileSection>
  );
}
