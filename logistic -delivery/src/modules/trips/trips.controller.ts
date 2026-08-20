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
import { TripsService } from './trips.service';
import { CreateTripDto } from './dto/create-trip.dto';
import { UpdateTripStatusDto } from './dto/update-trip-status.dto';
import { ReorderStopsDto } from './dto/reorder-stops.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../common/interfaces/jwt-payload.interface';
import { UserType, AdminRole, TripStatus } from '@prisma/client';

@Controller('trips')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TripsController {
  constructor(private readonly tripsService: TripsService) {}

  @Post()
  @Roles(UserType.ADMIN, AdminRole.DISPATCHER)
  create(@Body() dto: CreateTripDto, @CurrentUser() user: JwtPayload) {
    return this.tripsService.create(dto, user.sub);
  }

  @Get()
  @Roles(UserType.ADMIN, UserType.DRIVER)
  findAll(
    @Query('status') status?: TripStatus,
    @Query('driverId') driverId?: string,
    @Query('search') search?: string,
    @CurrentUser() user?: JwtPayload,
  ) {
    if (user?.userType === UserType.DRIVER) {
      return this.tripsService.findAll(status, user.sub, search);
    }
    return this.tripsService.findAll(status, driverId, search);
  }

  @Get(':id')
  @Roles(UserType.ADMIN, UserType.DRIVER, UserType.CLIENT)
  async findOne(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    const trip = await this.tripsService.findOne(id);
    if (user.userType === UserType.DRIVER && trip.driverId !== user.sub) {
      throw new ForbiddenException('Access denied: You can only view trips assigned to you');
    }
    return trip;
  }

  @Patch(':id/status')
  @Roles(UserType.ADMIN, AdminRole.DISPATCHER, UserType.DRIVER)
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateTripStatusDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.tripsService.updateStatus(id, dto, user.sub);
  }

  @Patch(':id/reorder-stops')
  @Roles(UserType.ADMIN, AdminRole.DISPATCHER)
  reorderStops(@Param('id') id: string, @Body() dto: ReorderStopsDto) {
    return this.tripsService.reorderStops(id, dto);
  }

  @Delete(':id/cancel')
  @Roles(UserType.ADMIN, AdminRole.DISPATCHER)
  cancel(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.tripsService.cancel(id, user.sub);
  }
}
