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
import { ClientsService } from './clients.service';
import { CreateClientDto } from './dto/create-client.dto';
import { UpdateClientDto } from './dto/update-client.dto';
import { UpdateCreditDto } from './dto/update-credit.dto';
import { CreateClientUserDto } from './dto/create-client-user.dto';
import { CreateDestinationAddressDto } from './dto/create-destination.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../common/interfaces/jwt-payload.interface';
import { UserType, AdminRole, ClientStatus } from '@prisma/client';

@Controller('clients')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  @Get()
  @Roles(UserType.ADMIN)
  findAll(@Query('search') search?: string, @Query('status') status?: ClientStatus) {
    return this.clientsService.findAll(search, status);
  }

  @Get(':id')
  @Roles(UserType.ADMIN, UserType.CLIENT)
  findOne(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    if (user.userType === UserType.CLIENT && user.sub !== id && user.clientId !== id) {
      throw new ForbiddenException('Access denied: You can only view your own client account');
    }
    return this.clientsService.findOne(id);
  }

  @Post()
  @Roles(UserType.ADMIN)
  create(@Body() dto: CreateClientDto) {
    return this.clientsService.create(dto);
  }

  @Patch(':id')
  @Roles(UserType.ADMIN, UserType.CLIENT)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateClientDto,
    @CurrentUser() user: JwtPayload,
  ) {
    if (user.userType === UserType.CLIENT && user.sub !== id && user.clientId !== id) {
      throw new ForbiddenException('Access denied: You can only update your own client account');
    }
    return this.clientsService.update(id, dto);
  }

  @Patch(':id/credit')
  @Roles(AdminRole.SUPER_ADMIN, AdminRole.FINANCE_ADMIN)
  updateCredit(@Param('id') id: string, @Body() dto: UpdateCreditDto) {
    return this.clientsService.updateCredit(id, dto);
  }

  @Get(':id/staff')
  @Roles(UserType.ADMIN, UserType.CLIENT)
  getStaff(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    if (user.userType === UserType.CLIENT && user.sub !== id && user.clientId !== id) {
      throw new ForbiddenException('Access denied');
    }
    return this.clientsService.getStaff(id);
  }

  @Post(':id/staff')
  @Roles(UserType.ADMIN, UserType.CLIENT)
  addStaff(
    @Param('id') id: string,
    @Body() dto: CreateClientUserDto,
    @CurrentUser() user: JwtPayload,
  ) {
    if (user.userType === UserType.CLIENT && user.sub !== id && user.clientId !== id) {
      throw new ForbiddenException('Access denied');
    }
    return this.clientsService.addStaff(id, dto);
  }

  @Delete(':id/staff/:staffId')
  @Roles(UserType.ADMIN, UserType.CLIENT)
  removeStaff(
    @Param('id') id: string,
    @Param('staffId') staffId: string,
    @CurrentUser() user: JwtPayload,
  ) {
    if (user.userType === UserType.CLIENT && user.sub !== id && user.clientId !== id) {
      throw new ForbiddenException('Access denied');
    }
    return this.clientsService.removeStaff(id, staffId);
  }

  @Get(':id/destinations')
  @Roles(UserType.ADMIN, UserType.CLIENT)
  getDestinations(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    if (user.userType === UserType.CLIENT && user.sub !== id && user.clientId !== id) {
      throw new ForbiddenException('Access denied');
    }
    return this.clientsService.getDestinations(id);
  }

  @Post(':id/destinations')
  @Roles(UserType.ADMIN, UserType.CLIENT)
  addDestination(
    @Param('id') id: string,
    @Body() dto: CreateDestinationAddressDto,
    @CurrentUser() user: JwtPayload,
  ) {
    if (user.userType === UserType.CLIENT && user.sub !== id && user.clientId !== id) {
      throw new ForbiddenException('Access denied');
    }
    return this.clientsService.addDestination(id, dto);
  }

  @Patch(':id/destinations/:destinationId')
  @Roles(UserType.ADMIN, UserType.CLIENT)
  updateDestination(
    @Param('id') id: string,
    @Param('destinationId') destinationId: string,
    @Body() dto: Partial<CreateDestinationAddressDto>,
    @CurrentUser() user: JwtPayload,
  ) {
    if (user.userType === UserType.CLIENT && user.sub !== id && user.clientId !== id) {
      throw new ForbiddenException('Access denied');
    }
    return this.clientsService.updateDestination(id, destinationId, dto);
  }

  @Delete(':id/destinations/:destinationId')
  @Roles(UserType.ADMIN, UserType.CLIENT)
  removeDestination(
    @Param('id') id: string,
    @Param('destinationId') destinationId: string,
    @CurrentUser() user: JwtPayload,
  ) {
    if (user.userType === UserType.CLIENT && user.sub !== id && user.clientId !== id) {
      throw new ForbiddenException('Access denied');
    }
    return this.clientsService.removeDestination(id, destinationId);
  }
}
