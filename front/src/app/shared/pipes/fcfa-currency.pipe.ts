import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'fcfaCurrency',
  standalone: true
})
export class FcfaCurrencyPipe implements PipeTransform {
  transform(value: number | string | null | undefined): string {
    const amount = Number(value ?? 0);

    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'XOF',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(Number.isFinite(amount) ? amount : 0);
  }
}
