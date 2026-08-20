import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';
import { VehicleStatus, VehicleType } from '@prisma/client';

@Injectable()
export class VehiclesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(status?: VehicleStatus, type?: VehicleType, search?: string) {
    return this.prisma.vehicle.findMany({
      where: {
        ...(status && { status }),
        ...(type && { type }),
        ...(search && {
          OR: [{ plateNumber: { contains: search, mode: 'insensitive' } }],
        }),
      },
      include: {
        assignedDriver: {
          select: { id: true, name: true, phone: true, licenseNumber: true, status: true },
        },
        _count: {
          select: { trips: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const vehicle = await this.prisma.vehicle.findUnique({
      where: { id },
      include: {
        assignedDriver: true,
        trips: {
          take: 10,
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!vehicle) {
      throw new NotFoundException(`Vehicle with ID ${id} not found`);
    }

    return vehicle;
  }

  async create(dto: CreateVehicleDto) {
    const existing = await this.prisma.vehicle.findUnique({
      where: { plateNumber: dto.plateNumber.toUpperCase() },
    });
    if (existing) {
      throw new ConflictException(`Vehicle with plate number ${dto.plateNumber} already exists`);
    }

    if (dto.assignedDriverId) {
      const driver = await this.prisma.driver.findUnique({
        where: { id: dto.assignedDriverId },
      });
      if (!driver) {
        throw new NotFoundException(`Driver with ID ${dto.assignedDriverId} not found`);
      }
    }

    return this.prisma.vehicle.create({
      data: {
        plateNumber: dto.plateNumber.toUpperCase(),
        type: dto.type,
        capacityKg: dto.capacityKg,
        capacityM3: dto.capacityM3,
        status: dto.status || VehicleStatus.AVAILABLE,
        ownedBy: dto.ownedBy,
        assignedDriverId: dto.assignedDriverId || null,
      },
      include: {
        assignedDriver: true,
      },
    });
  }

  async update(id: string, dto: UpdateVehicleDto) {
    await this.findOne(id);

    if (dto.plateNumber) {
      const existing = await this.prisma.vehicle.findFirst({
        where: { plateNumber: dto.plateNumber.toUpperCase(), NOT: { id } },
      });
      if (existing) {
        throw new ConflictException(`Vehicle with plate number ${dto.plateNumber} already exists`);
      }
    }

    return this.prisma.vehicle.update({
      where: { id },
      data: {
        ...(dto.plateNumber && { plateNumber: dto.plateNumber.toUpperCase() }),
        ...(dto.type && { type: dto.type }),
        ...(dto.capacityKg !== undefined && { capacityKg: dto.capacityKg }),
        ...(dto.capacityM3 !== undefined && { capacityM3: dto.capacityM3 }),
        ...(dto.status && { status: dto.status }),
        ...(dto.ownedBy && { ownedBy: dto.ownedBy }),
        ...(dto.assignedDriverId !== undefined && { assignedDriverId: dto.assignedDriverId }),
      },
      include: {
        assignedDriver: true,
      },
    });
  }

  async assignDriver(vehicleId: string, driverId?: string | null) {
    await this.findOne(vehicleId);

    if (driverId) {
      const driver = await this.prisma.driver.findUnique({
        where: { id: driverId },
      });
      if (!driver) {
        throw new NotFoundException(`Driver with ID ${driverId} not found`);
      }
    }

    return this.prisma.vehicle.update({
      where: { id: vehicleId },
      data: {
        assignedDriverId: driverId || null,
      },
      include: {
        assignedDriver: true,
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.vehicle.delete({
      where: { id },
    });
  }
}
