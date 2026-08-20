import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { PodService } from './pod.service';
import { CreatePodDto } from './dto/create-pod.dto';
import { FailedDeliveryDto } from './dto/failed-delivery.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../common/interfaces/jwt-payload.interface';
import { UserType, StopStatus } from '@prisma/client';

@Controller('pod')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PodController {
  constructor(private readonly podService: PodService) {}

  @Patch('stop/:id/status')
  @Roles(UserType.DRIVER, UserType.ADMIN)
  updateStopStatus(
    @Param('id') stopId: string,
    @Body('status') status: StopStatus,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.podService.updateStopStatus(stopId, status, user.sub);
  }

  @Post('submit')
  @Roles(UserType.DRIVER, UserType.ADMIN)
  submitPod(@Body() dto: CreatePodDto, @CurrentUser() user: JwtPayload) {
    return this.podService.submitPod(dto, user.sub);
  }

  @Post('stop/:id/fail')
  @Roles(UserType.DRIVER, UserType.ADMIN)
  markFailed(
    @Param('id') stopId: string,
    @Body() dto: FailedDeliveryDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.podService.markFailed(stopId, dto, user.sub);
  }

  @Get('shipment/:shipmentId')
  @Roles(UserType.ADMIN, UserType.CLIENT, UserType.DRIVER)
  getPodByShipment(@Param('shipmentId') shipmentId: string) {
    return this.podService.getPodByShipment(shipmentId);
  }
}
