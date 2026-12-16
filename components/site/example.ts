// The worked example shown on the home page, run through the real engine at the catalog's date,
// so every number on the landing page comes from the same maths as the tool.

import { CATALOG_VERSION } from "@/lib/catalog/models";
import { analyzeWorkload } from "@/lib/engine/analyze";
import { EXAMPLE_WORKLOAD } from "@/lib/workload/defaults";

export const EXAMPLE_RESULT = analyzeWorkload(EXAMPLE_WORKLOAD, CATALOG_VERSION);
export const EXAMPLE_SHARE = EXAMPLE_RESULT.monthlySaving / EXAMPLE_RESULT.totals.current;
