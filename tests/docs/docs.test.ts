import { describe, expect, it } from "vitest";
import { renderModelTiers, renderPricingSources } from "../../scripts/render-docs";

// The docs are generated from the catalog. If a price or tier changes, these fail until
// `npm run gen:docs` rewrites the files, so the docs can never quietly go stale.
describe("generated docs match the catalog", () => {
  it("PRICING_SOURCES.md", async () => {
    await expect(renderPricingSources()).toMatchFileSnapshot("../../PRICING_SOURCES.md");
  });

  it("MODEL_TIERS.md", async () => {
    await expect(renderModelTiers()).toMatchFileSnapshot("../../MODEL_TIERS.md");
  });
});
