"use client"

import { useState, useCallback, useMemo, useEffect, useRef } from "react"
import { convert } from "@/lib/convert"
import { usePlayersQuery } from "@/features/players/hooks/usePlayersQuery"
import {
  useCatalogueSuggestions,
  usePlayerSearchMutation,
  useSearchNoticeQuery,
} from "@/features/search/hooks/usePlayerSearchMutation"
import { useDebounce } from "@/lib/hooks/useDebounce"
import type { SearchPlayerType } from "@/lib/types/type"
import { SearchResultsList } from "@/features/search/components/search-results-list"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import { useToast } from "@/lib/hooks/useToast"
import { Panel } from "@/components/ui/panel"
import { SectionHeader } from "@/components/ui/section-header"
import { StatusState } from "@/components/ui/status-state"
import { PageContainer } from "@/components/ui/page-container"
import { FeatureGuide } from "@/components/ui/feature-guide"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { searchGuideSections } from "@/features/search/components/search-guide"

export function PlayerSearchPanel({ initialQuery }: { initialQuery: string }) {
  // A failed background players load only degrades local filtering — the server
  // search still works, so we never throw it up to the global error page.
  const { data: players } = usePlayersQuery()
  const [name, setName] = useState(initialQuery)
  const submittedFromHeader = initialQuery.length >= 3 && initialQuery.length <= 100
  const [showServerResults, setShowServerResults] = useState(submittedFromHeader)
  const headerSearch = useRef(submittedFromHeader)
  const [validationMessage, setValidationMessage] = useState("")
  const debouncedName = useDebounce(name.trim(), 300)
  const router = useRouter()
  const { data: session } = useSession()
  const toast = useToast()
  const loggedIn = !!session?.user?.email
  const suggestions = useCatalogueSuggestions(debouncedName, loggedIn && !showServerResults)
  const { data: searchNotice } = useSearchNoticeQuery()

  const localResults = useMemo(() => {
    if (!players || debouncedName.length === 0) return []

    const searchTerm = convert(debouncedName).toLowerCase()
    if (!searchTerm) return []
    return players?.filter((player) =>
      [player.name, player.fullName, player.title, player.currentClub, player.country]
        .map((p) => convert(p).toLowerCase())
        .some((p) => p.includes(searchTerm)),
    )
  }, [players, debouncedName])

  const {
    mutate,
    data: serverResults,
    isPending,
    isError: isSearchingError,
  } = usePlayerSearchMutation()

  // The header form already submitted a search. Wait for the session, then
  // run it once, including providers beyond the local catalogue.
  useEffect(() => {
    if (!loggedIn || !headerSearch.current) return
    headerSearch.current = false
    mutate(initialQuery)
  }, [initialQuery, loggedIn, mutate])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setName(e.target.value)
    headerSearch.current = false
    setShowServerResults(false)
    setValidationMessage("")
  }

  const handleSearch = useCallback(() => {
    if (!loggedIn) {
      router.push("/login?callbackUrl=" + encodeURIComponent("/search"))
      return
    }
    const query = name.trim()

    if (query.length < 3) {
      const message = "Please enter at least 3 characters."
      setValidationMessage(message)
      toast.info(message)
      return
    }

    setValidationMessage("")
    headerSearch.current = false
    setShowServerResults(true)
    mutate(query)
  }, [name, mutate, loggedIn, router, toast])

  const results = useMemo(() => {
    const matches: SearchPlayerType[] =
      showServerResults && loggedIn
        ? (serverResults ?? [])
        : loggedIn && debouncedName.length >= 3
          ? (suggestions.data ?? [])
          : []
    if (!showServerResults && debouncedName !== name.trim()) return []
    const savedIds = new Set(matches.map((player) => player._id).filter(Boolean))
    const sourceIds = new Set(matches.map((player) => player.transfermarktId).filter(Boolean))
    const sportsIds = new Set(matches.map((player) => player.sportsDbId).filter(Boolean))
    return [
      ...matches,
      ...localResults.filter(
        (player) =>
          !savedIds.has(player._id) &&
          !(player.transfermarktId && sourceIds.has(player.transfermarktId)) &&
          !(player.sportsDbId && sportsIds.has(player.sportsDbId)),
      ),
    ]
  }, [
    showServerResults,
    serverResults,
    loggedIn,
    debouncedName,
    suggestions.data,
    localResults,
    name,
  ])

  return (
    <PageContainer className="space-y-5" size="wide">
      <SectionHeader
        title="Search"
        description={
          loggedIn
            ? "Search saved players, Transfermarkt and online sources."
            : "Search saved players or sign in to find Transfermarkt profiles."
        }
        icon="SparklesIcon"
        badge={
          name.trim() ? `${results.length} match${results.length === 1 ? "" : "es"}` : undefined
        }
        right={
          <FeatureGuide
            guideId="search"
            title="How Search Works"
            description="This page supports fast local filtering plus on-demand backend search."
            sections={searchGuideSections}
            triggerLabel="Search help"
          />
        }
      />

      {searchNotice ? (
        <StatusState tone="error" title="Player search is limited" description={searchNotice} />
      ) : null}

      <Panel tone="soft" className="space-y-3 sm:p-[26px]">
        <form
          className="flex w-full flex-col items-stretch justify-center gap-2 sm:flex-row"
          onSubmit={(event) => {
            event.preventDefault()
            handleSearch()
          }}
          role="search"
        >
          <label htmlFor="player-search" className="sr-only">
            Player name
          </label>
          <Input
            id="player-search"
            name="playerName"
            type="search"
            className="h-12 px-4"
            onChange={handleChange}
            value={name}
            placeholder="Enter player name…"
            maxLength={100}
            autoComplete="off"
            spellCheck={false}
            aria-invalid={Boolean(validationMessage)}
            aria-describedby={validationMessage ? "player-search-error" : undefined}
          />
          <Button
            type="submit"
            variant="primary"
            size="md"
            className="h-12 w-full sm:w-40"
            disabled={isPending}
          >
            {isPending ? "Searching…" : "Search"}
          </Button>
        </form>

        {validationMessage && (
          <div id="player-search-error">
            <StatusState tone="error" title={validationMessage} />
          </div>
        )}
      </Panel>

      {!showServerResults && suggestions.isFetching ? (
        <p role="status" className="text-sm text-stone-500">
          Searching Transfermarkt…
        </p>
      ) : null}
      {!showServerResults && loggedIn && suggestions.isError ? (
        <p role="status" className="text-sm text-stone-500">
          Suggestions unavailable. Press Search to try again.
        </p>
      ) : null}
      {showServerResults && isPending && (
        <StatusState
          tone="loading"
          title="Searching players"
          description="Checking saved players, Transfermarkt and online sources."
        />
      )}

      {!showServerResults &&
        loggedIn &&
        debouncedName === name.trim() &&
        debouncedName.length >= 3 &&
        !suggestions.isFetching &&
        !suggestions.isError &&
        !results.length && (
          <p role="status" className="text-sm text-stone-600">
            No local match. Press Search to check online sources.
          </p>
        )}
      {showServerResults && isSearchingError && !isPending ? (
        <StatusState
          tone="error"
          title="Search is temporarily unavailable"
          description="The online search could not be completed. Please try again."
          action={
            <Button type="button" onClick={handleSearch} variant="primary" size="md">
              Try again
            </Button>
          }
        />
      ) : showServerResults && loggedIn && serverResults && results.length === 0 && !isPending ? (
        <StatusState
          tone="empty"
          title="No matching players found"
          description="Please check the spelling and try again."
        />
      ) : (
        <SearchResultsList players={results} />
      )}
    </PageContainer>
  )
}
