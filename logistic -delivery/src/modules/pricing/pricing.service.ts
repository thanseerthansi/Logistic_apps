import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreatePricingRuleDto } from './dto/create-pricing-rule.dto';
import { UpdatePricingRuleDto } from './dto/update-pricing-rule.dto';
import { CalculatePriceEstimateDto } from './dto/calculate-price-estimate.dto';
import { PricingCalculator } from '../../common/utils/pricing-calculator.util';
import { VehicleType } from '@prisma/client';

@Injectable()
export class PricingService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(clientId?: string, vehicleType?: VehicleType) {
    return this.prisma.pricingRule.findMany({
      where: {
        ...(clientId !== undefined && { clientId }),
        ...(vehicleType && { vehicleType }),
      },
      include: {
        client: {
          select: { id: true, companyName: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const rule = await this.prisma.pricingRule.findUnique({
      where: { id },
      include: {
        client: {
          select: { id: true, companyName: true },
        },
      },
    });

    if (!rule) {
      throw new NotFoundException(`Pricing rule with ID ${id} not found`);
    }

    return rule;
  }

  async create(dto: CreatePricingRuleDto) {
    const targetClientId = dto.clientId || null;
    const existing = await this.prisma.pricingRule.findFirst({
      where: {
        clientId: targetClientId,
        vehicleType: dto.vehicleType,
      },
    });

    if (existing) {
      return this.prisma.pricingRule.update({
        where: { id: existing.id },
        data: {
          baseRate: dto.baseRate,
          perKmRate: dto.perKmRate,
          perKgRate: dto.perKgRate,
          minCharge: dto.minCharge,
        },
        include: {
          client: {
            select: { id: true, companyName: true },
          },
        },
      });
    }

    return this.prisma.pricingRule.create({
      data: {
        clientId: targetClientId,
        vehicleType: dto.vehicleType,
        baseRate: dto.baseRate,
        perKmRate: dto.perKmRate,
        perKgRate: dto.perKgRate,
        minCharge: dto.minCharge,
      },
      include: {
        client: {
          select: { id: true, companyName: true },
        },
      },
    });
  }

  async update(id: string, dto: UpdatePricingRuleDto) {
    await this.findOne(id);

    return this.prisma.pricingRule.update({
      where: { id },
      data: dto,
      include: {
        client: {
          select: { id: true, companyName: true },
        },
      },
    });
  }

  async resolvePricingRule(vehicleType: VehicleType, clientId?: string) {
    // 1. Try client-specific override rule
    if (clientId) {
      const clientRule = await this.prisma.pricingRule.findFirst({
        where: { clientId, vehicleType },
      });
      if (clientRule) return clientRule;
    }

    // 2. Fall back to default platform rule (clientId: null)
    const platformRule = await this.prisma.pricingRule.findFirst({
      where: { clientId: null, vehicleType },
    });
    if (platformRule) return platformRule;

    // 3. Fallback default parameters if database has no rule populated yet
    return {
      baseRate: 50.0,
      perKmRate: 2.5,
      perKgRate: 0.5,
      minCharge: 80.0,
    };
  }

  async calculateEstimate(dto: CalculatePriceEstimateDto) {
    const rule = await this.resolvePricingRule(dto.vehicleType, dto.clientId);
    const estimatedPrice = PricingCalculator.calculatePrice(
      rule,
      dto.distanceKm,
      dto.weightKg,
    );

    return {
      estimatedPrice,
      breakdown: {
        baseRate: Number(rule.baseRate),
        perKmRate: Number(rule.perKmRate),
        perKgRate: Number(rule.perKgRate),
        minCharge: Number(rule.minCharge),
        distanceKm: dto.distanceKm,
        weightKg: dto.weightKg,
        vehicleType: dto.vehicleType,
        appliedClientOverride: !!dto.clientId,
      },
    };
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.pricingRule.delete({
      where: { id },
    });
  }
}
