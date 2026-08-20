import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CapacityCalculator } from '../../common/utils/capacity-calculator.util';
import { CreateTripDto } from './dto/create-trip.dto';
import { UpdateTripStatusDto } from './dto/update-trip-status.dto';
import { ReorderStopsDto } from './dto/reorder-stops.dto';
import {
  TripStatus,
  StopType,
  StopStatus,
  ShipmentStatus,
  DriverStatus,
  VehicleStatus,
} from '@prisma/client';

@Injectable()
export class TripsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateTripDto, dispatcherId: string) {
    // 1. Validate Driver
    const driver = await this.prisma.driver.findUnique({
      where: { id: dto.driverId },
    });
    if (!driver) {
      throw new NotFoundException(`Driver with ID ${dto.driverId} not found`);
    }
    if (driver.status === DriverStatus.ON_TRIP) {
      throw new ConflictException(`Driver ${driver.name} is currently ON_TRIP and cannot be assigned`);
    }

    // 2. Validate Vehicle
    const vehicle = await this.prisma.vehicle.findUnique({
      where: { id: dto.vehicleId },
    });
    if (!vehicle) {
      throw new NotFoundException(`Vehicle with ID ${dto.vehicleId} not found`);
    }
    if (vehicle.status === VehicleStatus.ON_TRIP) {
      throw new ConflictException(`Vehicle ${vehicle.plateNumber} is currently ON_TRIP`);
    }
    if (vehicle.status === VehicleStatus.MAINTENANCE) {
      throw new ConflictException(`Vehicle ${vehicle.plateNumber} is currently in MAINTENANCE`);
    }

    // 3. Fetch Shipments
    const shipments = await this.prisma.shipmentOrder.findMany({
      where: {
        id: { in: dto.shipmentIds },
      },
      include: {
        pickupWarehouse: true,
        dropoffAddress: true,
      },
    });

    if (shipments.length !== dto.shipmentIds.length) {
      throw new NotFoundException('One or more selected shipments were not found');
    }

    // Verify all shipments are PENDING or CANCELLED/failed ready for re-assign
    for (const shipment of shipments) {
      if (
        shipment.status !== ShipmentStatus.PENDING &&
        shipment.status !== ShipmentStatus.FAILED_DELIVERY
      ) {
        throw new BadRequestException(
          `Shipment ${shipment.orderRefNumber} is in status '${shipment.status}' and cannot be assigned to a trip`,
        );
      }
    }

    // 4. HARD VEHICLE CAPACITY VALIDATION (Spec requirement)
    const capacityCheck = CapacityCalculator.validateCapacity(
      { capacityKg: vehicle.capacityKg, capacityM3: vehicle.capacityM3 },
      shipments.map((s) => ({ id: s.id, weightKg: s.weightKg, volumeM3: s.volumeM3 })),
    );

    if (!capacityCheck.valid) {
      throw new BadRequestException(
        `Capacity Check Failed for Vehicle ${vehicle.plateNumber}: ${capacityCheck.reason}`,
      );
    }

    // 5. Generate Trip Number (TRP-YYYYMMDD-XXXX)
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomCode = Math.floor(1000 + Math.random() * 9000);
    const tripNumber = `TRP-${dateStr}-${randomCode}`;

    // 6. Build Multi-stop Sequence
    // First all PICKUP stops, then all DROPOFF stops
    const stopsData: Array<{
      shipmentOrderId: string;
      stopType: StopType;
      sequenceNo: number;
    }> = [];

    let seq = 1;
    // Pickup stops
    for (const s of shipments) {
      stopsData.push({
        shipmentOrderId: s.id,
        stopType: StopType.PICKUP,
        sequenceNo: seq++,
      });
    }
    // Dropoff stops
    for (const s of shipments) {
      stopsData.push({
        shipmentOrderId: s.id,
        stopType: StopType.DROPOFF,
        sequenceNo: seq++,
      });
    }

    // 7. Transactionally Create Trip, Stops, Update Shipments, Driver, Vehicle
    const trip = await this.prisma.$transaction(async (tx) => {
      const createdTrip = await tx.trip.create({
        data: {
          tripNumber,
          driverId: dto.driverId,
          vehicleId: dto.vehicleId,
          status: TripStatus.PLANNED,
          plannedStart: dto.plannedStart ? new Date(dto.plannedStart) : new Date(),
          stops: {
            create: stopsData.map((d) => ({
              shipmentOrderId: d.shipmentOrderId,
              stopType: d.stopType,
              sequenceNo: d.sequenceNo,
              status: StopStatus.PENDING,
            })),
          },
        },
        include: {
          driver: true,
          vehicle: true,
          stops: {
            include: {
              shipmentOrder: {
                include: {
                  pickupWarehouse: true,
                  dropoffAddress: true,
                },
              },
            },
            orderBy: { sequenceNo: 'asc' },
          },
        },
      });

      // Update shipment statuses to ASSIGNED
      for (const s of shipments) {
        await tx.shipmentOrder.update({
          where: { id: s.id },
          data: { status: ShipmentStatus.ASSIGNED },
        });

        await tx.shipmentStatusLog.create({
          data: {
            shipmentOrderId: s.id,
            status: ShipmentStatus.ASSIGNED,
            changedBy: dispatcherId,
            note: `Assigned to Trip ${tripNumber} with driver ${driver.name}`,
          },
        });
      }

      // Update driver & vehicle status to ON_TRIP
      await tx.driver.update({
        where: { id: dto.driverId },
        data: { status: DriverStatus.ON_TRIP },
      });

      await tx.vehicle.update({
        where: { id: dto.vehicleId },
        data: { status: VehicleStatus.ON_TRIP },
      });

      return createdTrip;
    });

