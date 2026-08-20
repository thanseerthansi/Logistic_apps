import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  ForbiddenException,
} from '@nestjs/common';
import { InvoicesService } from './invoices.service';
import { GenerateInvoiceDto } from './dto/generate-invoice.dto';
import { UpdateInvoiceStatusDto } from './dto/update-invoice-status.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../common/interfaces/jwt-payload.interface';
import { UserType, AdminRole, InvoiceStatus } from '@prisma/client';

@Controller('invoices')
@UseGuards(JwtAuthGuard, RolesGuard)
export class InvoicesController {
  constructor(private readonly invoicesService: InvoicesService) {}

  @Post('generate')
  @Roles(UserType.ADMIN, AdminRole.FINANCE_ADMIN)
  generateInvoice(@Body() dto: GenerateInvoiceDto) {
    return this.invoicesService.generateInvoice(dto);
  }

  @Get()
  @Roles(UserType.ADMIN, UserType.CLIENT)
  findAll(
    @Query('clientId') clientId?: string,
    @Query('status') status?: InvoiceStatus,
    @Query('search') search?: string,
    @CurrentUser() user?: JwtPayload,
  ) {
    if (user?.userType === UserType.CLIENT) {
      const clientScope = user.clientId || user.sub;
      return this.invoicesService.findAll(clientScope, status, search);
    }
    return this.invoicesService.findAll(clientId, status, search);
  }

  @Get(':id')
  @Roles(UserType.ADMIN, UserType.CLIENT)
  async findOne(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    const invoice = await this.invoicesService.findOne(id);
    if (user.userType === UserType.CLIENT) {
      const userClientId = user.clientId || user.sub;
      if (invoice.clientId !== userClientId) {
        throw new ForbiddenException('Access denied: You can only view your own invoices');
      }
    }
    return invoice;
  }

  @Patch(':id/status')
  @Roles(UserType.ADMIN, AdminRole.FINANCE_ADMIN)
  updateStatus(@Param('id') id: string, @Body() dto: UpdateInvoiceStatusDto) {
    return this.invoicesService.updateStatus(id, dto);
  }

  @Get(':id/pdf')
  @Roles(UserType.ADMIN, UserType.CLIENT)
  async exportPdfData(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    const invoice = await this.invoicesService.findOne(id);
    if (user.userType === UserType.CLIENT) {
      const userClientId = user.clientId || user.sub;
      if (invoice.clientId !== userClientId) {
        throw new ForbiddenException('Access denied: You can only export your own invoices');
      }
    }
    return this.invoicesService.exportPdfData(id);
  }
}
