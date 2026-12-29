// SPDX-License-Identifier: Apache-2.0

import { describe, expect, it } from "vitest";
import { getExplorerUrl } from "@/lib/utils/chain-utils";

describe("getExplorerUrl", () => {
  it.each([
    ["ARC-TESTNET", "5042002", "https://testnet.arcscan.app"],
    ["ETH-SEPOLIA", "11155111", "https://sepolia.etherscan.io"],
    ["AVAX-FUJI", "43113", "https://testnet.snowtrace.io"],
    ["BASE-SEPOLIA", "84532", "https://sepolia.basescan.org"],
  ])("links %s wallet and transaction rows to the same explorer", (name, id, base) => {
    for (const chain of [name, id, Number(id)]) {
      expect(getExplorerUrl(chain, undefined, "0xabc")).toBe(`${base}/address/0xabc`);
      expect(getExplorerUrl(chain, "0xdef")).toBe(`${base}/tx/0xdef`);
    }
  });

  it.each(["UNKNOWN", "5042002-other", "999", "", null])(
    "does not guess an explorer for %s",
    (chain) => {
      expect(getExplorerUrl(chain, undefined, "0xabc")).toBeNull();
    },
  );
});
