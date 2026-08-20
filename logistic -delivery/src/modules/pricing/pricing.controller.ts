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
import { PricingService } from './pricing.service';
import { CreatePricingRuleDto } from './dto/create-pricing-rule.dto';
import { UpdatePricingRuleDto } from './dto/update-pricing-rule.dto';
import { CalculatePriceEstimateDto } from './dto/calculate-price-estimate.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserType, AdminRole, VehicleType } from '@prisma/client';

@Controller('pricing')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PricingController {
  constructor(private readonly pricingService: PricingService) {}

  @Get()
  @Roles(UserType.ADMIN, UserType.CLIENT, AdminRole.SUPER_ADMIN, AdminRole.DISPATCHER, AdminRole.FLEET_ADMIN, AdminRole.FINANCE_ADMIN)
  findAll(@Query('clientId') clientId?: string, @Query('vehicleType') vehicleType?: VehicleType) {
    return this.pricingService.findAll(clientId, vehicleType);
  }

  @Get('rules')
  @Roles(UserType.ADMIN, UserType.CLIENT, AdminRole.SUPER_ADMIN, AdminRole.DISPATCHER, AdminRole.FLEET_ADMIN, AdminRole.FINANCE_ADMIN)
  findAllRules(@Query('clientId') clientId?: string, @Query('vehicleType') vehicleType?: VehicleType) {
    return this.pricingService.findAll(clientId, vehicleType);
  }

  @Get(':id')
  @Roles(UserType.ADMIN, UserType.CLIENT, AdminRole.SUPER_ADMIN, AdminRole.DISPATCHER, AdminRole.FLEET_ADMIN, AdminRole.FINANCE_ADMIN)
  findOne(@Param('id') id: string) {
    return this.pricingService.findOne(id);
  }

  @Get('rules/:id')
  @Roles(UserType.ADMIN, UserType.CLIENT, AdminRole.SUPER_ADMIN, AdminRole.DISPATCHER, AdminRole.FLEET_ADMIN, AdminRole.FINANCE_ADMIN)
  findOneRule(@Param('id') id: string) {
    return this.pricingService.findOne(id);
  }

  @Post()
  @Roles(UserType.ADMIN, AdminRole.SUPER_ADMIN, AdminRole.DISPATCHER, AdminRole.FLEET_ADMIN, AdminRole.FINANCE_ADMIN)
  create(@Body() dto: CreatePricingRuleDto) {
    return this.pricingService.create(dto);
  }

  @Post('rules')
  @Roles(UserType.ADMIN, AdminRole.SUPER_ADMIN, AdminRole.DISPATCHER, AdminRole.FLEET_ADMIN, AdminRole.FINANCE_ADMIN)
  createRule(@Body() dto: CreatePricingRuleDto) {
    return this.pricingService.create(dto);
  }

  @Patch(':id')
  @Roles(UserType.ADMIN, AdminRole.SUPER_ADMIN, AdminRole.DISPATCHER, AdminRole.FLEET_ADMIN, AdminRole.FINANCE_ADMIN)
  update(@Param('id') id: string, @Body() dto: UpdatePricingRuleDto) {
    return this.pricingService.update(id, dto);
  }

  @Patch('rules/:id')
  @Roles(UserType.ADMIN, AdminRole.SUPER_ADMIN, AdminRole.DISPATCHER, AdminRole.FLEET_ADMIN, AdminRole.FINANCE_ADMIN)
  updateRule(@Param('id') id: string, @Body() dto: UpdatePricingRuleDto) {
    return this.pricingService.update(id, dto);
  }

  @Patch()
  @Roles(UserType.ADMIN, AdminRole.SUPER_ADMIN, AdminRole.DISPATCHER, AdminRole.FLEET_ADMIN, AdminRole.FINANCE_ADMIN)
  updateGlobal(@Body() dto: CreatePricingRuleDto) {
    return this.pricingService.create(dto);
  }

  @Delete(':id')
  @Roles(UserType.ADMIN, AdminRole.SUPER_ADMIN, AdminRole.DISPATCHER, AdminRole.FLEET_ADMIN, AdminRole.FINANCE_ADMIN)
  remove(@Param('id') id: string) {
    return this.pricingService.remove(id);
  }

  @Delete('rules/:id')
  @Roles(UserType.ADMIN, AdminRole.SUPER_ADMIN, AdminRole.DISPATCHER, AdminRole.FLEET_ADMIN, AdminRole.FINANCE_ADMIN)
  removeRule(@Param('id') id: string) {
    return this.pricingService.remove(id);
  }

  @Post('estimate')
  @Roles(UserType.ADMIN, UserType.CLIENT, UserType.DRIVER, AdminRole.SUPER_ADMIN, AdminRole.DISPATCHER, AdminRole.FLEET_ADMIN, AdminRole.FINANCE_ADMIN)
  calculateEstimate(@Body() dto: CalculatePriceEstimateDto) {
    return this.pricingService.calculateEstimate(dto);
  }
}
