import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { BorrowStatus } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { BorrowRequestsService } from './borrow-requests.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';

interface AuthenticatedRequest {
  user: {
    id: number;
    email: string;
    role: string;
  };
}

@Controller('borrow-requests')
export class BorrowRequestsController {
  constructor(private readonly borrowRequestsService: BorrowRequestsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  create(
    @Req() request: AuthenticatedRequest,
    @Body() createBorrowRequestDto: CreateBorrowRequestDto,
  ) {
    return this.borrowRequestsService.create(
      request.user.id,
      createBorrowRequestDto,
    );
  }

  @Get('mine')
  @UseGuards(JwtAuthGuard)
  findMine(@Req() request: AuthenticatedRequest) {
    return this.borrowRequestsService.findForUser(request.user.id);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('LIBRARIAN')
  findAll(@Query('status') status?: string) {
    if (
      status &&
      !Object.values(BorrowStatus).includes(status as BorrowStatus)
    ) {
      throw new BadRequestException(
        `status must be one of ${Object.values(BorrowStatus).join(', ')}`,
      );
    }

    return this.borrowRequestsService.findAll(status as BorrowStatus);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('LIBRARIAN')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateBorrowRequestDto: UpdateBorrowRequestDto,
  ) {
    return this.borrowRequestsService.update(id, updateBorrowRequestDto);
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('LIBRARIAN')
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateBorrowRequestDto: UpdateBorrowRequestDto,
  ) {
    return this.borrowRequestsService.update(id, updateBorrowRequestDto);
  }
}
