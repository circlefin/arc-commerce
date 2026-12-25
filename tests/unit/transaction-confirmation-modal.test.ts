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

import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { TransactionConfirmationModal } from "@/components/wallet/transaction-confirmation-modal";

vi.mock("wagmi", () => ({ useWaitForTransactionReceipt: () => ({}) }));
vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children }: { children: ReactNode }) => children,
  DialogContent: "div",
  DialogHeader: "header",
  DialogTitle: "h2",
  DialogDescription: "p",
}));

it("shows the purchased credits separately from the amount paid", () => {
  const html = renderToStaticMarkup(createElement(TransactionConfirmationModal, {
    isOpen: true,
    onClose: () => {},
    transaction: {
      id: "purchase-1",
      credits: 20,
      usdcAmount: 5,
      txHash: "0x" + "ab".repeat(32),
      chainId: 5042002,
      status: "pending",
      createdAt: "2026-01-01T00:00:00Z",
    },
  }));

  expect(html).toContain("20 credits");
  expect(html).toContain("$5");
  expect(html).not.toContain("5 credits");
});
