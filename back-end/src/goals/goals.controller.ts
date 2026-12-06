import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateGoalDto } from './dto/create-goal.dto';
import { GoalSpentPreviewQueryDto } from './dto/goal-spent-preview-query.dto';
import { UpdateGoalDto } from './dto/update-goal.dto';
import { GoalsService } from './goals.service';

interface AuthenticatedRequest extends Request {
  user: {
    id: number;
  };
}

@Controller('goals')
@UseGuards(JwtAuthGuard)
export class GoalsController {
  constructor(private readonly goalsService: GoalsService) {}

  @Get()
  findAll(@Req() req: AuthenticatedRequest) {
    return this.goalsService.findAll(req.user.id);
  }

  /** Prévia do "valor já gasto" exibida no formulário, sem gravar nada. */
  @Get('spent-preview')
  spentPreview(
    @Req() req: AuthenticatedRequest,
    @Query() query: GoalSpentPreviewQueryDto,
  ) {
    return this.goalsService.getSpentPreview(req.user.id, query);
  }

  @Post()
  create(@Req() req: AuthenticatedRequest, @Body() dto: CreateGoalDto) {
    return this.goalsService.create(req.user.id, dto);
  }

  @Put(':id')
  update(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateGoalDto,
  ) {
    return this.goalsService.update(req.user.id, id, dto);
  }

  @Delete(':id')
  remove(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.goalsService.remove(req.user.id, id);
  }
}
