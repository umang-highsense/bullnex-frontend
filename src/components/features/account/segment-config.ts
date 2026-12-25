import type { Segment } from "@/lib/mock/common";
import type { BrokerageType, MarginType } from "@/lib/mock/accounts";

/**
 * What differs between the 8 market segments. One <SegmentSettings> component
 * reads this instead of having 8 near-identical panels.
 */
export interface SegmentConfig {
  label: string;
  description: string;
  /** Brokerage type choices for client accounts. */
  clientBrokerageTypes: BrokerageType[];
  /** Brokerage type choices for dealer / master accounts. */
  dealerBrokerageTypes: BrokerageType[];
  /** Dealer path shows "Min % wise" and "Min lot wise" brokerage inputs. */
  dealerMinFields: boolean;
  /** Margin types offered for this segment. */
  marginTypes: MarginType[];
  /** Script limit rows have an L/Q/V selector. */
  lqv: boolean;
  /** Script limit rows have a Strike field (options / international). */
  strike: boolean;
  /** Currency sign shown in money fields (international segments). */
  currency?: string;
}

const fixPct: BrokerageType[] = ["FIX", "PERCENTAGE"];
const fixPctLot: BrokerageType[] = ["FIX", "PERCENTAGE", "LOT"];
const fixLot: BrokerageType[] = ["FIX", "LOT"];

export const SEGMENT_CONFIG: Record<Segment, SegmentConfig> = {
  NSE: {
    label: "NSE",
    description: "NSE equity & futures",
    clientBrokerageTypes: fixPct,
    dealerBrokerageTypes: fixPct,
    dealerMinFields: true,
    marginTypes: ["lot", "amount", "percentage"],
    lqv: true,
    strike: false,
  },
  MCX: {
    label: "MCX",
    description: "MCX commodity futures",
    clientBrokerageTypes: fixPctLot,
    dealerBrokerageTypes: fixPctLot,
    dealerMinFields: true,
    marginTypes: ["lot"],
    lqv: false,
    strike: false,
  },
  NOPT: {
    label: "NOPT",
    description: "NSE index & stock options",
    clientBrokerageTypes: fixPctLot,
    dealerBrokerageTypes: fixPctLot,
    dealerMinFields: true,
    marginTypes: ["lot"],
    lqv: false,
    strike: true,
  },
  MOPT: {
    label: "MOPT",
    description: "MCX commodity options",
    clientBrokerageTypes: fixPct,
    dealerBrokerageTypes: fixLot,
    dealerMinFields: false,
    marginTypes: ["lot"],
    lqv: false,
    strike: true,
  },
  NCDS: {
    label: "NCDS",
    description: "NSE currency derivatives",
    clientBrokerageTypes: fixPct,
    dealerBrokerageTypes: fixLot,
    dealerMinFields: false,
    marginTypes: ["lot"],
    lqv: false,
    strike: false,
  },
  FOREX: {
    label: "FOREX",
    description: "Spot forex & metals",
    clientBrokerageTypes: fixPct,
    dealerBrokerageTypes: fixLot,
    dealerMinFields: false,
    marginTypes: ["lot"],
    lqv: false,
    strike: true,
    currency: "$",
  },
  COMEX: {
    label: "COMEX",
    description: "COMEX metals & energy",
    clientBrokerageTypes: fixPct,
    dealerBrokerageTypes: fixLot,
    dealerMinFields: false,
    marginTypes: ["lot"],
    lqv: false,
    strike: true,
    currency: "$",
  },
  GLOBAL: {
    label: "GLOBAL",
    description: "Global indices & CFDs",
    clientBrokerageTypes: fixPct,
    dealerBrokerageTypes: fixLot,
    dealerMinFields: false,
    marginTypes: ["lot"],
    lqv: false,
    strike: true,
    currency: "$",
  },
};

export const brokerageTypeLabel: Record<BrokerageType, string> = {
  FIX: "Fix",
  PERCENTAGE: "Percentage",
  LOT: "Lot",
};

export const marginTypeLabel: Record<MarginType, string> = {
  lot: "Lot",
  amount: "Amount",
  percentage: "Percentage",
};
