import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateClientDto } from './dto/create-client.dto';
import { UpdateClientDto } from './dto/update-client.dto';
import { UpdateCreditDto } from './dto/update-credit.dto';
import { CreateClientUserDto } from './dto/create-client-user.dto';
import { CreateDestinationAddressDto } from './dto/create-destination.dto';
import { ClientStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class ClientsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(search?: string, status?: ClientStatus) {
    return this.prisma.client.findMany({
      where: {
        ...(status && { status }),
        ...(search && {
          OR: [
            { companyName: { contains: search, mode: 'insensitive' } },
            { contactPerson: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
            { phone: { contains: search, mode: 'insensitive' } },
          ],
        }),
      },
      include: {
        _count: {
          select: {
            warehouses: true,
            destinationAddresses: true,
            shipmentOrders: true,
            clientUsers: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const client = await this.prisma.client.findUnique({
      where: { id },
      include: {
        clientUsers: {
          select: { id: true, name: true, email: true, phone: true, role: true, createdAt: true },
        },
        warehouses: true,
        destinationAddresses: true,
        pricingRules: true,
      },
    });

    if (!client) {
      throw new NotFoundException(`Client with ID ${id} not found`);
    }

    return client;
  }

  async create(dto: CreateClientDto) {
    const existing = await this.prisma.client.findUnique({
      where: { email: dto.email.toLowerCase() },
    });
    if (existing) {
      throw new ConflictException('Client with this email already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    return this.prisma.client.create({
      data: {
        companyName: dto.companyName,
        contactPerson: dto.contactPerson,
        phone: dto.phone,
        email: dto.email.toLowerCase(),
        passwordHash,
        billingType: dto.billingType || 'PREPAID',
        creditLimit: dto.creditLimit || 0,
        status: dto.status || 'ACTIVE',
      },
    });
  }

  async update(id: string, dto: UpdateClientDto) {
    await this.findOne(id);

    const data: any = { ...dto };
    if (dto.password) {
      data.passwordHash = await bcrypt.hash(dto.password, 10);
      delete data.password;
    }

    return this.prisma.client.update({
      where: { id },
      data,
    });
  }

  async updateCredit(id: string, dto: UpdateCreditDto) {
    await this.findOne(id);

    return this.prisma.client.update({
      where: { id },
      data: {
        ...(dto.creditLimit !== undefined && { creditLimit: dto.creditLimit }),
        ...(dto.creditBalance !== undefined && { creditBalance: dto.creditBalance }),
      },
    });
  }

  async addStaff(clientId: string, dto: CreateClientUserDto) {
    await this.findOne(clientId);

    const existing = await this.prisma.clientUser.findUnique({
      where: { email: dto.email.toLowerCase() },
    });
    if (existing) {
      throw new ConflictException('Staff user with this email already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    return this.prisma.clientUser.create({
      data: {
        clientId,
        name: dto.name,
        phone: dto.phone,
        email: dto.email.toLowerCase(),
        passwordHash,
        role: dto.role || 'STAFF',
      },
    });
  }

  async getStaff(clientId: string) {
    await this.findOne(clientId);
    return this.prisma.clientUser.findMany({
      where: { clientId },
      select: { id: true, name: true, email: true, phone: true, role: true, createdAt: true },
    });
  }

  async removeStaff(clientId: string, staffId: string) {
    await this.findOne(clientId);
    const staff = await this.prisma.clientUser.findFirst({
      where: { id: staffId, clientId },
    });
    if (!staff) {
      throw new NotFoundException(`Staff member with ID ${staffId} not found under this client`);
    }

    return this.prisma.clientUser.delete({
      where: { id: staffId },
    });
  }

  async addDestination(clientId: string, dto: CreateDestinationAddressDto) {
    await this.findOne(clientId);

    return this.prisma.destinationAddress.create({
      data: {
        clientId,
        label: dto.label,
        address: dto.address,
        lat: dto.lat,
        lng: dto.lng,
        contactPerson: dto.contactPerson,
        contactPhone: dto.contactPhone,
      },
    });
  }

  async getDestinations(clientId: string) {
    await this.findOne(clientId);
    return this.prisma.destinationAddress.findMany({
      where: { clientId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async removeDestination(clientId: string, destinationId: string) {
    await this.findOne(clientId);
    const address = await this.prisma.destinationAddress.findFirst({
      where: { id: destinationId, clientId },
    });
    if (!address) {
      throw new NotFoundException(`Destination address with ID ${destinationId} not found`);
    }

    return this.prisma.destinationAddress.delete({
      where: { id: destinationId },
    });
  }

  async updateDestination(
    clientId: string,
    destinationId: string,
    dto: Partial<CreateDestinationAddressDto>,
  ) {
    await this.findOne(clientId);
    const address = await this.prisma.destinationAddress.findFirst({
      where: { id: destinationId, clientId },
    });
    if (!address) {
      throw new NotFoundException(`Destination address with ID ${destinationId} not found`);
    }

    return this.prisma.destinationAddress.update({
      where: { id: destinationId },
      data: {
        ...(dto.label && { label: dto.label }),
        ...(dto.address && { address: dto.address }),
        ...(dto.lat !== undefined && { lat: dto.lat }),
        ...(dto.lng !== undefined && { lng: dto.lng }),
        ...(dto.contactPerson && { contactPerson: dto.contactPerson }),
        ...(dto.contactPhone && { contactPhone: dto.contactPhone }),
      },
    });
  }
}
