// The addresses of `node:net`. What they do is in Blood: pkg/bless/src/lib/addresses.blood.
export interface BlockList {
  readonly rules: string[];
  addAddress: (address: string | SocketAddress, family?: string) => void;
  addRange: (start: string | SocketAddress, end: string | SocketAddress, family?: string) => void;
  addSubnet: (network: string | SocketAddress, prefix: number, family?: string) => void;
  check: (address: string | SocketAddress, family?: string) => boolean;
}
export interface SocketAddress { readonly address: string; readonly family: "ipv4" | "ipv6"; readonly flowlabel: number; readonly port: number }
interface Native {
  isIP: (input: unknown) => 0 | 4 | 6;
  isIPv4: (input: unknown) => boolean;
  isIPv6: (input: unknown) => boolean;
  BlockList: { new (): BlockList; isBlockList: (value: unknown) => boolean };
  SocketAddress: { new (options?: { address?: string; family?: string; flowlabel?: number; port?: number }): SocketAddress; parse: (input: string) => SocketAddress | undefined };
}
export const { isIP, isIPv4, isIPv6, BlockList, SocketAddress } = __ps_lib("addresses") as Native;
