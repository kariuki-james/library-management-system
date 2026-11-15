import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookDto } from './dto/create-book.dto';
import { UpdateBookDto } from './dto/update-book.dto';

const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 100;

@Injectable()
export class BooksService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(params: {
    genreId?: number;
    search?: string;
    page: number;
    limit: number;
  }) {
    const { genreId, search } = params;

    const page =
      Number.isInteger(params.page) && params.page > 0 ? params.page : 1;
    const limit =
      Number.isInteger(params.limit) && params.limit > 0
        ? Math.min(params.limit, MAX_PAGE_SIZE)
        : DEFAULT_PAGE_SIZE;

    const where: Prisma.BookWhereInput = {};

    if (genreId !== undefined) {
      where.genreId = genreId;
    }

    const searchTerm = search?.trim();
    if (searchTerm) {
      where.OR = [
        { title: { contains: searchTerm, mode: 'insensitive' } },
        { author: { contains: searchTerm, mode: 'insensitive' } },
      ];
    }

    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.prisma.book.findMany({
        where,
        skip,
        take: limit,
        orderBy: { title: 'asc' },
        include: { genre: true },
      }),
      this.prisma.book.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: number) {
    const book = await this.prisma.book.findUnique({
      where: { id },
      include: { genre: true },
    });

    if (!book) {
      throw new NotFoundException(`Book with id ${id} not found`);
    }

    return book;
  }

  async create(data: CreateBookDto) {
    await this.ensureGenreExists(data.genreId);

    try {
      return await this.prisma.book.create({
        data,
        include: { genre: true },
      });
    } catch (error) {
      this.handlePrismaError(error);
    }
  }

  async update(id: number, data: UpdateBookDto) {
    await this.findOne(id);

    if (data.genreId !== undefined) {
      await this.ensureGenreExists(data.genreId);
    }

    try {
      return await this.prisma.book.update({
        where: { id },
        data,
        include: { genre: true },
      });
    } catch (error) {
      this.handlePrismaError(error, id);
    }
  }

  async remove(id: number) {
    await this.findOne(id);

    try {
      return await this.prisma.book.delete({ where: { id } });
    } catch (error) {
      this.handlePrismaError(error, id);
    }
  }

  private async ensureGenreExists(genreId: number) {
    const genre = await this.prisma.genre.findUnique({
      where: { id: genreId },
      select: { id: true },
    });

    if (!genre) {
      throw new NotFoundException(`Genre with id ${genreId} not found`);
    }
  }

  private handlePrismaError(error: unknown, id?: number): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        throw new ConflictException('A book with this ISBN already exists');
      }
      if (error.code === 'P2025') {
        throw new NotFoundException(`Book with id ${id} not found`);
      }
      if (error.code === 'P2003') {
        throw new ConflictException(
          'The book cannot be changed because it is referenced by other records',
        );
      }
    }

    throw error;
  }
}
