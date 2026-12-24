import type { AwardType } from "@/lib/types/player"
import Titles from "@/features/profile/components/profile-components/Titles"

export default function Awards({ awards }: { awards: AwardType[] }) {
  return <Titles titles={awards} heading="Awards" />
}
