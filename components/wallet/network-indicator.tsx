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

import { arcTestnet } from "@/lib/wagmi/config";
import { useNetworkSupport } from "@/lib/wagmi/useNetworkSupport";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function NetworkIndicator() {
  const {
    isConnected,
    isSupported,
    currentChainName,
    currentChainId,
    trySwitch,
  } = useNetworkSupport();

  if (!isConnected) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant={isSupported ? "default" : "destructive"} size="sm">
          {currentChainName || "Unknown Network"}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuLabel>Testnets</DropdownMenuLabel>
        <DropdownMenuGroup>
          <DropdownMenuItem
            key={arcTestnet.id}
            disabled={arcTestnet.id === currentChainId}
            onClick={() => trySwitch(arcTestnet.id)}
          >
            {arcTestnet.name}
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
