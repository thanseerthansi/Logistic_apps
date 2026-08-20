import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ForbiddenException,
} from '@nestjs/common';
import { ShipmentsService } from './shipments.service';
import { CreateShipmentDto } from './dto/create-shipment.dto';
import { UpdateShipmentDto } from './dto/update-shipment.dto';
import { UpdateShipmentStatusDto } from './dto/update-shipment-status.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../common/interfaces/jwt-payload.interface';
import { UserType, ShipmentStatus, ShipmentPriority } from '@prisma/client';

import { CalculateQuoteDto } from './dto/calculate-quote.dto';

@Controller('shipments')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ShipmentsController {
  constructor(private readonly shipmentsService: ShipmentsService) {}

  @Post('quote')
  @Roles(UserType.ADMIN, UserType.CLIENT, UserType.DRIVER)
  calculateQuote(@Body() dto: CalculateQuoteDto) {
    return this.shipmentsService.calculateQuote(dto);
  }

  @Post()
  @Roles(UserType.ADMIN, UserType.CLIENT)
  create(@Body() dto: CreateShipmentDto, @CurrentUser() user: JwtPayload) {
    const isClient = user.userType === UserType.CLIENT;
    return this.shipmentsService.create(dto, user.sub, isClient);
  }

  @Get()
  @Roles(UserType.ADMIN, UserType.CLIENT, UserType.DRIVER)
  findAll(
    @Query('clientId') clientId?: string,
    @Query('status') status?: ShipmentStatus,
    @Query('priority') priority?: ShipmentPriority,
    @Query('search') search?: string,
    @CurrentUser() user?: JwtPayload,
  ) {
    if (user?.userType === UserType.CLIENT) {
      const clientScope = user.clientId || user.sub;
      return this.shipmentsService.findAll(clientScope, status, priority, search);
    }
    return this.shipmentsService.findAll(clientId, status, priority, search);
  }

  @Get(':id')
  @Roles(UserType.ADMIN, UserType.CLIENT, UserType.DRIVER)
  async findOne(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    const shipment = await this.shipmentsService.findOne(id);
    if (user.userType === UserType.CLIENT) {
      const userClientId = user.clientId || user.sub;
      if (shipment.clientId !== userClientId) {
        throw new ForbiddenException('Access denied: You can only view your own shipments');
      }
    }
    return shipment;
  }

  @Patch(':id')
  @Roles(UserType.ADMIN, UserType.CLIENT)
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateShipmentDto,
    @CurrentUser() user: JwtPayload,
  ) {
    if (user.userType === UserType.CLIENT) {
      const shipment = await this.shipmentsService.findOne(id);
      const userClientId = user.clientId || user.sub;
      if (shipment.clientId !== userClientId) {
        throw new ForbiddenException('Access denied: You can only edit your own shipments');
      }
    }
    return this.shipmentsService.update(id, dto);
  }

  @Patch(':id/status')
  @Roles(UserType.ADMIN, UserType.DRIVER)
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateShipmentStatusDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.shipmentsService.updateStatus(id, dto, user.sub);
  }

  @Delete(':id/cancel')
  @Roles(UserType.ADMIN, UserType.CLIENT)
  async cancel(
    @Param('id') id: string,
    @Body('reason') reason: string,
    @CurrentUser() user: JwtPayload,
  ) {
    if (user.userType === UserType.CLIENT) {
      const shipment = await this.shipmentsService.findOne(id);
      const userClientId = user.clientId || user.sub;
      if (shipment.clientId !== userClientId) {
        throw new ForbiddenException('Access denied: You can only cancel your own shipments');
      }
    }
    return this.shipmentsService.cancel(id, user.sub, reason);
  }
}
