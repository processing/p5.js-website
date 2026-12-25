import { useEffect, useState } from "preact/hooks";
import Fuse from "fuse.js";
import SearchResults from "../SearchResults";
import { defaultLocale } from "@/src/i18n/const";

interface SearchProviderProps {
  currentLocale?: string;
  uiTranslations: Record<string, string>;
}

type SearchResult = {
  id: number;
  category: string;
  title: string;
  relativeUrl: string;
  description?: string;
  alias?: string;
};

type SearchIndexEntry = Omit<SearchResult, "id" | "category" | "title">;
type SearchIndexData = Record<string, Record<string, SearchIndexEntry>>;

/**
 * SearchProvider this component is responsible for handling client-side search.
 * It reads the search term from query params and fetches the search index for the current locale.
 * It then uses Fuse.js to search the index and display the results.
 * @param {string} currentLocale - The current locale
 */
const SearchProvider = ({
  currentLocale,
  uiTranslations,
}: SearchProviderProps) => {
  const [searchTerm, setSearchTerm] = useState(() => {
    if (typeof window === "undefined") return "";
    return new URLSearchParams(window.location.search).get("term") ?? "";
  });
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searchIndex, setSearchIndex] = useState<Fuse<SearchResult> | null>(
    null,
  );

  // Sync the term query parameter with the current search term
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (searchTerm) {
      if (params.get("term") === searchTerm) return;
      params.set("term", searchTerm);
    } else {
      if (!params.has("term")) return;
      params.delete("term");
    }

    const query = params.toString();
    const nextUrl = `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`;
    history.replaceState(null, "", nextUrl);
  }, [searchTerm]);

  // Fetch the search index for the current locale
  useEffect(() => {
    setSearchIndex(null);

    if (!currentLocale) {
      console.warn("No locale provided to SearchProvider");
      return;
    }

    const flattenData = (data: SearchIndexData) => {
      const flatData: SearchResult[] = [];
      const seenByCategory = new Map<
        string,
        { titles: Set<string>; urls: Set<string> }
      >();
      let flatId = 0;

      // Index localized buckets before -fallback buckets so translations take precedence.
      const orderedCategories = Object.entries(data).sort(
        ([a], [b]) =>
          Number(a.endsWith("-fallback")) - Number(b.endsWith("-fallback")),
      );

      for (const [rawCategory, entries] of orderedCategories) {
        if (!entries) continue;
        const isFallback = rawCategory.endsWith("-fallback");
        const category = rawCategory.replace(/-fallback$/, "");
        let seen = seenByCategory.get(category);
        if (!seen) {
          seen = { titles: new Set(), urls: new Set() };
          seenByCategory.set(category, seen);
        }

        for (const [title, docDetails] of Object.entries(entries)) {
          // Since we are generating these links with Javascript and the
          // middleware doesn't prefix the locale automatically, we need to
          // do it manually here.
          const relativeUrl =
            currentLocale === defaultLocale
              ? docDetails.relativeUrl
              : `/${currentLocale}${docDetails.relativeUrl}`;

          if (isFallback) {
            const alreadyIncluded =
              seen.titles.has(title) ||
              (category !== "libraries" && seen.urls.has(relativeUrl));
            if (alreadyIncluded) continue;
          }

          seen.titles.add(title);
          seen.urls.add(relativeUrl);
          flatData.push({
            id: flatId++,
            category,
            title,
            ...docDetails,
            relativeUrl,
          });
        }
      }

      return flatData;
    };

    const controller = new AbortController();
    fetch(`/search-indices/${currentLocale}.json`, { signal: controller.signal })
      .then((response) => response.json())
      .then((data) => {
        const flatData = flattenData(data);

        const fuseOptions = {
          includeScore: true,
          keys: [
            { name: "title", weight: 0.7 },
            { name: "alias", weight: 0.5 },
            { name: "description", weight: 0.3 },
          ],
          shouldSort: true,
          threshold: 0.3,
        };

        setSearchIndex(new Fuse(flatData, fuseOptions));
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          console.error("Error fetching or indexing data:", error);
        }
      });

    return () => controller.abort();
  }, [currentLocale]);

  // Search after search term updates
  useEffect(() => {
    if (!searchTerm || !searchIndex) {
      setResults([]);
      return;
    }

    setResults(searchIndex.search(searchTerm).map((result) => result.item));
  }, [searchTerm, searchIndex]);

  const handleSearchTermChange = (term?: string) => {
    if (term !== undefined) {
      setSearchTerm(term);
    }
  };

  return (
    <SearchResults
      results={results}
      searchTerm={searchTerm}
      currentLocale={currentLocale as string}
      onSearchChange={handleSearchTermChange}
      uiTranslations={uiTranslations}
    />
  );
};

export default SearchProvider;
