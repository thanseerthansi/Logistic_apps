import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateDriverDto } from './dto/create-driver.dto';
import { UpdateDriverDto } from './dto/update-driver.dto';
import { DriverStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class DriversService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(status?: DriverStatus, search?: string) {
    return this.prisma.driver.findMany({
      where: {
        ...(status && { status }),
        ...(search && {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { phone: { contains: search, mode: 'insensitive' } },
            { licenseNumber: { contains: search, mode: 'insensitive' } },
          ],
        }),
      },
      include: {
        assignedVehicle: true,
        _count: {
          select: { trips: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const driver = await this.prisma.driver.findUnique({
      where: { id },
      include: {
        assignedVehicle: true,
        trips: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: {
            vehicle: true,
            stops: {
              include: {
                shipmentOrder: true,
                proofOfDelivery: true,
              },
            },
          },
        },
      },
    });

    if (!driver) {
      throw new NotFoundException(`Driver with ID ${id} not found`);
    }

    const { passwordHash, ...result } = driver;
    return result;
  }

  async create(dto: CreateDriverDto) {
    const existingPhone = await this.prisma.driver.findUnique({
      where: { phone: dto.phone },
    });
    if (existingPhone) {
      throw new ConflictException(`Driver with phone ${dto.phone} already exists`);
    }

    const existingLicense = await this.prisma.driver.findUnique({
      where: { licenseNumber: dto.licenseNumber },
    });
    if (existingLicense) {
      throw new ConflictException(`Driver with license number ${dto.licenseNumber} already exists`);
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const driver = await this.prisma.driver.create({
      data: {
        name: dto.name,
        phone: dto.phone,
        licenseNumber: dto.licenseNumber,
        passwordHash,
        licenseDoc: dto.licenseDoc || null,
        idDoc: dto.idDoc || null,
      },
      include: {
        assignedVehicle: true,
      },
    });

    const { passwordHash: _, ...result } = driver;
    return result;
  }

  async update(id: string, dto: UpdateDriverDto) {
    await this.findOne(id);

    const { assignedVehicleId, password, ...rest } = dto;
    const data: any = { ...rest };
    if (password) {
      data.passwordHash = await bcrypt.hash(password, 10);
    }

    if (assignedVehicleId !== undefined) {
      // Unassign existing vehicle
      await this.prisma.vehicle.updateMany({
        where: { assignedDriverId: id },
        data: { assignedDriverId: null },
      });

      // Assign new vehicle if provided
      if (assignedVehicleId) {
        await this.prisma.vehicle.update({
          where: { id: assignedVehicleId },
          data: { assignedDriverId: id },
        });
      }
    }

    const driver = await this.prisma.driver.update({
      where: { id },
      data,
      include: {
        assignedVehicle: true,
      },
    });

    const { passwordHash, ...result } = driver;
    return result;
  }

  async updateStatus(id: string, status: DriverStatus) {
    await this.findOne(id);

    const driver = await this.prisma.driver.update({
      where: { id },
      data: { status },
    });

    const { passwordHash, ...result } = driver;
    return result;
  }

  async updateLocation(id: string, lat: number, lng: number) {
    const driver = await this.prisma.driver.update({
      where: { id },
      data: {
        currentLat: lat,
        currentLng: lng,
      },
    });

    const { passwordHash, ...result } = driver;
    return result;
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.driver.delete({
      where: { id },
    });
  }
}
