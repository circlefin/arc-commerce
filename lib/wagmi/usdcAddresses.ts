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

import {
  mainnet,
  base,
  polygon,
  arbitrum,
  optimism,
  polygonAmoy,
  arbitrumSepolia,
  optimismSepolia,
} from "wagmi/chains";
import { CHAIN_IDS_TO_USDC_ADDRESSES } from "@/lib/chains";

export const USDC_ADDRESSES: Record<number, `0x${string}`> = {
  // Mainnets
  [mainnet.id]: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
  [base.id]: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
  [polygon.id]: "0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174",
  [arbitrum.id]: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831",
  [optimism.id]: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85",
  // Other testnets
  [polygonAmoy.id]: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359",
  [arbitrumSepolia.id]: "0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d",
  [optimismSepolia.id]: "0x09D1D7d6b9d4B4b0597F64E299fB2C89F76DdF24",
  // Purchases must use the same token as the server's transfer verifier.
  ...CHAIN_IDS_TO_USDC_ADDRESSES,
};

export function getUsdcAddress(chainId?: number) {
  return chainId ? USDC_ADDRESSES[chainId] : undefined;
}
