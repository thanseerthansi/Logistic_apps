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
import { WarehousesService } from './warehouses.service';
import { CreateWarehouseDto } from './dto/create-warehouse.dto';
import { UpdateWarehouseDto } from './dto/update-warehouse.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../common/interfaces/jwt-payload.interface';
import { UserType } from '@prisma/client';

@Controller('warehouses')
@UseGuards(JwtAuthGuard, RolesGuard)
export class WarehousesController {
  constructor(private readonly warehousesService: WarehousesService) {}

  @Get()
  @Roles(UserType.ADMIN, UserType.CLIENT, UserType.DRIVER)
  findAll(
    @Query('clientId') clientId?: string,
    @Query('search') search?: string,
    @CurrentUser() user?: JwtPayload,
  ) {
    if (user?.userType === UserType.CLIENT) {
      const targetClient = clientId || user.clientId || user.sub;
      return this.warehousesService.findAll(targetClient, search);
    }
    return this.warehousesService.findAll(clientId, search);
  }

  @Get(':id')
  @Roles(UserType.ADMIN, UserType.CLIENT, UserType.DRIVER)
  findOne(@Param('id') id: string) {
    return this.warehousesService.findOne(id);
  }

  @Post()
  @Roles(UserType.ADMIN, UserType.CLIENT)
  create(@Body() dto: CreateWarehouseDto, @CurrentUser() user: JwtPayload) {
    if (user.userType === UserType.CLIENT) {
      dto.clientId = user.clientId || user.sub;
    }
    return this.warehousesService.create(dto);
  }

  @Patch(':id')
  @Roles(UserType.ADMIN, UserType.CLIENT)
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateWarehouseDto,
    @CurrentUser() user: JwtPayload,
  ) {
    if (user.userType === UserType.CLIENT) {
      const warehouse = await this.warehousesService.findOne(id);
      const userClientId = user.clientId || user.sub;
      if (warehouse.clientId !== userClientId) {
        throw new ForbiddenException('Access denied: You can only edit your own warehouses');
      }
    }
    return this.warehousesService.update(id, dto);
  }

  @Delete(':id')
  @Roles(UserType.ADMIN, UserType.CLIENT)
  async remove(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    if (user.userType === UserType.CLIENT) {
      const warehouse = await this.warehousesService.findOne(id);
      const userClientId = user.clientId || user.sub;
      if (warehouse.clientId !== userClientId) {
        throw new ForbiddenException('Access denied: You can only delete your own warehouses');
      }
    }
    return this.warehousesService.remove(id);
  }
}
