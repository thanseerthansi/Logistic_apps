export interface PricingRuleSpec {
  baseRate: number | string | any;
  perKmRate: number | string | any;
  perKgRate: number | string | any;
  minCharge: number | string | any;
}

export class PricingCalculator {
  static calculatePrice(
    rule: PricingRuleSpec,
    distanceKm: number,
    weightKg: number,
  ): number {
    const base = Number(rule.baseRate);
    const perKm = Number(rule.perKmRate);
    const perKg = Number(rule.perKgRate);
    const min = Number(rule.minCharge);

    const calculated = base + distanceKm * perKm + weightKg * perKg;
    const finalPrice = Math.max(calculated, min);
    return Math.round(finalPrice * 100) / 100;
  }
}
