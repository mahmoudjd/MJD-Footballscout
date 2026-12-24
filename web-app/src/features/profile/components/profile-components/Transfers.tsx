import { CardSection, DetailList } from "@/components/ui/detail-list"
import type { TransferType } from "@/lib/types/player"

const amountFormatter = new Intl.NumberFormat("en-GB")

function formatAmount(amount: string) {
  const cleaned = amount?.toString()?.trim()
  if (!cleaned) return { display: "Undisclosed" }
  if (/^\d{4}$/.test(cleaned)) return { display: `Until ${cleaned}` }
  if (cleaned === "Free Transfer") return { display: "Free transfer" }
  if (/^(\d+ apps?\b|Appearances)/.test(cleaned)) return { display: cleaned }
  const match = cleaned.match(/^(\d+(?:\.\d+)?)([MK])$/i)
  if (match) {
    const multiplier = match[2].toUpperCase() === "M" ? 1_000_000 : 1_000
    return {
      display: `€${cleaned.toUpperCase()}`,
      fullValue: `€${amountFormatter.format(parseFloat(match[1]) * multiplier)}`,
    }
  }
  return { display: `€${cleaned}` }
}

export default function Transfers({
  transfers,
  title = "Transfer history",
}: {
  transfers: TransferType[]
  title?: string
}) {
  return (
    <CardSection title={title}>
      <DetailList
        items={transfers.map((transfer, index) => {
          const { display, fullValue } = formatAmount(transfer.amount)
          return {
            key: `${transfer.season}-${transfer.team}-${index}`,
            label: transfer.season || "-",
            value: (
              <>
                <span className="block">{transfer.team || "-"}</span>
                <span
                  className="block text-xs font-normal text-stone-500 tabular-nums"
                  title={fullValue}
                >
                  {display}
                </span>
              </>
            ),
          }
        })}
      />
    </CardSection>
  )
}
