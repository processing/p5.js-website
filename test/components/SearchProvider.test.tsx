import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/preact";
import { afterEach, expect, it, suite, vi } from "vitest";
import SearchProvider from "@components/SearchProvider";

const uiTranslations = {
  Search: "Search",
  "No Results": "No Results",
  Reference: "Reference",
};

const responseWith = (data: unknown) =>
  ({ json: vi.fn().mockResolvedValue(data) }) as unknown as Response;

suite("SearchProvider", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    history.replaceState(null, "", "/");
  });

  it("reuses the search index for new terms", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      responseWith({
        reference: {
          "createCanvas()": {
            relativeUrl: "/reference/p5/createCanvas",
            alias: "createCanvas",
          },
          "circle()": {
            relativeUrl: "/reference/p5/circle",
            alias: "circle",
          },
        },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    history.replaceState(null, "", "/search/?term=createCanvas");

    render(
      <SearchProvider currentLocale="en" uiTranslations={uiTranslations} />,
    );

    expect(
      await screen.findByRole("link", { name: "createCanvas()" }),
    ).toBeTruthy();

    const searchInput = screen.getByLabelText("Search through site content");
    fireEvent.input(searchInput, { target: { value: "circle" } });
    fireEvent.keyDown(searchInput, { key: "Enter" });

    expect(await screen.findByRole("link", { name: "circle()" })).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("clears the old index while a new locale loads", async () => {
    let resolveSpanishResponse: (response: Response) => void = () => {};
    const spanishResponse = new Promise<Response>((resolve) => {
      resolveSpanishResponse = resolve;
    });
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        responseWith({
          reference: {
            "English result": {
              relativeUrl: "/reference/english",
              alias: "shared",
            },
          },
        }),
      )
      .mockReturnValueOnce(spanishResponse);
    vi.stubGlobal("fetch", fetchMock);
    history.replaceState(null, "", "/search/?term=shared");

    const { rerender } = render(
      <SearchProvider currentLocale="en" uiTranslations={uiTranslations} />,
    );

    expect(
      await screen.findByRole("link", { name: "English result" }),
    ).toBeTruthy();
    const firstRequestSignal = fetchMock.mock.calls[0][1]
      ?.signal as AbortSignal;

    rerender(
      <SearchProvider currentLocale="es" uiTranslations={uiTranslations} />,
    );

    await waitFor(() => expect(firstRequestSignal.aborted).toBe(true));
    await waitFor(() =>
      expect(screen.queryByRole("link", { name: "English result" })).toBeNull(),
    );

    await act(async () => {
      resolveSpanishResponse(
        responseWith({
          reference: {
            "Spanish result": {
              relativeUrl: "/reference/spanish",
              alias: "shared",
            },
          },
        }),
      );
    });

    const spanishResult = await screen.findByRole("link", {
      name: "Spanish result",
    });
    expect(spanishResult.getAttribute("href")).toBe("/es/reference/spanish");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("deduplicates localized entries against -fallback entries", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      responseWith({
        "reference-fallback": {
          "abs()": {
            relativeUrl: "/reference/p5/abs",
            description: "English description",
            alias: "abs",
          },
          "circle()": {
            relativeUrl: "/reference/p5/circle",
            alias: "circle",
          },
        },
        reference: {
          "abs()": {
            relativeUrl: "/reference/p5/abs",
            description: "Descripcion en espanol",
            alias: "abs",
          },
        },
        examples: {
          Rotar: {
            relativeUrl: "/examples/Transformation-Rotate",
            description: "rotation",
          },
        },
        "examples-fallback": {
          Rotate: {
            relativeUrl: "/examples/Transformation-Rotate",
            description: "rotation",
          },
        },
        libraries: {
          "p5.xr": {
            relativeUrl: "/libraries/",
            description: "Libreria",
          },
        },
        "libraries-fallback": {
          "p5.xr": {
            relativeUrl: "/libraries/",
            description: "VR/AR library",
          },
          "p5.ble.js": {
            relativeUrl: "/libraries/",
            description: "BLE library",
          },
        },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    history.replaceState(null, "", "/es/search/?term=abs");

    render(
      <SearchProvider currentLocale="es" uiTranslations={uiTranslations} />,
    );

    const absLinks = await screen.findAllByRole("link", { name: "abs()" });
    expect(absLinks).toHaveLength(1);
    expect(absLinks[0].getAttribute("href")).toBe("/es/reference/p5/abs");

    const searchInput = screen.getByLabelText("Search through site content");
    fireEvent.input(searchInput, { target: { value: "rotation" } });
    fireEvent.keyDown(searchInput, { key: "Enter" });

    expect(await screen.findByRole("link", { name: "Rotar" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Rotate" })).toBeNull();

    fireEvent.input(searchInput, { target: { value: "p5." } });
    fireEvent.keyDown(searchInput, { key: "Enter" });

    expect(await screen.findAllByRole("link", { name: "p5.xr" })).toHaveLength(
      1,
    );
    expect(screen.getByRole("link", { name: "p5.ble.js" })).toBeTruthy();
  });
});
