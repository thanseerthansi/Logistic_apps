import { IsArray, IsInt, IsNotEmpty, IsString, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class StopSequenceItem {
  @IsString()
  @IsNotEmpty()
  stopId: string;

  @IsInt()
  @Min(1)
  sequenceNo: number;
}

export class ReorderStopsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => StopSequenceItem)
  stops: StopSequenceItem[];
}
