import { CardSection, DetailList } from "@/components/ui/detail-list"
import type { TitleType } from "@/lib/types/player"

/** Titles and awards share the shape { name, number }; number is the count from the source. */
export default function Titles({
  titles,
  heading = "Titles",
}: {
  titles: TitleType[]
  heading?: string
}) {
  return (
    <CardSection title={heading}>
      <DetailList
        items={titles.map((title, index) => ({
          key: `${title.name}-${index}`,
          label: title.number,
          value: title.name,
        }))}
      />
    </CardSection>
  )
}
