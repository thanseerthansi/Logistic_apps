import { Injectable, UnauthorizedException, ConflictException, NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../prisma/prisma.service';
import { RegisterAdminDto } from './dto/register-admin.dto';
import { RegisterClientDto } from './dto/register-client.dto';
import { RegisterDriverDto } from './dto/register-driver.dto';
import { LoginDto } from './dto/login.dto';
import { JwtPayload } from '../../common/interfaces/jwt-payload.interface';
import { UserType } from '@prisma/client';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async registerAdmin(dto: RegisterAdminDto) {
    const existing = await this.prisma.adminUser.findUnique({
      where: { email: dto.email.toLowerCase() },
    });
    if (existing) {
      throw new ConflictException('An admin with this email already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const admin = await this.prisma.adminUser.create({
      data: {
        name: dto.name,
        email: dto.email.toLowerCase(),
        passwordHash,
        role: dto.role,
      },
    });

    const tokens = this.generateTokens({
      sub: admin.id,
      email: admin.email,
      userType: UserType.ADMIN,
      role: admin.role,
    });

    return {
      admin: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
      ...tokens,
    };
  }

  async registerClient(dto: RegisterClientDto) {
    const existing = await this.prisma.client.findUnique({
      where: { email: dto.email.toLowerCase() },
    });
    if (existing) {
      throw new ConflictException('A client account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const contactPerson = dto.contactPerson || dto.name || 'Primary Contact';
    const companyName = dto.companyName || (dto.name ? `${dto.name}'s Logistics Account` : 'Enterprise Client');

    const client = await this.prisma.client.create({
      data: {
        companyName,
        contactPerson,
        phone: dto.phone,
        email: dto.email.toLowerCase(),
        passwordHash,
        billingType: dto.billingType || 'PREPAID',
        creditLimit: dto.creditLimit || 0,
      },
    });

    const tokens = this.generateTokens({
      sub: client.id,
      email: client.email,
      userType: UserType.CLIENT,
      clientId: client.id,
    });

    return {
      client: {
        id: client.id,
        companyName: client.companyName,
        contactPerson: client.contactPerson,
        email: client.email,
        phone: client.phone,
        billingType: client.billingType,
        creditLimit: client.creditLimit,
        creditBalance: client.creditBalance,
        status: client.status,
      },
      ...tokens,
    };
  }

  async registerDriver(dto: RegisterDriverDto) {
    const existingPhone = await this.prisma.driver.findUnique({
      where: { phone: dto.phone },
    });
    if (existingPhone) {
      throw new ConflictException('A driver with this phone number already exists');
    }

    const existingLicense = await this.prisma.driver.findUnique({
      where: { licenseNumber: dto.licenseNumber },
    });
    if (existingLicense) {
      throw new ConflictException('A driver with this license number already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const driver = await this.prisma.driver.create({
      data: {
        name: dto.name,
        phone: dto.phone,
        licenseNumber: dto.licenseNumber,
        passwordHash,
        licenseDoc: dto.licenseDoc || null,
        idDoc: dto.idDoc || null,
        status: 'PENDING_VERIFICATION' as any,
      },
    });

    // Handle Owner-Operator Truck Registration if provided
    let vehicle = null;
    if (dto.truckPlateNumber) {
      const plate = dto.truckPlateNumber.toUpperCase();
      const existingVehicle = await this.prisma.vehicle.findUnique({
        where: { plateNumber: plate },
      });

      if (!existingVehicle) {
        vehicle = await this.prisma.vehicle.create({
          data: {
            plateNumber: plate,
            type: dto.truckType || 'TRUCK',
            capacityKg: dto.truckCapacityKg || 5000,
            capacityM3: dto.truckCapacityM3 || 25,
            status: 'AVAILABLE',
            ownedBy: 'DRIVER',
            assignedDriverId: driver.id,
          },
        });
      }
    }

    const tokens = this.generateTokens({
      sub: driver.id,
      email: driver.phone,
      userType: UserType.DRIVER,
    });

    return {
      driver: {
        id: driver.id,
        name: driver.name,
        phone: driver.phone,
        licenseNumber: driver.licenseNumber,
        status: driver.status,
        ratingAvg: driver.ratingAvg,
        assignedVehicle: vehicle,
      },
      ...tokens,
    };
  }

  async login(dto: LoginDto) {
    const identifier = dto.identifier.toLowerCase().trim();

    if (dto.userType === UserType.ADMIN) {
      const admin = await this.prisma.adminUser.findUnique({
        where: { email: identifier },
      });
      if (!admin) {
        throw new UnauthorizedException('Invalid email or password');
      }

      const isMatch = await bcrypt.compare(dto.password, admin.passwordHash);
      if (!isMatch) {
        throw new UnauthorizedException('Invalid email or password');
      }

      const tokens = this.generateTokens({
        sub: admin.id,
        email: admin.email,
        userType: UserType.ADMIN,
        role: admin.role,
      });

      return {
        user: {
          id: admin.id,
          name: admin.name,
          email: admin.email,
          userType: UserType.ADMIN,
          role: admin.role,
        },
        ...tokens,
      };
    }

    if (dto.userType === UserType.CLIENT) {
      // Check client owner email or staff user email
      const client = await this.prisma.client.findUnique({
        where: { email: identifier },
      });

      if (client) {
        const isMatch = await bcrypt.compare(dto.password, client.passwordHash);
        if (!isMatch) {
          throw new UnauthorizedException('Invalid credentials');
        }

        const tokens = this.generateTokens({
          sub: client.id,
          email: client.email,
          userType: UserType.CLIENT,
          clientId: client.id,
        });

        return {
          user: {
            id: client.id,
            companyName: client.companyName,
            contactPerson: client.contactPerson,
            email: client.email,
            userType: UserType.CLIENT,
            billingType: client.billingType,
            status: client.status,
          },
          ...tokens,
        };
      }

      // Check client staff user
      const clientUser = await this.prisma.clientUser.findUnique({
        where: { email: identifier },
      });
      if (!clientUser) {
        throw new UnauthorizedException('Invalid credentials');
      }

      const isMatch = await bcrypt.compare(dto.password, clientUser.passwordHash);
      if (!isMatch) {
        throw new UnauthorizedException('Invalid credentials');
      }

      const tokens = this.generateTokens({
        sub: clientUser.id,
        email: clientUser.email,
        userType: UserType.CLIENT,
        role: clientUser.role,
        clientId: clientUser.clientId,
      });

      return {
        user: {
          id: clientUser.id,
          name: clientUser.name,
          email: clientUser.email,
          role: clientUser.role,
          clientId: clientUser.clientId,
          userType: UserType.CLIENT,
        },
        ...tokens,
      };
    }

    if (dto.userType === UserType.DRIVER) {
      const driver = await this.prisma.driver.findFirst({
        where: {
          OR: [{ phone: identifier }, { licenseNumber: identifier }],
        },
      });
      if (!driver) {
        throw new UnauthorizedException('Invalid phone/license or password');
      }

      const isMatch = await bcrypt.compare(dto.password, driver.passwordHash);
      if (!isMatch) {
        throw new UnauthorizedException('Invalid phone/license or password');
      }

      const tokens = this.generateTokens({
        sub: driver.id,
        email: driver.phone,
        userType: UserType.DRIVER,
      });

      return {
        user: {
          id: driver.id,
          name: driver.name,
          phone: driver.phone,
          status: driver.status,
          userType: UserType.DRIVER,
        },
        ...tokens,
      };
    }

    throw new UnauthorizedException('Unsupported user type');
  }

  async refreshToken(refreshToken: string) {
    try {
      const secret = this.configService.get<string>('JWT_REFRESH_SECRET') || 'super-secret-logistics-refresh-key';
      const payload = this.jwtService.verify<JwtPayload>(refreshToken, { secret });

      const newPayload: JwtPayload = {
        sub: payload.sub,
        email: payload.email,
        userType: payload.userType,
        role: payload.role,
        clientId: payload.clientId,
      };

      const accessToken = this.jwtService.sign(newPayload, {
        secret: this.configService.get<string>('JWT_SECRET') || 'super-secret-logistics-key',
        expiresIn: '1d',
      });

      return { accessToken };
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  async getProfile(userId: string, userType: UserType) {
    if (userType === UserType.ADMIN) {
      const admin = await this.prisma.adminUser.findUnique({
        where: { id: userId },
        select: { id: true, name: true, email: true, role: true, createdAt: true },
      });
      if (!admin) throw new NotFoundException('Admin user not found');
      return { ...admin, userType };
    }

    if (userType === UserType.CLIENT) {
      const client = await this.prisma.client.findUnique({
        where: { id: userId },
        select: {
          id: true,
          companyName: true,
          contactPerson: true,
          email: true,
          phone: true,
          billingType: true,
          creditLimit: true,
          creditBalance: true,
          status: true,
          warehouses: true,
        },
      });
      if (client) return { ...client, userType };

      const clientUser = await this.prisma.clientUser.findUnique({
        where: { id: userId },
        include: { client: true },
      });
      if (!clientUser) throw new NotFoundException('Client user not found');
      return { ...clientUser, userType };
    }

    if (userType === UserType.DRIVER) {
      const driver = await this.prisma.driver.findUnique({
        where: { id: userId },
        include: { assignedVehicle: true },
      });
      if (!driver) throw new NotFoundException('Driver not found');
      const { passwordHash, ...result } = driver;
      return { ...result, userType };
    }

    throw new NotFoundException('User profile not found');
  }

  private generateTokens(payload: JwtPayload) {
    const accessTokenSecret = this.configService.get<string>('JWT_SECRET') || 'super-secret-logistics-key';
    const refreshTokenSecret = this.configService.get<string>('JWT_REFRESH_SECRET') || 'super-secret-logistics-refresh-key';

    const accessToken = this.jwtService.sign(payload, {
      secret: accessTokenSecret,
      expiresIn: '1d',
    });

    const refreshToken = this.jwtService.sign(payload, {
      secret: refreshTokenSecret,
      expiresIn: '7d',
    });

    return { accessToken, refreshToken };
  }
}
