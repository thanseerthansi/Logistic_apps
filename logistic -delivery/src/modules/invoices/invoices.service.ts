import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { GenerateInvoiceDto } from './dto/generate-invoice.dto';
import { UpdateInvoiceStatusDto } from './dto/update-invoice-status.dto';
import { InvoiceStatus, ShipmentStatus, BillingType } from '@prisma/client';

@Injectable()
export class InvoicesService {
  constructor(private readonly prisma: PrismaService) {}

  async generateInvoice(dto: GenerateInvoiceDto) {
    // 1. Validate Client
    const client = await this.prisma.client.findUnique({
      where: { id: dto.clientId },
    });
    if (!client) {
      throw new NotFoundException(`Client with ID ${dto.clientId} not found`);
    }

    const startDate = new Date(dto.periodStart);
    const endDate = new Date(dto.periodEnd);
    if (startDate > endDate) {
      throw new BadRequestException('periodStart must be before or equal to periodEnd');
    }

    // 2. Fetch Delivered, Unbilled Shipments in Period
    const shipments = await this.prisma.shipmentOrder.findMany({
      where: {
        clientId: dto.clientId,
        status: ShipmentStatus.DELIVERED,
        invoiceId: null,
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      include: {
        pickupWarehouse: true,
        dropoffAddress: true,
      },
    });

    if (shipments.length === 0) {
      throw new NotFoundException(
        `No unbilled delivered shipments found for client ${client.companyName} in the period ${dto.periodStart} to ${dto.periodEnd}`,
      );
    }

    // 3. Compute Itemized Financial Totals
    const subtotal = shipments.reduce((sum, s) => sum + Number(s.estimatedPrice), 0);
    const taxRate = dto.taxRate !== undefined ? dto.taxRate : 10; // Default 10%
    const tax = Math.round((subtotal * (taxRate / 100)) * 100) / 100;
    const total = Math.round((subtotal + tax) * 100) / 100;

    // 4. Generate Invoice Number (INV-YYYYMMDD-XXXX)
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomCode = Math.floor(1000 + Math.random() * 9000);
    const invoiceNumber = `INV-${dateStr}-${randomCode}`;

    // Due date default: 30 days from creation
    const dueDate = dto.dueDate
      ? new Date(dto.dueDate)
      : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    // 5. TRANSACTIONAL INVOICE GENERATION & CREDIT BALANCE UPDATE
    return this.prisma.$transaction(async (tx) => {
      // Create Invoice Record
      const invoice = await tx.invoice.create({
        data: {
          invoiceNumber,
          clientId: dto.clientId,
          periodStart: startDate,
          periodEnd: endDate,
          subtotal,
          tax,
          total,
          status: InvoiceStatus.DRAFT,
          dueDate,
        },
      });

      // Link Shipments to Invoice
      await tx.shipmentOrder.updateMany({
        where: {
          id: { in: shipments.map((s) => s.id) },
        },
        data: {
          invoiceId: invoice.id,
        },
      });

      // Update Client Credit Balance if Credit Billing
      if (client.billingType === BillingType.CREDIT) {
        const newBalance = Number(client.creditBalance) + total;
        await tx.client.update({
          where: { id: dto.clientId },
          data: {
            creditBalance: newBalance,
          },
        });
      }

      return tx.invoice.findUnique({
        where: { id: invoice.id },
        include: {
          client: {
            select: {
              id: true,
              companyName: true,
              contactPerson: true,
              email: true,
              phone: true,
              billingType: true,
              creditLimit: true,
              creditBalance: true,
            },
          },
          shipments: {
            include: {
              pickupWarehouse: true,
              dropoffAddress: true,
            },
          },
        },
      });
    });
  }

  async findAll(clientId?: string, status?: InvoiceStatus, search?: string) {
    return this.prisma.invoice.findMany({
      where: {
        ...(clientId && { clientId }),
        ...(status && { status }),
        ...(search && {
          OR: [{ invoiceNumber: { contains: search, mode: 'insensitive' } }],
        }),
      },
      include: {
        client: {
          select: { id: true, companyName: true, email: true, phone: true },
        },
        _count: {
          select: { shipments: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id },
      include: {
        client: true,
        shipments: {
          include: {
            pickupWarehouse: true,
            dropoffAddress: true,
            tripStops: {
              include: {
                proofOfDelivery: true,
              },
            },
          },
        },
      },
    });

    if (!invoice) {
      throw new NotFoundException(`Invoice with ID ${id} not found`);
    }

    return invoice;
  }

  async updateStatus(id: string, dto: UpdateInvoiceStatusDto) {
    const invoice = await this.findOne(id);

    if (invoice.status === dto.status) {
      return invoice;
    }

    // TRANSACTIONAL STATUS UPDATE & RECONCILIATION
    return this.prisma.$transaction(async (tx) => {
      const isMarkingPaid = dto.status === InvoiceStatus.PAID;
      const isRevertingFromPaid = invoice.status === InvoiceStatus.PAID && dto.status !== InvoiceStatus.PAID;

      const updateData: any = {
        status: dto.status,
      };

      if (isMarkingPaid) {
        updateData.paidAt = dto.paidAt ? new Date(dto.paidAt) : new Date();
      } else if (isRevertingFromPaid) {
        updateData.paidAt = null;
      }

      const updatedInvoice = await tx.invoice.update({
        where: { id },
        data: updateData,
        include: {
          client: true,
          shipments: true,
        },
      });

      // CREDIT RECONCILIATION
      // When invoice is paid, subtract total from client credit balance
      if (invoice.client.billingType === BillingType.CREDIT) {
        let balanceAdjustment = 0;

        if (isMarkingPaid) {
          balanceAdjustment = -Number(invoice.total); // Reduce debt
        } else if (isRevertingFromPaid) {
          balanceAdjustment = Number(invoice.total); // Re-add debt
        }

        if (balanceAdjustment !== 0) {
          const currentBalance = Number(invoice.client.creditBalance);
          const newBalance = Math.max(0, currentBalance + balanceAdjustment);

          await tx.client.update({
            where: { id: invoice.clientId },
            data: { creditBalance: newBalance },
          });
        }
      }

      return updatedInvoice;
    });
  }

  async exportPdfData(id: string) {
    const invoice = await this.findOne(id);

    return {
      invoiceNumber: invoice.invoiceNumber,
      status: invoice.status,
      issueDate: invoice.createdAt,
      dueDate: invoice.dueDate,
      paidAt: invoice.paidAt,
      billingPeriod: {
        start: invoice.periodStart,
        end: invoice.periodEnd,
      },
      client: {
        companyName: invoice.client.companyName,
        contactPerson: invoice.client.contactPerson,
        phone: invoice.client.phone,
        email: invoice.client.email,
        billingType: invoice.client.billingType,
      },
      financials: {
        subtotal: Number(invoice.subtotal),
        tax: Number(invoice.tax),
        total: Number(invoice.total),
      },
      itemizedShipments: invoice.shipments.map((s) => ({
        orderRefNumber: s.orderRefNumber,
        description: s.goodsDescription,
        pickupLocation: `${s.pickupWarehouse.name} (${s.pickupWarehouse.address})`,
        dropoffLocation: `${s.dropoffAddress.label} (${s.dropoffAddress.address})`,
        weightKg: s.weightKg,
        volumeM3: s.volumeM3,
        packageCount: s.packageCount,
        price: Number(s.estimatedPrice),
        receiverName: s.tripStops.find((st) => st.proofOfDelivery)?.proofOfDelivery?.receiverName || 'N/A',
      })),
    };
  }
}
