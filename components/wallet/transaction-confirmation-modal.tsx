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

"use client";

import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";
import { useState, useEffect } from "react";
import { useWaitForTransactionReceipt } from "wagmi";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { CheckCircle, Clock, XCircle, ExternalLink, Copy } from "lucide-react";
import { format } from "date-fns";
import Link from "next/link";
import { getNetworkName } from "@/lib/utils/chain-utils";
import { serializeTransaction } from "@/lib/payments/serialize-transaction";
import type { Database } from "@/types/supabase";

type TransactionRow = Database["public"]["Tables"]["transactions"]["Row"];

interface TransactionData {
  id: string;
  usdcAmount: number;
  txHash: string;
  chainId: number;
  status: TransactionRow["status"];
  createdAt: string;
  fee?: number;
  networkName?: string;
}

interface TransactionConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  transaction: TransactionData | null;
  onRetry?: () => void;
}

const DetailRow = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="flex justify-between items-center">
    <span className="text-sm text-muted-foreground">{label}</span>
    <span className="font-medium">{value}</span>
  </div>
);

export function TransactionConfirmationModal({ transaction, ...props }: TransactionConfirmationModalProps) {
  if (!transaction || !props.isOpen) return null;

  // Keep receipt polling, realtime updates and timestamps local to this purchase.
  return <PurchaseConfirmation key={transaction.id} transaction={transaction} {...props} />;
}

