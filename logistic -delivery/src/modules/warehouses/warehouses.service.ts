import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateWarehouseDto } from './dto/create-warehouse.dto';
import { UpdateWarehouseDto } from './dto/update-warehouse.dto';

@Injectable()
export class WarehousesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(clientId?: string, search?: string) {
    return this.prisma.warehouse.findMany({
      where: {
        ...(clientId && {
          OR: [{ clientId }, { clientId: null }],
        }),
        ...(search && {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { address: { contains: search, mode: 'insensitive' } },
            { contactPerson: { contains: search, mode: 'insensitive' } },
          ],
        }),
      },
      include: {
        client: {
          select: { id: true, companyName: true, contactPerson: true, phone: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const warehouse = await this.prisma.warehouse.findUnique({
      where: { id },
      include: {
        client: {
          select: { id: true, companyName: true, contactPerson: true, phone: true, email: true },
        },
        _count: {
          select: { shipmentOrders: true },
        },
      },
    });

    if (!warehouse) {
      throw new NotFoundException(`Warehouse with ID ${id} not found`);
    }

    return warehouse;
  }

  async create(dto: CreateWarehouseDto) {
    if (dto.clientId) {
      const client = await this.prisma.client.findUnique({
        where: { id: dto.clientId },
      });
      if (!client) {
        throw new NotFoundException(`Client with ID ${dto.clientId} not found`);
      }
    }

    return this.prisma.warehouse.create({
      data: {
        clientId: dto.clientId || null,
        name: dto.name,
        address: dto.address,
        lat: dto.lat,
        lng: dto.lng,
        contactPerson: dto.contactPerson,
        contactPhone: dto.contactPhone,
        operatingHours: dto.operatingHours,
      },
      include: {
        client: {
          select: { id: true, companyName: true },
        },
      },
    });
  }

  async update(id: string, dto: UpdateWarehouseDto) {
    await this.findOne(id);

    return this.prisma.warehouse.update({
      where: { id },
      data: dto,
      include: {
        client: {
          select: { id: true, companyName: true },
        },
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.warehouse.delete({
      where: { id },
    });
  }
}
