import React, { memo, useMemo, useState } from "react"
import { OutlineIcons } from "@/components/icons/outline-icons"
import { Select } from "@/components/ui/select"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

interface Props {
  query: string
  onQueryChange: (value: string) => void
  selectedPosition: string
  selectedAgeGroup: string
  selectedNationality: string
  clubQuery: string
  minAge: string
  maxAge: string
  minElo: string
  maxElo: string
  minValue: string
  maxValue: string
  sortBy: "default" | "elo" | "age" | "value" | "name" | "timestamp"
  sortOrder: "asc" | "desc"
  nationalities: string[]
  onPositionChange: (val: string) => void
  onAgeGroupChange: (val: string) => void
  onNationalityChange: (val: string) => void
  onClubQueryChange: (val: string) => void
  onMinAgeChange: (val: string) => void
  onMaxAgeChange: (val: string) => void
  onMinEloChange: (val: string) => void
  onMaxEloChange: (val: string) => void
  onMinValueChange: (val: string) => void
  onMaxValueChange: (val: string) => void
  onSortByChange: (val: "default" | "elo" | "age" | "value" | "name" | "timestamp") => void
  onSortOrderChange: (val: "asc" | "desc") => void
  onReset: () => void
}

const positionOptions = [
  { value: "", label: "All" },
  { value: "Forward", label: "Forward" },
  { value: "Midfielder", label: "Midfielder" },
  { value: "Defender", label: "Defender" },
  { value: "Goalkeeper", label: "Goalkeeper" },
  { value: "Manager", label: "Manager" },
]

const ageOptions = [
  { value: "", label: "All" },
  { value: "<20", label: "< 20" },
  { value: "20-30", label: "20 - 30" },
  { value: "30-40", label: "30 - 40" },
  { value: ">40", label: "> 40" },
]

const sortByOptions = [
  { value: "default", label: "Default" },
  { value: "elo", label: "ELO" },
  { value: "age", label: "Age" },
  { value: "value", label: "Market Value" },
  { value: "name", label: "Name" },
  { value: "timestamp", label: "Last Update" },
]

const sortOrderOptions = [
  { value: "desc", label: "Descending" },
  { value: "asc", label: "Ascending" },
]

function FilterLabel({ label, hint, htmlFor }: { label: string; hint: string; htmlFor: string }) {
  return (
    <div className="flex items-center gap-1">
      <label htmlFor={htmlFor} className="text-xs font-semibold text-stone-700">
        {label}
      </label>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="h-6 w-6 rounded text-stone-500 hover:bg-transparent hover:text-stone-700"
            aria-label={`${label} help`}
          >
            <OutlineIcons.InformationCircleIcon className="h-4 w-4" aria-hidden="true" />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="top">{hint}</TooltipContent>
      </Tooltip>
    </div>
  )
}