function PurchaseConfirmation({
  isOpen,
  onClose,
  transaction,
  onRetry,
}: TransactionConfirmationModalProps & { transaction: TransactionData }) {
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [tx, setTx] = useState(transaction);

  const { data: receipt, isSuccess: isReceiptConfirmed } = useWaitForTransactionReceipt({
    hash: transaction.txHash as `0x${string}`,
    chainId: transaction.chainId,
    confirmations: 1,
    query: {
      enabled: tx.status === "pending",
    },
  });

  useEffect(() => {
    if (tx.status !== "pending" || !isReceiptConfirmed || !receipt) return;
    const controller = new AbortController();
    const { signal } = controller;

    const updateTransactionStatus = async () => {
      try {
        // The server re-verifies the receipt on its own RPC, which can lag the
        // wallet's by a few seconds (409 = not confirmed there yet), so retry.
        let response: Response | undefined;
        for (let attempt = 0; attempt < 5; attempt++) {
          if (signal.aborted) return;
          response = await fetch(`/api/transactions/${transaction.id}`, {
            method: "PATCH",
            signal,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              status: "complete",
              txHash: transaction.txHash,
            }),
          });
          if (response.status !== 409 || attempt === 4) break;
          await new Promise((resolve) => setTimeout(resolve, 2000));
        }

        if (!response?.ok || signal.aborted) return;
        const { transaction: update }: {
          transaction?: Pick<TransactionData, "id" | "status"> & Partial<ReturnType<typeof serializeTransaction>>;
        } = await response.json();
        if (signal.aborted || update?.id !== transaction.id) return;

        // Already-settled purchases only return an ID, status and timestamp.
        setTx(prev => ({ ...prev, ...update, txHash: update.txHash ?? prev.txHash }));
        setLastUpdated(new Date());
        if (update.status === "complete" || update.status === "confirmed") {
          toast.success("Transaction confirmed on-chain!");
        }
      } catch (error) {
        if (signal.aborted) return;
        console.error("Failed to update transaction status:", error);
      }
    };

    updateTransactionStatus();
    return () => controller.abort();
  }, [transaction, tx.status, isReceiptConfirmed, receipt]);

  useEffect(() => {
    let channel: RealtimeChannel;
    let supabase: SupabaseClient;
    let isMounted = true;

    (async () => {
      const { createClient } = await import("@/lib/supabase/client");
      if (!isMounted) return;
      supabase = createClient();

      channel = supabase
        .channel("user_transaction_changes")
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "transactions", filter: `id=eq.${transaction.id}` },
          payload => {
            if (!isMounted) return;

            const updatedTx = payload.new as TransactionRow;

            if (updatedTx.id === transaction.id && updatedTx.status !== transaction.status) {
              const update = serializeTransaction(updatedTx);
              setTx(prev => ({
                ...prev,
                ...update,
                txHash: update.txHash ?? prev.txHash,
                fee: updatedTx.fee_usdc,
              }));
              setLastUpdated(new Date());

              if (updatedTx.status === "confirmed" || updatedTx.status === "complete") {
                toast.success("Transaction confirmed!", {
                  description: `${updatedTx.amount_usdc} credits added to your account.`,
                });
              } else if (updatedTx.status === "failed") {
                toast.error("Transaction failed", {
                  description: "Your transaction was not successful.",
                });
              }

              window.dispatchEvent(new CustomEvent('transaction-updated', {
                detail: updatedTx
              }));
            }
          }
        )
        .subscribe();
    })();

    return () => {
      isMounted = false;
      if (supabase && channel) supabase.removeChannel(channel);
    };
  }, [transaction]);

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Copied to clipboard");
    } catch {
      toast.error("Failed to copy");
    }
  };

  const statusConfig = {
    pending: {
      icon: Clock,
      color: "text-yellow-600",
      bgColor: "bg-yellow-50",
      badgeVariant: "secondary" as const,
      title: "Transaction Pending",
      description: "Your transaction is being processed on the blockchain...",
    },
    completed: {
      icon: CheckCircle,
      color: "text-blue-600",
      bgColor: "bg-blue-50",
      badgeVariant: "secondary" as const,
      title: "Transaction Confirmed!",
      description: "Your transaction is confirmed on-chain. Waiting for Circle to process...",
    },
    confirmed: {
      icon: CheckCircle,
      color: "text-green-600",
      bgColor: "bg-green-50",
      badgeVariant: "default" as const,
      title: "Payment Confirmed!",
      description: "Your credits have been successfully added to your account.",
    },
    failed: {
      icon: XCircle,
      color: "text-red-600",
      bgColor: "bg-red-50",
      badgeVariant: "destructive" as const,
      title: "Transaction Failed",
      description: "Your transaction was unsuccessful. Please try again or contact support.",
    },
    complete: {
      icon: CheckCircle,
      color: "text-green-600",
      bgColor: "bg-green-50",
      badgeVariant: "default" as const,
      title: "Transaction Complete!",
      description: "Your credits have been successfully added to your account.",
    },
  };

  const config = statusConfig[tx.status];
  const StatusIcon = config.icon;
  const networkName = tx.networkName || getNetworkName(tx.chainId);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className={`w-16 h-16 rounded-full ${config.bgColor} flex items-center justify-center mx-auto mb-4`}>
            <StatusIcon className={`w-8 h-8 ${config.color}`} />
          </div>
          <DialogTitle className="text-center">{config.title}</DialogTitle>
          <DialogDescription className="text-center">
            {config.description}
          </DialogDescription>
        </DialogHeader>

        <Card>
          <CardContent className="pt-6 space-y-4">
            <DetailRow
              label="Status"
              value={
                <div className="flex items-center gap-2">
                  <Badge variant={config.badgeVariant}>
                    {tx.status.charAt(0).toUpperCase() + tx.status.slice(1)}
                  </Badge>
                </div>
              }
            />

            <Separator />

            <DetailRow
              label="Credits Purchased"
              value={`${tx.usdcAmount} credits`}
            />

            <DetailRow
              label="USDC Amount"
              value={`$${tx.usdcAmount}`}
            />

            {typeof tx.fee === "number" && tx.fee > 0 && (
              <DetailRow
                label="Network Fee"
                value={`$${tx.fee.toFixed(2)}`}
              />
            )}

            <Separator />

            <DetailRow
              label="Network"
              value={networkName}
            />

            <DetailRow
              label="Transaction Hash"
              value={
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs">
                    {(() => {
                      const hash = tx.txHash;
                      if (!hash) return "N/A";
                      return `${hash.slice(0, 10)}...${hash.slice(-8)}`;
                    })()}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0"
                    onClick={() => copyToClipboard(tx.txHash)}
                  >
                    <Copy className="w-3 h-3" />
                  </Button>
                </div>
              }
            />

            <DetailRow
              label="Timestamp"
              value={(() => {
                const timestamp = tx.createdAt;
                if (!timestamp) return "N/A";
                try {
                  return format(new Date(timestamp), "PPpp");
                } catch {
                  return "Invalid date";
                }
              })()}
            />

            {lastUpdated && (
              <DetailRow
                label="Last Updated"
                value={format(lastUpdated, "pp")}
              />
            )}
          </CardContent>
        </Card>

        <div className="flex flex-col gap-2">
          <Button asChild variant="outline" className="w-full">
            <Link href={`https://testnet.arcscan.app/tx/${tx.txHash}`} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="w-4 h-4 mr-2" />
              View on Explorer
            </Link>
          </Button>

          {tx.status === "failed" && onRetry && (
            <Button onClick={onRetry} variant="default" className="w-full">
              Try Again
            </Button>
          )}

          {(tx.status === "confirmed" || tx.status === "complete") && (
            <Button asChild className="w-full">
              <Link href="/dashboard">
                View Transaction History
              </Link>
            </Button>
          )}

          <Button variant="ghost" onClick={onClose} className="w-full">
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
