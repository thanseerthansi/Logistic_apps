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
} from '@nestjs/common';
import { VehiclesService } from './vehicles.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';
import { AssignDriverDto } from './dto/assign-driver.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserType, AdminRole, VehicleStatus, VehicleType } from '@prisma/client';

@Controller('vehicles')
@UseGuards(JwtAuthGuard, RolesGuard)
export class VehiclesController {
  constructor(private readonly vehiclesService: VehiclesService) {}

  @Get()
  @Roles(UserType.ADMIN, UserType.CLIENT, UserType.DRIVER)
  findAll(
    @Query('status') status?: VehicleStatus,
    @Query('type') type?: VehicleType,
    @Query('search') search?: string,
  ) {
    return this.vehiclesService.findAll(status, type, search);
  }

  @Get(':id')
  @Roles(UserType.ADMIN, UserType.CLIENT, UserType.DRIVER)
  findOne(@Param('id') id: string) {
    return this.vehiclesService.findOne(id);
  }

  @Post()
  @Roles(UserType.ADMIN, AdminRole.FLEET_ADMIN)
  create(@Body() dto: CreateVehicleDto) {
    return this.vehiclesService.create(dto);
  }

  @Patch(':id')
  @Roles(UserType.ADMIN, AdminRole.FLEET_ADMIN)
  update(@Param('id') id: string, @Body() dto: UpdateVehicleDto) {
    return this.vehiclesService.update(id, dto);
  }

  @Patch(':id/assign-driver')
  @Roles(UserType.ADMIN, AdminRole.FLEET_ADMIN, AdminRole.DISPATCHER)
  assignDriver(@Param('id') id: string, @Body() dto: AssignDriverDto) {
    return this.vehiclesService.assignDriver(id, dto.driverId);
  }

  @Delete(':id')
  @Roles(UserType.ADMIN, AdminRole.FLEET_ADMIN)
  remove(@Param('id') id: string) {
    return this.vehiclesService.remove(id);
  }
}
