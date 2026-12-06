import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { UploadedReceiptFile, ValidatedReceipt } from '../transactions/receipt';

type ReceiptInput = ValidatedReceipt | UploadedReceiptFile;

@Injectable()
export class StorageService {
  private readonly supabase: SupabaseClient;
  private readonly bucket = 'comprovantes';

  constructor() {
    this.supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
    );
  }

 async uploadComprovante(
    receipt: ReceiptInput,
    userId: number,
  ): Promise<string> {
    const anyReceipt = receipt as Record<string, any>;
    const rawName: string =
      anyReceipt.originalname ?? anyReceipt.filename ?? anyReceipt.name ?? '';
    const mimeType: string =
      anyReceipt.mimeType ??
      anyReceipt.mimetype ??
      anyReceipt.contentType ??
      'application/octet-stream';

    const extFromMime = mimeType.split('/')[1]?.split(';')[0];
    const extFromName =
      anyReceipt.extension ??
      (rawName.includes('.')
        ? rawName.split('.').pop()?.toLowerCase()
        : undefined);
    const ext = (extFromName || extFromMime || 'bin').replace(/[^a-z0-9]/gi, '');

    const filePath = `${userId}/${Date.now()}.${ext}`;

    const { error } = await this.supabase.storage
      .from(this.bucket)
      .upload(filePath, receipt.buffer, {
        contentType: mimeType,
        upsert: false,
      });

    if (error) {
      throw new InternalServerErrorException(
        'Não foi possível enviar o comprovante para o storage.',
      );
    }

    return filePath;
  }
  async createSignedUrl(
    pathOrUrl: string,
    expiresInSeconds = 120,
  ): Promise<string> {
    const filePath = this.extractPath(pathOrUrl);

    const { data, error } = await this.supabase.storage
      .from(this.bucket)
      .createSignedUrl(filePath, expiresInSeconds);

    if (error || !data?.signedUrl) {
      throw new InternalServerErrorException(
        'Não foi possível gerar a URL assinada do comprovante.',
      );
    }

    return data.signedUrl;
  }

  async removeComprovanteByUrl(pathOrUrl: string): Promise<void> {
    const filePath = this.extractPath(pathOrUrl);
    await this.supabase.storage.from(this.bucket).remove([filePath]);
  }

  private extractPath(value: string): string {
    const publicMarker = `/object/public/${this.bucket}/`;
    const signedMarker = `/object/sign/${this.bucket}/`;

    for (const marker of [publicMarker, signedMarker]) {
      const index = value.indexOf(marker);
      if (index !== -1) {
        return value.slice(index + marker.length).split('?')[0];
      }
    }

    return value.replace(/^\/+/, '');
  }
}