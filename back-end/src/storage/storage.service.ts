import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { ValidatedReceipt } from '../transactions/receipt';

@Injectable()
export class StorageService {
  private readonly supabase: SupabaseClient;
  private readonly bucket = 'comprovantes';

  constructor(private readonly configService: ConfigService) {
    const url = this.configService.getOrThrow<string>('SUPABASE_URL');
    const key = this.configService.getOrThrow<string>('SUPABASE_SERVICE_ROLE_KEY');
    this.supabase = createClient(url, key);
  }

  /** Envia o comprovante já validado para o bucket e retorna a URL pública. */
  async uploadComprovante(
    receipt: ValidatedReceipt,
    userId: number,
  ): Promise<string> {
    const filePath = `${userId}/${Date.now()}.${receipt.extension}`;

    const { error } = await this.supabase.storage
      .from(this.bucket)
      .upload(filePath, receipt.buffer, {
        contentType: receipt.mimeType,
        upsert: false,
      });

    if (error) {
      throw new InternalServerErrorException(
        'Falha ao enviar comprovante para o storage.',
      );
    }

    const { data } = this.supabase.storage.from(this.bucket).getPublicUrl(filePath);
    return data.publicUrl;
  }

  /** Remove o arquivo do bucket a partir da URL pública salva na movimentação. */
  async removeComprovanteByUrl(publicUrl: string): Promise<void> {
    const marker = `/object/public/${this.bucket}/`;
    const index = publicUrl.indexOf(marker);

    if (index === -1) {
      return;
    }

    const filePath = decodeURIComponent(publicUrl.slice(index + marker.length));
    await this.supabase.storage.from(this.bucket).remove([filePath]);
  }
}