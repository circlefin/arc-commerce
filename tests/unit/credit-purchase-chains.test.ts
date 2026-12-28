/**
 * Copyright 2025 Circle Internet Group, Inc.  All rights reserved.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from "vitest";
import { CHAIN_IDS_TO_USDC_ADDRESSES, SUPPORTED_CHAINS, isCreditPurchaseChain } from "@/lib/chains";
import { SUPPORTED_CHAINS as walletChains } from "@/lib/wagmi/config";
import { getUsdcAddress } from "@/lib/wagmi/usdcAddresses";

describe("credit purchase networks", () => {
  it.each(SUPPORTED_CHAINS)("configures chain %i with the token used for verification", (id) => {
    const chain = walletChains.find((chain) => chain.id === id);
    expect(chain).toMatchObject({ testnet: true });
    expect(isCreditPurchaseChain(id)).toBe(true);
    expect(getUsdcAddress(id)).toBeDefined();
    expect(getUsdcAddress(id)).toBe(CHAIN_IDS_TO_USDC_ADDRESSES[id]);
  });

  const purchaseIds = new Set<number>(SUPPORTED_CHAINS);
  const walletOnly = walletChains.filter(({ id }) => !purchaseIds.has(id));

  it.each(walletOnly)("blocks purchases on $name even with a USDC contract", ({ id }) => {
    expect(getUsdcAddress(id)).toBeDefined();
    expect(isCreditPurchaseChain(id)).toBe(false);
  });

  it.each([undefined, null, 999999999, "5042002"])("rejects an invalid chain ID (%s)", (id) => {
    expect(isCreditPurchaseChain(id)).toBe(false);
  });
});
