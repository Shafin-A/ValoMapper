import { ensureAbsoluteUrl, getYoutubeEmbedUrl } from "@/lib/url";

describe("getYoutubeEmbedUrl", () => {
  it("returns null for an empty URL", () => {
    expect(getYoutubeEmbedUrl("")).toBeNull();
  });

  it("converts watch URLs", () => {
    expect(
      getYoutubeEmbedUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ"),
    ).toBe("https://www.youtube.com/embed/dQw4w9WgXcQ");
  });

  it("converts short links", () => {
    expect(getYoutubeEmbedUrl("https://youtu.be/dQw4w9WgXcQ")).toBe(
      "https://www.youtube.com/embed/dQw4w9WgXcQ",
    );
  });

  it("accepts existing embed URLs", () => {
    expect(
      getYoutubeEmbedUrl("https://www.youtube.com/embed/dQw4w9WgXcQ"),
    ).toBe("https://www.youtube.com/embed/dQw4w9WgXcQ");
  });

  it("rejects videos whose id is not 11 characters", () => {
    expect(getYoutubeEmbedUrl("https://youtu.be/short")).toBeNull();
  });

  it("rejects URLs that are not YouTube links", () => {
    expect(getYoutubeEmbedUrl("https://example.com/video")).toBeNull();
  });
});

describe("ensureAbsoluteUrl", () => {
  it("returns empty input unchanged", () => {
    expect(ensureAbsoluteUrl("")).toBe("");
  });

  it("keeps absolute http and https URLs", () => {
    expect(ensureAbsoluteUrl("http://example.com/a")).toBe(
      "http://example.com/a",
    );
    expect(ensureAbsoluteUrl("https://example.com/a")).toBe(
      "https://example.com/a",
    );
  });

  it("prefixes protocol-relative input with https", () => {
    expect(ensureAbsoluteUrl("example.com/a")).toBe("https://example.com/a");
  });

  it("blocks dangerous protocols", () => {
    expect(ensureAbsoluteUrl("javascript:alert(1)")).toBe("");
    expect(ensureAbsoluteUrl("  JavaScript:alert(1)")).toBe("");
    expect(ensureAbsoluteUrl("data:text/html,hello")).toBe("");
    expect(ensureAbsoluteUrl("vbscript:msgbox(1)")).toBe("");
  });
});
