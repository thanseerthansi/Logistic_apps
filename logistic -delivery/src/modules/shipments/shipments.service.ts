import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { PricingService } from '../pricing/pricing.service';
import { DistanceUtil } from '../../common/utils/distance.util';
import { CreateShipmentDto } from './dto/create-shipment.dto';
import { UpdateShipmentDto } from './dto/update-shipment.dto';
import { UpdateShipmentStatusDto } from './dto/update-shipment-status.dto';
import { ShipmentStatus, BillingType, ShipmentPriority } from '@prisma/client';

import { CalculateQuoteDto } from './dto/calculate-quote.dto';
import { calculateHaversineDistanceKm } from '../../common/utils/haversine-distance.util';

@Injectable()
export class ShipmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pricingService: PricingService,
  ) {}

  async calculateQuote(dto: CalculateQuoteDto) {
    const distanceKm = calculateHaversineDistanceKm(
      dto.pickupLat,
      dto.pickupLng,
      dto.dropoffLat,
      dto.dropoffLng,
    );

    const vehicleType = dto.vehicleType || 'TRUCK';
    const estimate = await this.pricingService.calculateEstimate({
      distanceKm: Math.max(distanceKm, 1),
      weightKg: dto.weightKg,
      vehicleType,
      clientId: dto.clientId,
    });

    return {
      distanceKm,
      ...estimate,
    };
  }

  private readonly allowedTransitions: Record<ShipmentStatus, ShipmentStatus[]> = {
    PENDING: [ShipmentStatus.ASSIGNED, ShipmentStatus.CANCELLED],
    ASSIGNED: [ShipmentStatus.ARRIVED_AT_PICKUP, ShipmentStatus.PENDING, ShipmentStatus.CANCELLED],
    ARRIVED_AT_PICKUP: [ShipmentStatus.PICKED_UP, ShipmentStatus.CANCELLED],
    PICKED_UP: [ShipmentStatus.OUT_FOR_DELIVERY, ShipmentStatus.CANCELLED],
    OUT_FOR_DELIVERY: [ShipmentStatus.ARRIVED_AT_DESTINATION, ShipmentStatus.FAILED_DELIVERY],
    ARRIVED_AT_DESTINATION: [ShipmentStatus.DELIVERED, ShipmentStatus.FAILED_DELIVERY],
    FAILED_DELIVERY: [ShipmentStatus.PENDING, ShipmentStatus.ARRIVED_AT_DESTINATION, ShipmentStatus.CANCELLED],
    DELIVERED: [], // Terminal state
    CANCELLED: [], // Terminal state
  };

  validateStateTransition(currentStatus: ShipmentStatus, newStatus: ShipmentStatus) {
    if (currentStatus === newStatus) return;

    const allowed = this.allowedTransitions[currentStatus];
    if (!allowed || !allowed.includes(newStatus)) {
      throw new BadRequestException(
        `Invalid shipment status transition from '${currentStatus}' to '${newStatus}'`,
      );
    }
  }

  async create(dto: CreateShipmentDto, userId: string, isClient: boolean) {
    const targetClientId = isClient ? userId : dto.clientId;
    if (!targetClientId) {
      throw new BadRequestException('Client ID is required to book a shipment');
    }

    const client = await this.prisma.client.findUnique({
      where: { id: targetClientId },
    });
    if (!client) {
      throw new NotFoundException(`Client with ID ${targetClientId} not found`);
    }

    if (client.status === 'SUSPENDED') {
      throw new ForbiddenException('Booking blocked: Client account is suspended');
    }

    // 1. CREDIT LIMIT CHECK (Section 5 requirement)
    if (client.billingType === BillingType.CREDIT) {
      const balance = Number(client.creditBalance);
      const limit = Number(client.creditLimit);
      if (balance >= limit && limit > 0) {
        throw new ForbiddenException(
          `Booking blocked: Account credit balance ($${balance.toFixed(
            2,
          )}) has reached or exceeded your credit limit ($${limit.toFixed(2)}). Please clear outstanding balance before creating new bookings.`,
        );
      }
    }

    // 2. Validate / Resolve pickup warehouse & dropoff destination
    let warehouse;
    if (dto.pickupWarehouseId) {
      warehouse = await this.prisma.warehouse.findUnique({
        where: { id: dto.pickupWarehouseId },
      });
      if (!warehouse) {
        throw new NotFoundException(`Pickup warehouse with ID ${dto.pickupWarehouseId} not found`);
      }
    } else if (dto.customPickupAddress) {
      warehouse = await this.prisma.warehouse.create({
        data: {
          clientId: targetClientId,
          name: dto.customPickupAddress.slice(0, 40),
          address: dto.customPickupAddress,
          lat: dto.customPickupLat || 37.7749,
          lng: dto.customPickupLng || -122.4194,
          contactPerson: dto.customPickupContactPerson || client.contactPerson || 'Dispatch Contact',
          contactPhone: dto.customPickupContactPhone || client.phone || 'N/A',
          operatingHours: '08:00 - 18:00',
        },
      });
    } else {
      throw new BadRequestException('Either pickupWarehouseId or customPickupAddress is required');
    }

    let destination;
    if (dto.dropoffAddressId) {
      destination = await this.prisma.destinationAddress.findUnique({
        where: { id: dto.dropoffAddressId },
      });
      if (!destination) {
        throw new NotFoundException(
          `Dropoff destination address with ID ${dto.dropoffAddressId} not found`,
        );
      }
    } else if (dto.customDropoffAddress) {
      destination = await this.prisma.destinationAddress.create({
        data: {
          clientId: targetClientId,
          label: dto.customDropoffAddress.slice(0, 40),
          address: dto.customDropoffAddress,
          lat: dto.customDropoffLat || 37.8044,
          lng: dto.customDropoffLng || -122.2712,
          contactPerson: dto.customDropoffContactPerson || 'Receiver',
          contactPhone: dto.customDropoffContactPhone || 'N/A',
        },
      });
    } else {
      throw new BadRequestException('Either dropoffAddressId or customDropoffAddress is required');
    }

    // 3. Calculate distance & price estimate
    const distanceKm = DistanceUtil.calculateDistanceKm(
      warehouse.lat,
      warehouse.lng,
      destination.lat,
      destination.lng,
    );

    const priceResult = await this.pricingService.calculateEstimate({
      clientId: targetClientId,
      vehicleType: dto.vehicleType,
      distanceKm: Math.max(distanceKm, 1),
      weightKg: dto.weightKg,
    });

    // 4. Generate reference number
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomCode = Math.floor(1000 + Math.random() * 9000);
    const orderRefNumber = `SHP-${dateStr}-${randomCode}`;

    // 5. Create shipment & audit log record
    const shipment = await this.prisma.shipmentOrder.create({
      data: {
        clientId: targetClientId,
        orderRefNumber,
        pickupWarehouseId: warehouse.id,
        dropoffAddressId: destination.id,
        goodsDescription: dto.goodsDescription,
        weightKg: dto.weightKg,
        volumeM3: dto.volumeM3,
        packageCount: dto.packageCount,
        packageType: dto.packageType,
        requestedPickupDate: new Date(dto.requestedPickupDate),
        requestedPickupWindow: dto.requestedPickupWindow,
        status: ShipmentStatus.PENDING,
        priority: dto.priority || ShipmentPriority.STANDARD,
        specialInstructions: dto.specialInstructions || null,
        requiresSignature: dto.requiresSignature ?? true,
        requiresOtp: dto.requiresOtp ?? false,
        estimatedPrice: priceResult.estimatedPrice,
      },
      include: {
        client: { select: { id: true, companyName: true, email: true, phone: true } },
        pickupWarehouse: true,
        dropoffAddress: true,
      },
    });

    // Create initial audit trail log
    await this.prisma.shipmentStatusLog.create({
      data: {
        shipmentOrderId: shipment.id,
        status: ShipmentStatus.PENDING,
        changedBy: userId,
        note: 'Shipment created and booking confirmed',
      },
    });

    return {
      shipment,
      estimatedDistanceKm: distanceKm,
    };
  }

  async findAll(
    clientId?: string,
    status?: ShipmentStatus,
    priority?: ShipmentPriority,
    search?: string,
  ) {
    return this.prisma.shipmentOrder.findMany({
      where: {
        ...(clientId && { clientId }),
        ...(status && { status }),
        ...(priority && { priority }),
        ...(search && {
          OR: [
            { orderRefNumber: { contains: search, mode: 'insensitive' } },
            { goodsDescription: { contains: search, mode: 'insensitive' } },
          ],
        }),
      },
      include: {
        client: { select: { id: true, companyName: true, phone: true, email: true } },
        pickupWarehouse: true,
        dropoffAddress: true,
        tripStops: {
          include: {
            trip: {
              include: {
                driver: { select: { id: true, name: true, phone: true } },
                vehicle: { select: { id: true, plateNumber: true, type: true } },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const shipment = await this.prisma.shipmentOrder.findUnique({
      where: { id },
      include: {
        client: true,
        pickupWarehouse: true,
        dropoffAddress: true,
        statusLogs: { orderBy: { timestamp: 'desc' } },
        tripStops: {
          include: {
            trip: {
              include: {
                driver: true,
                vehicle: true,
              },
            },
            proofOfDelivery: true,
          },
        },
      },
    });

    if (!shipment) {
      throw new NotFoundException(`Shipment order with ID ${id} not found`);
    }

    return shipment;
  }

  async updateStatus(id: string, dto: UpdateShipmentStatusDto, userId: string) {
    const shipment = await this.findOne(id);

    this.validateStateTransition(shipment.status, dto.status);

    const updated = await this.prisma.shipmentOrder.update({
      where: { id },
      data: { status: dto.status },
      include: {
        client: { select: { id: true, companyName: true } },
        pickupWarehouse: true,
        dropoffAddress: true,
      },
    });

    // Write audit trail log
    await this.prisma.shipmentStatusLog.create({
      data: {
        shipmentOrderId: id,
        status: dto.status,
        changedBy: userId,
        note: dto.note || `Status updated to ${dto.status}`,
      },
    });

    return updated;
  }

  async update(id: string, dto: UpdateShipmentDto) {
    const existing = await this.findOne(id);
    if (existing.status === ShipmentStatus.DELIVERED || existing.status === ShipmentStatus.CANCELLED) {
      throw new BadRequestException(`Cannot edit shipment in '${existing.status}' status`);
    }

    const updated = await this.prisma.shipmentOrder.update({
      where: { id },
      data: {
        ...(dto.goodsDescription && { goodsDescription: dto.goodsDescription }),
        ...(dto.weightKg !== undefined && { weightKg: dto.weightKg }),
        ...(dto.volumeM3 !== undefined && { volumeM3: dto.volumeM3 }),
        ...(dto.packageCount !== undefined && { packageCount: dto.packageCount }),
        ...(dto.packageType && { packageType: dto.packageType }),
        ...(dto.specialInstructions !== undefined && { specialInstructions: dto.specialInstructions }),
        ...(dto.estimatedPrice !== undefined && { estimatedPrice: dto.estimatedPrice }),
        ...(dto.requestedPickupDate && { requestedPickupDate: new Date(dto.requestedPickupDate) }),
        ...(dto.requestedPickupWindow && { requestedPickupWindow: dto.requestedPickupWindow }),
        ...(dto.priority && { priority: dto.priority }),
      },
      include: {
        client: { select: { id: true, companyName: true, email: true, phone: true } },
        pickupWarehouse: true,
        dropoffAddress: true,
      },
    });

    return updated;
  }

  async cancel(id: string, userId: string, reason?: string) {
    const shipment = await this.findOne(id);

    if (
      shipment.status === ShipmentStatus.DELIVERED ||
      shipment.status === ShipmentStatus.CANCELLED
    ) {
      throw new BadRequestException(`Cannot cancel shipment in '${shipment.status}' status`);
    }

    return this.updateStatus(
      id,
      {
        status: ShipmentStatus.CANCELLED,
        note: reason || 'Shipment cancelled by user',
      },
      userId,
    );
  }
}
