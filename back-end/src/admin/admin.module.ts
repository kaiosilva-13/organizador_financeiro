import { Module } from '@nestjs/common';
import { CacheModule } from '@nestjs/cache-manager';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';

@Module({
  imports: [
    CacheModule.register({
      ttl: 15_000,
    }),
  ],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}