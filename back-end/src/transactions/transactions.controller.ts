import {Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put, Query, Req, UploadedFile, UseGuards, UseInterceptors} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express'; 
import { Request } from 'express';
import { memoryStorage } from 'multer';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { ListTransactionsQueryDto } from './dto/list-transactions-query.dto';
import { UpdateTransactionDto } from './dto/update-transaction.dto';
import { RECEIPT_MAX_SIZE, UploadedReceiptFile } from './receipt';
import { TransactionsService } from './transactions.service';

interface AuthenticatedRequest extends Request {
  user: {
    id: number;
  };
}

const uploadOptions = {
  storage: memoryStorage(),
  limits: { fileSize: RECEIPT_MAX_SIZE },
};

@Controller('transactions')
@UseGuards(JwtAuthGuard)
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Get()
  findAll(
    @Req() req: AuthenticatedRequest,
    @Query() query: ListTransactionsQueryDto,
  ) {
    return this.transactionsService.findAll(req.user.id, query);
  }

  @Post()
  @UseInterceptors(FileInterceptor('receipt', uploadOptions))
  create(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateTransactionDto,
    @UploadedFile() receipt?: UploadedReceiptFile,
  ) {
    return this.transactionsService.create(req.user.id, dto, receipt);
  }

  @Put(':id')
  @UseInterceptors(FileInterceptor('receipt', uploadOptions))
  update(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateTransactionDto,
    @UploadedFile() receipt?: UploadedReceiptFile,
  ) {
    return this.transactionsService.update(req.user.id, id, dto, receipt);
  }

  @Delete(':id')
  remove(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.transactionsService.remove(req.user.id, id);
  }
}
