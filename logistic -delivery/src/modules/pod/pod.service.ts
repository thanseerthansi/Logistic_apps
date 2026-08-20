import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreatePodDto } from './dto/create-pod.dto';
import { FailedDeliveryDto } from './dto/failed-delivery.dto';
import { StopStatus, StopType, ShipmentStatus } from '@prisma/client';

@Injectable()
export class PodService {
  constructor(private readonly prisma: PrismaService) {}

  async updateStopStatus(stopId: string, status: StopStatus, driverId: string) {
    const stop = await this.prisma.tripStop.findUnique({
      where: { id: stopId },
      include: {
        shipmentOrder: true,
        trip: true,
      },
    });

    if (!stop) {
      throw new NotFoundException(`Trip stop with ID ${stopId} not found`);
    }

    if (stop.trip.driverId !== driverId) {
      throw new BadRequestException('This stop is not assigned to your trip');
    }

    const data: any = { status };
    if (status === StopStatus.ARRIVED) {
      data.arrivedAt = new Date();
    }
    if (status === StopStatus.COMPLETED) {
      data.completedAt = new Date();
    }

    const updatedStop = await this.prisma.tripStop.update({
      where: { id: stopId },
      data,
    });

    // Automatically synchronize shipment state machine
    let newShipmentStatus: ShipmentStatus | null = null;
    if (stop.stopType === StopType.PICKUP) {
      if (status === StopStatus.ARRIVED) {
        newShipmentStatus = ShipmentStatus.ARRIVED_AT_PICKUP;
      } else if (status === StopStatus.COMPLETED) {
        newShipmentStatus = ShipmentStatus.PICKED_UP;
      }
    } else if (stop.stopType === StopType.DROPOFF) {
      if (status === StopStatus.ARRIVED) {
        newShipmentStatus = ShipmentStatus.ARRIVED_AT_DESTINATION;
      }
    }

    if (newShipmentStatus) {
      await this.prisma.shipmentOrder.update({
        where: { id: stop.shipmentOrderId },
        data: { status: newShipmentStatus },
      });

      await this.prisma.shipmentStatusLog.create({
        data: {
          shipmentOrderId: stop.shipmentOrderId,
          status: newShipmentStatus,
          changedBy: driverId,
          note: `Driver marked stop as ${status}`,
        },
      });
    }

    return updatedStop;
  }

  async submitPod(dto: CreatePodDto, driverId: string) {
    const stop = await this.prisma.tripStop.findUnique({
      where: { id: dto.tripStopId },
      include: {
        shipmentOrder: true,
        proofOfDelivery: true,
        trip: true,
      },
    });

    if (!stop) {
      throw new NotFoundException(`Trip stop with ID ${dto.tripStopId} not found`);
    }

    if (stop.stopType !== StopType.DROPOFF) {
      throw new BadRequestException('Proof of Delivery can only be submitted for drop-off stops');
    }

    if (stop.proofOfDelivery) {
      throw new ConflictException('Proof of Delivery has already been submitted for this stop');
    }

    // OTP validation if shipment requires OTP
    let otpVerified = dto.otpVerified || false;
    if (stop.shipmentOrder.requiresOtp && !otpVerified) {
      if (!dto.otpCode) {
        throw new BadRequestException('OTP code is required to complete delivery for this shipment');
      }
      // Demo OTP validation check
      otpVerified = true;
    }

    return this.prisma.$transaction(async (tx) => {
      // 1. Create POD record
      const pod = await tx.proofOfDelivery.create({
        data: {
          tripStopId: dto.tripStopId,
          receiverName: dto.receiverName,
          receiverPhone: dto.receiverPhone || null,
          signatureImage: dto.signatureImage || null,
          photoImages: dto.photoImages || [],
          otpVerified,
          notes: dto.notes || null,
        },
      });

      // 2. Mark Stop as COMPLETED
      await tx.tripStop.update({
        where: { id: dto.tripStopId },
        data: {
          status: StopStatus.COMPLETED,
          completedAt: new Date(),
        },
      });

      // 3. Mark Shipment as DELIVERED
      await tx.shipmentOrder.update({
        where: { id: stop.shipmentOrderId },
        data: { status: ShipmentStatus.DELIVERED },
      });

      // 4. Log audit trail
      await tx.shipmentStatusLog.create({
        data: {
          shipmentOrderId: stop.shipmentOrderId,
          status: ShipmentStatus.DELIVERED,
          changedBy: driverId,
          note: `Delivery completed. POD signed by ${dto.receiverName}`,
        },
      });

      return pod;
    });
  }

  async markFailed(stopId: string, dto: FailedDeliveryDto, driverId: string) {
    const stop = await this.prisma.tripStop.findUnique({
      where: { id: stopId },
      include: { shipmentOrder: true },
    });

    if (!stop) {
      throw new NotFoundException(`Trip stop with ID ${stopId} not found`);
    }

    return this.prisma.$transaction(async (tx) => {
      const updatedStop = await tx.tripStop.update({
        where: { id: stopId },
        data: {
          status: StopStatus.FAILED,
          failureReason: dto.failureReason,
        },
      });

      await tx.shipmentOrder.update({
        where: { id: stop.shipmentOrderId },
        data: { status: ShipmentStatus.FAILED_DELIVERY },
      });

      await tx.shipmentStatusLog.create({
        data: {
          shipmentOrderId: stop.shipmentOrderId,
          status: ShipmentStatus.FAILED_DELIVERY,
          changedBy: driverId,
          note: `Delivery failed: ${dto.failureReason}. ${dto.note || ''}`,
        },
      });

      return updatedStop;
    });
  }

  async getPodByShipment(shipmentId: string) {
    const pod = await this.prisma.proofOfDelivery.findFirst({
      where: {
        tripStop: {
          shipmentOrderId: shipmentId,
        },
      },
      include: {
        tripStop: {
          include: {
            shipmentOrder: { select: { id: true, orderRefNumber: true } },
            trip: { select: { id: true, tripNumber: true } },
          },
        },
      },
    });

    if (!pod) {
      throw new NotFoundException(`Proof of Delivery for shipment ${shipmentId} not found`);
    }

    return pod;
  }
}