const PlayerFilters = memo(function PlayerFilters({
  query,
  onQueryChange,
  selectedPosition,
  selectedAgeGroup,
  selectedNationality,
  clubQuery,
  minAge,
  maxAge,
  minElo,
  maxElo,
  minValue,
  maxValue,
  sortBy,
  sortOrder,
  nationalities,
  onPositionChange,
  onAgeGroupChange,
  onNationalityChange,
  onClubQueryChange,
  onMinAgeChange,
  onMaxAgeChange,
  onMinEloChange,
  onMaxEloChange,
  onMinValueChange,
  onMaxValueChange,
  onSortByChange,
  onSortOrderChange,
  onReset,
}: Props) {
  const nationalityOptions = useMemo(
    () => [
      { value: "", label: "All" },
      ...nationalities.map((nation) => ({ value: nation, label: nation })),
    ],
    [nationalities],
  )

  // Count of active advanced filters, shown on the collapse toggle so users know
  // there are hidden constraints without expanding the panel.
  const advancedActiveCount = useMemo(() => {
    return [
      minAge,
      maxAge,
      minElo,
      maxElo,
      minValue,
      maxValue,
      selectedAgeGroup,
      selectedNationality,
      clubQuery,
    ].filter((value) => value !== "" && value !== undefined).length
  }, [
    minAge,
    maxAge,
    minElo,
    maxElo,
    minValue,
    maxValue,
    selectedAgeGroup,
    selectedNationality,
    clubQuery,
  ])

  const [showAdvanced, setShowAdvanced] = useState(false)

  return (
    <TooltipProvider>
      <div className="w-full">
        <div className="flex flex-wrap items-end gap-3">
          <div className="grid w-full min-w-0 grid-cols-2 gap-3 sm:grid-cols-4 lg:flex-1 lg:grid-cols-[minmax(13rem,2fr)_repeat(3,minmax(0,1fr))]">
            <label className="col-span-2 flex items-center self-end rounded-[9px] border border-stone-300 bg-stone-50 px-3 focus-within:ring-2 focus-within:ring-emerald-600 sm:col-span-1 lg:col-span-1">
              <OutlineIcons.MagnifyingGlassIcon
                className="mr-2 size-5 shrink-0 text-stone-500"
                aria-hidden="true"
              />
              <Input
                type="search"
                aria-label="Search by name, club or country"
                name="query"
                autoComplete="off"
                value={query}
                onChange={(event) => onQueryChange(event.target.value)}
                placeholder="Name, club or country…"
                className="h-[42px] min-h-0 min-w-0 flex-1 border-0 bg-transparent p-0 focus-visible:ring-0"
              />
            </label>
            <div className="col-span-2 space-y-1.5 sm:col-span-1">
              <FilterLabel
                label="Position"
                htmlFor="filter-position"
                hint="Filter by player role such as forward, midfielder, defender, and goalkeeper."
              />
              <Select
                id="filter-position"
                name="position"
                ariaLabel="Filter by position"
                value={selectedPosition}
                onValueChange={onPositionChange}
                options={positionOptions}
                placeholder="Select Position…"
              />
            </div>

            <div className="space-y-1.5">
              <FilterLabel
                label="Sort By"
                htmlFor="filter-sort-by"
                hint="Choose which metric defines the table order."
              />
              <Select
                id="filter-sort-by"
                name="sortBy"
                ariaLabel="Sort players by"
                value={sortBy}
                onValueChange={(value) => onSortByChange(value as Props["sortBy"])}
                options={sortByOptions}
              />
            </div>

            <div className="space-y-1.5">
              <FilterLabel
                label="Order"
                htmlFor="filter-sort-order"
                hint="Set ascending or descending sort direction."
              />
              <Select
                id="filter-sort-order"
                name="sortOrder"
                ariaLabel="Player sort order"
                value={sortOrder}
                onValueChange={(value) => onSortOrderChange(value as Props["sortOrder"])}
                options={sortOrderOptions}
              />
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              onClick={() => setShowAdvanced((prev) => !prev)}
              variant="outline"
              size="md"
              aria-expanded={showAdvanced}
              aria-controls="advanced-filters"
            >
              <span className="flex items-center gap-2">
                <OutlineIcons.AdjustmentsVerticalIcon className="h-4 w-4" aria-hidden="true" />
                Filters
                {advancedActiveCount > 0 ? (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-600 px-1.5 text-[11px] font-bold text-white tabular-nums">
                    {advancedActiveCount}
                  </span>
                ) : null}
              </span>
            </Button>
            <button
              type="button"
              onClick={onReset}
              className="min-h-[30px] px-1 text-[13px] font-semibold text-emerald-700 underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-[#3888fa]"
            >
              Reset
            </button>
          </div>
        </div>
        {showAdvanced ? (
          <div
            id="advanced-filters"
            className="mt-4 grid grid-cols-1 gap-3 border-t border-stone-200 pt-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <div className="space-y-1.5">
              <FilterLabel
                label="Age Group"
                htmlFor="filter-age-group"
                hint="Quickly filter players into broad age ranges."
              />
              <Select
                id="filter-age-group"
                name="ageGroup"
                ariaLabel="Filter by age group"
                value={selectedAgeGroup}
                onValueChange={onAgeGroupChange}
                options={ageOptions}
                placeholder="Select Age Group…"
              />
            </div>

            <div className="space-y-1.5">
              <FilterLabel
                label="Nationality"
                htmlFor="filter-nationality"
                hint="Show only players from one specific country."
              />
              <Select
                id="filter-nationality"
                name="nationality"
                ariaLabel="Filter by nationality"
                value={selectedNationality}
                onValueChange={onNationalityChange}
                options={nationalityOptions}
                placeholder="Select Nationality…"
              />
            </div>

            <div className="space-y-1.5">
              <FilterLabel
                label="Club"
                htmlFor="filter-club"
                hint="Type part of the club name to narrow down the list."
              />
              <Input
                id="filter-club"
                name="club"
                value={clubQuery}
                onChange={(event) => onClubQueryChange(event.target.value)}
                placeholder="e.g. Barcelona…"
                autoComplete="off"
                inputSize="sm"
              />
            </div>
            <div className="space-y-1.5">
              <FilterLabel
                label="Min Age"
                htmlFor="filter-min-age"
                hint="Only keep players at or above this age."
              />
              <Input
                id="filter-min-age"
                name="minAge"
                type="number"
                value={minAge}
                onChange={(event) => onMinAgeChange(event.target.value)}
                inputMode="numeric"
                placeholder="e.g. 18…"
                autoComplete="off"
                inputSize="sm"
              />
            </div>

            <div className="space-y-1.5">
              <FilterLabel
                label="Max Age"
                htmlFor="filter-max-age"
                hint="Only keep players at or below this age."
              />
              <Input
                id="filter-max-age"
                name="maxAge"
                type="number"
                value={maxAge}
                onChange={(event) => onMaxAgeChange(event.target.value)}
                inputMode="numeric"
                placeholder="e.g. 32…"
                autoComplete="off"
                inputSize="sm"
              />
            </div>

            <div className="space-y-1.5">
              <FilterLabel
                label="Min ELO"
                htmlFor="filter-min-elo"
                hint="Only keep players at or above this ELO value."
              />
              <Input
                id="filter-min-elo"
                name="minElo"
                type="number"
                value={minElo}
                onChange={(event) => onMinEloChange(event.target.value)}
                inputMode="numeric"
                placeholder="e.g. 1500…"
                autoComplete="off"
                inputSize="sm"
              />
            </div>

            <div className="space-y-1.5">
              <FilterLabel
                label="Max ELO"
                htmlFor="filter-max-elo"
                hint="Only keep players at or below this ELO value."
              />
              <Input
                id="filter-max-elo"
                name="maxElo"
                type="number"
                value={maxElo}
                onChange={(event) => onMaxEloChange(event.target.value)}
                inputMode="numeric"
                placeholder="e.g. 2500…"
                autoComplete="off"
                inputSize="sm"
              />
            </div>

            <div className="space-y-1.5">
              <FilterLabel
                label="Min Market Value"
                htmlFor="filter-min-value"
                hint="Use plain numbers (e.g. 1000000) to set a minimum value."
              />
              <Input
                id="filter-min-value"
                name="minValue"
                type="number"
                value={minValue}
                onChange={(event) => onMinValueChange(event.target.value)}
                inputMode="numeric"
                placeholder="e.g. 1000000…"
                autoComplete="off"
                inputSize="sm"
              />
            </div>

            <div className="space-y-1.5">
              <FilterLabel
                label="Max Market Value"
                htmlFor="filter-max-value"
                hint="Use plain numbers (e.g. 50000000) to set a maximum value."
              />
              <Input
                id="filter-max-value"
                name="maxValue"
                type="number"
                value={maxValue}
                onChange={(event) => onMaxValueChange(event.target.value)}
                inputMode="numeric"
                placeholder="e.g. 50000000…"
                autoComplete="off"
                inputSize="sm"
              />
            </div>
          </div>
        ) : null}
      </div>
    </TooltipProvider>
  )
})

export default PlayerFilters