    return {
      trip,
      capacitySummary: {
        totalWeightKg: capacityCheck.totalWeight,
        totalVolumeM3: capacityCheck.totalVolume,
        vehicleCapacityKg: vehicle.capacityKg,
        vehicleCapacityM3: vehicle.capacityM3,
        weightUtilizationPct: Math.round((capacityCheck.totalWeight / vehicle.capacityKg) * 100),
        volumeUtilizationPct: Math.round((capacityCheck.totalVolume / vehicle.capacityM3) * 100),
      },
    };
  }

  async findAll(status?: TripStatus, driverId?: string, search?: string) {
    return this.prisma.trip.findMany({
      where: {
        ...(status && { status }),
        ...(driverId && { driverId }),
        ...(search && {
          OR: [{ tripNumber: { contains: search, mode: 'insensitive' } }],
        }),
      },
      include: {
        driver: { select: { id: true, name: true, phone: true } },
        vehicle: { select: { id: true, plateNumber: true, type: true } },
        stops: {
          include: {
            shipmentOrder: {
              select: {
                id: true,
                orderRefNumber: true,
                goodsDescription: true,
                weightKg: true,
                status: true,
              },
            },
          },
          orderBy: { sequenceNo: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const trip = await this.prisma.trip.findUnique({
      where: { id },
      include: {
        driver: true,
        vehicle: true,
        stops: {
          include: {
            shipmentOrder: {
              include: {
                client: { select: { id: true, companyName: true, phone: true } },
                pickupWarehouse: true,
                dropoffAddress: true,
              },
            },
            proofOfDelivery: true,
          },
          orderBy: { sequenceNo: 'asc' },
        },
      },
    });

    if (!trip) {
      throw new NotFoundException(`Trip with ID ${id} not found`);
    }

    return trip;
  }

  async updateStatus(id: string, dto: UpdateTripStatusDto, userId: string) {
    const trip = await this.findOne(id);

    const data: any = { status: dto.status };
    if (dto.status === TripStatus.IN_PROGRESS && !trip.actualStart) {
      data.actualStart = new Date();
    }
    if (dto.status === TripStatus.COMPLETED) {
      data.actualEnd = new Date();
    }

    const updatedTrip = await this.prisma.trip.update({
      where: { id },
      data,
      include: {
        driver: true,
        vehicle: true,
        stops: true,
      },
    });

    // If trip completed or cancelled, release driver & vehicle status back to ONLINE/AVAILABLE
    if (dto.status === TripStatus.COMPLETED || dto.status === TripStatus.CANCELLED) {
      await this.prisma.driver.update({
        where: { id: trip.driverId },
        data: { status: DriverStatus.ONLINE },
      });

      await this.prisma.vehicle.update({
        where: { id: trip.vehicleId },
        data: { status: VehicleStatus.AVAILABLE },
      });
    }

    return updatedTrip;
  }

  async reorderStops(tripId: string, dto: ReorderStopsDto) {
    await this.findOne(tripId);

    await this.prisma.$transaction(
      dto.stops.map((s) =>
        this.prisma.tripStop.update({
          where: { id: s.stopId },
          data: { sequenceNo: s.sequenceNo },
        }),
      ),
    );

    return this.findOne(tripId);
  }

  async cancel(id: string, userId: string) {
    const trip = await this.findOne(id);

    if (trip.status === TripStatus.COMPLETED) {
      throw new BadRequestException('Cannot cancel a completed trip');
    }

    // Transaction to update trip status, reset driver/vehicle, reset shipment status to PENDING
    return this.prisma.$transaction(async (tx) => {
      const updatedTrip = await tx.trip.update({
        where: { id },
        data: { status: TripStatus.CANCELLED },
      });

      await tx.driver.update({
        where: { id: trip.driverId },
        data: { status: DriverStatus.ONLINE },
      });

      await tx.vehicle.update({
        where: { id: trip.vehicleId },
        data: { status: VehicleStatus.AVAILABLE },
      });

      // Reset linked shipments to PENDING
      const shipmentIds = Array.from(new Set(trip.stops.map((s) => s.shipmentOrderId)));
      for (const sId of shipmentIds) {
        await tx.shipmentOrder.update({
          where: { id: sId },
          data: { status: ShipmentStatus.PENDING },
        });

        await tx.shipmentStatusLog.create({
          data: {
            shipmentOrderId: sId,
            status: ShipmentStatus.PENDING,
            changedBy: userId,
            note: `Trip ${trip.tripNumber} was cancelled. Returned to PENDING queue.`,
          },
        });
      }

      return updatedTrip;
    });
  }
}
