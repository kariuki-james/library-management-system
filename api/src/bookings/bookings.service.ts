import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { UpdateBookingDto } from './dto/update-booking.dto';

const bookingInclude = {
  user: { select: { id: true, email: true, name: true } },
  space: {
    select: { id: true, name: true, capacity: true, location: true },
  },
} satisfies Prisma.BookingInclude;

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  getSpaces() {
    return this.prisma.space.findMany({
      orderBy: { name: 'asc' },
    });
  }

  async create(userId: number, dto: CreateBookingDto) {
    const startTime = this.parseDate(dto.startTime, 'startTime');
    const endTime = this.parseDate(dto.endTime, 'endTime');

    if (endTime.getTime() <= startTime.getTime()) {
      throw new BadRequestException('endTime must be later than startTime');
    }

    const space = await this.prisma.space.findUnique({
      where: { id: dto.spaceId },
      select: { id: true, name: true },
    });

    if (!space) {
      throw new NotFoundException(`Space with id ${dto.spaceId} not found`);
    }

    // A booking overlaps when it starts before this booking ends and ends
    // after this booking starts. Cancelled bookings free the space again.
    const conflict = await this.prisma.booking.findFirst({
      where: {
        spaceId: dto.spaceId,
        status: { not: BookingStatus.CANCELLED },
        startTime: { lt: endTime },
        endTime: { gt: startTime },
      },
    });

    if (conflict) {
      throw new ConflictException(
        `${space.name} is already booked during the selected time`,
      );
    }

    return this.prisma.booking.create({
      data: {
        userId,
        spaceId: dto.spaceId,
        startTime,
        endTime,
        ...(dto.notes ? { notes: dto.notes } : {}),
      },
      include: bookingInclude,
    });
  }

  findAll(status?: BookingStatus) {
    return this.prisma.booking.findMany({
      where: status ? { status } : undefined,
      orderBy: { startTime: 'desc' },
      include: bookingInclude,
    });
  }

  findForUser(userId: number) {
    return this.prisma.booking.findMany({
      where: { userId },
      orderBy: { startTime: 'desc' },
      include: bookingInclude,
    });
  }

  async update(id: number, dto: UpdateBookingDto) {
    const existing = await this.prisma.booking.findUnique({ where: { id } });

    if (!existing) {
      throw new NotFoundException(`Booking with id ${id} not found`);
    }

    try {
      return await this.prisma.booking.update({
        where: { id },
        data: {
          ...(dto.status !== undefined ? { status: dto.status } : {}),
          ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
        },
        include: bookingInclude,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException(`Booking with id ${id} not found`);
      }
      throw error;
    }
  }

  private parseDate(value: string, field: string): Date {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException(`${field} must be a valid date`);
    }

    return date;
  }
}
