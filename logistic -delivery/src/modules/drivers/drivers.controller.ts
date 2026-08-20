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
import { DriversService } from './drivers.service';
import { CreateDriverDto } from './dto/create-driver.dto';
import { UpdateDriverDto } from './dto/update-driver.dto';
import { UpdateDriverStatusDto } from './dto/update-driver-status.dto';
import { UpdateDriverLocationDto } from './dto/update-driver-location.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../common/interfaces/jwt-payload.interface';
import { UserType, AdminRole, DriverStatus } from '@prisma/client';

@Controller('drivers')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DriversController {
  constructor(private readonly driversService: DriversService) {}

  @Get()
  @Roles(UserType.ADMIN, AdminRole.DISPATCHER, AdminRole.FLEET_ADMIN)
  findAll(@Query('status') status?: DriverStatus, @Query('search') search?: string) {
    return this.driversService.findAll(status, search);
  }

  @Get(':id')
  @Roles(UserType.ADMIN, UserType.DRIVER)
  findOne(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    if (user.userType === UserType.DRIVER && user.sub !== id) {
      throw new ForbiddenException('Access denied: You can only view your own profile');
    }
    return this.driversService.findOne(id);
  }

  @Post()
  @Roles(UserType.ADMIN, AdminRole.FLEET_ADMIN)
  create(@Body() dto: CreateDriverDto) {
    return this.driversService.create(dto);
  }

  @Patch(':id')
  @Roles(UserType.ADMIN, AdminRole.FLEET_ADMIN, UserType.DRIVER)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateDriverDto,
    @CurrentUser() user: JwtPayload,
  ) {
    if (user.userType === UserType.DRIVER && user.sub !== id) {
      throw new ForbiddenException('Access denied: You can only update your own profile');
    }
    return this.driversService.update(id, dto);
  }

  @Patch(':id/status')
  @Roles(UserType.ADMIN, UserType.DRIVER)
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateDriverStatusDto,
    @CurrentUser() user: JwtPayload,
  ) {
    if (user.userType === UserType.DRIVER && user.sub !== id) {
      throw new ForbiddenException('Access denied: You can only update your own status');
    }
    return this.driversService.updateStatus(id, dto.status);
  }

  @Patch(':id/location')
  @Roles(UserType.ADMIN, UserType.DRIVER)
  updateLocation(
    @Param('id') id: string,
    @Body() dto: UpdateDriverLocationDto,
    @CurrentUser() user: JwtPayload,
  ) {
    if (user.userType === UserType.DRIVER && user.sub !== id) {
      throw new ForbiddenException('Access denied: You can only update your own location');
    }
    return this.driversService.updateLocation(id, dto.lat, dto.lng);
  }

  @Delete(':id')
  @Roles(UserType.ADMIN, AdminRole.FLEET_ADMIN)
  remove(@Param('id') id: string) {
    return this.driversService.remove(id);
  }
}
