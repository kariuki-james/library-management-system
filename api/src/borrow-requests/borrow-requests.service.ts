import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BorrowStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { calculateFine } from './fine-calculator';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';

const DEFAULT_LOAN_PERIOD_DAYS = 14;
const DEFAULT_FINE_RATE_PER_DAY = 10;
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

const borrowRequestInclude = {
  user: { select: { id: true, email: true, name: true } },
  book: {
    select: {
      id: true,
      title: true,
      author: true,
      isbn: true,
      genre: { select: { id: true, name: true } },
    },
  },
} satisfies Prisma.BorrowRequestInclude;

@Injectable()
export class BorrowRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, dto: CreateBorrowRequestDto) {
    const bookIds = this.extractBookIds(dto);

    if (bookIds.length === 0) {
      throw new BadRequestException('Choose at least one book to borrow');
    }

    const books = await this.prisma.book.findMany({
      where: { id: { in: bookIds } },
      select: { id: true },
    });
    const foundIds = new Set(books.map((book) => book.id));
    const missingIds = bookIds.filter((id) => !foundIds.has(id));

    if (missingIds.length > 0) {
      throw new NotFoundException(
        `Book${missingIds.length === 1 ? '' : 's'} with id ${missingIds.join(', ')} not found`,
      );
    }

    const requests = await this.prisma.$transaction(
      bookIds.map((bookId) =>
        this.prisma.borrowRequest.create({
          data: {
            userId,
            bookId,
            ...(dto.notes ? { notes: dto.notes } : {}),
          },
          include: borrowRequestInclude,
        }),
      ),
    );

    // A single-book request is returned as an object for simpler clients;
    // reading-list requests come back as an array in the same order.
    return requests.length === 1 ? requests[0] : requests;
  }

  findAll(status?: BorrowStatus) {
    return this.prisma.borrowRequest.findMany({
      where: status ? { status } : undefined,
      orderBy: { requestedAt: 'desc' },
      include: borrowRequestInclude,
    });
  }

  findForUser(userId: number) {
    return this.prisma.borrowRequest.findMany({
      where: { userId },
      orderBy: { requestedAt: 'desc' },
      include: borrowRequestInclude,
    });
  }

  async findOne(id: number) {
    const request = await this.prisma.borrowRequest.findUnique({
      where: { id },
      include: borrowRequestInclude,
    });

    if (!request) {
      throw new NotFoundException(`Borrow request with id ${id} not found`);
    }

    return request;
  }

  async update(id: number, dto: UpdateBorrowRequestDto) {
    const existing = await this.prisma.borrowRequest.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException(`Borrow request with id ${id} not found`);
    }

    const data: Prisma.BorrowRequestUpdateInput = {};
    const dueDate =
      dto.dueDate !== undefined
        ? this.parseDate(dto.dueDate, 'dueDate')
        : undefined;

    if (dto.status !== undefined) {
      data.status = dto.status;
    }

    if (dto.notes !== undefined) {
      data.notes = dto.notes;
    }

    if (dueDate !== undefined) {
      data.dueDate = dueDate;
    }

    if (dto.status === BorrowStatus.APPROVED) {
      data.dueDate =
        dueDate ??
        existing.dueDate ??
        new Date(Date.now() + DEFAULT_LOAN_PERIOD_DAYS * MILLISECONDS_PER_DAY);
    }

    const returnedAtInput = dto.returnedAt ?? dto.returnDate;

    if (dto.status === BorrowStatus.RETURNED) {
      const returnedAt =
        returnedAtInput !== undefined
          ? this.parseDate(returnedAtInput, 'returnedAt')
          : new Date();
      const effectiveDueDate = dueDate ?? existing.dueDate;

      data.returnedAt = returnedAt;
      data.fineAmount = effectiveDueDate
        ? calculateFine(
            effectiveDueDate,
            returnedAt,
            dto.ratePerDay ?? this.getFineRate(),
          )
        : 0;
    } else if (returnedAtInput !== undefined) {
      data.returnedAt = this.parseDate(returnedAtInput, 'returnedAt');
    }

    try {
      return await this.prisma.borrowRequest.update({
        where: { id },
        data,
        include: borrowRequestInclude,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException(`Borrow request with id ${id} not found`);
      }
      throw error;
    }
  }

  private extractBookIds(dto: CreateBorrowRequestDto): number[] {
    const fromBooks = (dto.books ?? [])
      .map((book) => {
        if (typeof book === 'number') return book;
        return book?.id ?? book?.bookId;
      })
      .filter(isValidBookId);

    const values = [
      ...(dto.bookIds ?? []),
      ...fromBooks,
      ...(dto.bookId !== undefined ? [dto.bookId] : []),
    ];

    return [...new Set(values.filter(isValidBookId))];
  }

  private parseDate(value: string, field: string): Date {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException(`${field} must be a valid date`);
    }

    return date;
  }

  private getFineRate(): number {
    const raw = process.env.FINE_RATE_PER_DAY;

    if (!raw?.trim()) {
      return DEFAULT_FINE_RATE_PER_DAY;
    }

    const configured = Number(raw);
    return Number.isFinite(configured) && configured >= 0
      ? configured
      : DEFAULT_FINE_RATE_PER_DAY;
  }
}

function isValidBookId(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}
