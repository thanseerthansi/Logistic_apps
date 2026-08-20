import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { ClientsModule } from './modules/clients/clients.module';
import { WarehousesModule } from './modules/warehouses/warehouses.module';
import { VehiclesModule } from './modules/vehicles/vehicles.module';
import { DriversModule } from './modules/drivers/drivers.module';
import { ShipmentsModule } from './modules/shipments/shipments.module';
import { TripsModule } from './modules/trips/trips.module';
import { PodModule } from './modules/pod/pod.module';
import { InvoicesModule } from './modules/invoices/invoices.module';
import { PricingModule } from './modules/pricing/pricing.module';
import { TrackingModule } from './modules/tracking/tracking.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    AuthModule,
    ClientsModule,
    WarehousesModule,
    VehiclesModule,
    DriversModule,
    ShipmentsModule,
    TripsModule,
    PodModule,
    InvoicesModule,
    PricingModule,
    TrackingModule,
  ],
})
export class AppModule {}
